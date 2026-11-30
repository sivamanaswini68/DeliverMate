import dns from "node:dns";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "url";
import express from "express";
import { WebSocketServer } from "ws";
import { createDatabase } from "./server/db.js";
import { getSpeechConfig, synthesizeSpeech } from "./server/speechService.js";
import { getTranslationConfig, translateMessage } from "./server/translationService.js";
import {
  validateCoordinationPatch,
  validateGpsPayload,
  validateLocationPatch,
  validateMessageItem,
  validatePinFormat,
  validateRole,
  validateSessionCode
} from "./server/validators.js";
import { isSupportedSpokenLanguage } from "./src/data/languagesAndScenarios.js";

dns.setDefaultResultOrder("ipv4first");

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "dist");
const port = Number(process.env.PORT || 3000);

const db = createDatabase(process.env.DB_PATH);
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

// Track active WebSocket connections per session code
// Map<sessionCode, Set<{ ws, role }>>
const sessionSockets = new Map();

// Lightweight sliding-window in-memory rate limiter
const rateBuckets = new Map();
function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || [];
  const fresh = bucket.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    rateBuckets.set(key, fresh);
    return false;
  }
  fresh.push(now);
  rateBuckets.set(key, fresh);
  return true;
}

function getBearerToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return "";
}

function requireSessionAuth(req, res, next) {
  const code = validateSessionCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: "INVALID_CODE", message: "Invalid session code format." });
  }
  const token = getBearerToken(req);
  const auth = db.authenticateToken(token);
  if (!auth) {
    return res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Valid participant session token is required."
    });
  }
  if (auth.sessionCode !== code) {
    return res.status(403).json({
      error: "FORBIDDEN_SESSION",
      message: "Token does not grant access to this delivery session."
    });
  }
  req.sessionAuth = auth;
  return next();
}

function broadcastSessionUpdate(code, { customerSession, partnerSession }) {
  const peers = sessionSockets.get(code);
  if (!peers || peers.size === 0) return;

  for (const peer of peers) {
    if (peer.ws.readyState !== 1) continue;
    const payload = {
      type: "session_snapshot",
      session: peer.role === "customer" ? customerSession : partnerSession
    };
    try {
      peer.ws.send(JSON.stringify(payload));
    } catch {
      // ignore send errors on closing sockets
    }
  }
}

app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  next();
});
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  const translation = getTranslationConfig();
  const speech = getSpeechConfig();
  res.json({
    status: "ok",
    app: "DeliverMate",
    mode: "production",
    storage: "sqlite",
    realtime: "websocket",
    integrations: {
      translation: {
        configured: translation.configured,
        provider: translation.provider,
        requiredEnvVars: translation.requiredEnvVars || []
      },
      tts: {
        configured: speech.ttsConfigured,
        provider: speech.provider,
        requiredEnvVars: speech.requiredEnvVars || []
      },
      stt: {
        provider: "browser-web-speech"
      }
    }
  });
});

app.post("/api/translate", async (req, res) => {
  const ip = req.ip || "local";
  if (!checkRateLimit(`translate:${ip}`, 60, 60_000)) {
    return res.status(429).json({
      ok: false,
      error: "RATE_LIMITED",
      message: "Too many translation requests. Please wait a moment."
    });
  }

  const { text, sourceLang = "te-IN", targetLang = "hi-IN" } = req.body || {};
  if (typeof text !== "string" || !text.trim() || text.length > 2000) {
    return res.status(400).json({
      ok: false,
      error: "INVALID_TEXT",
      message: "Text must be a non-empty string under 2000 characters."
    });
  }

  try {
    const result = await translateMessage({ text, sourceLang, targetLang });
    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({
      ok: false,
      error: err.code || "TRANSLATION_ERROR",
      provider: err.provider || null,
      requiredEnvVars: err.requiredEnvVars || [],
      message: err.message
    });
  }
});

app.post("/api/tts", async (req, res) => {
  const ip = req.ip || "local";
  if (!checkRateLimit(`tts:${ip}`, 40, 60_000)) {
    return res.status(429).json({
      ok: false,
      error: "RATE_LIMITED",
      message: "Too many speech requests. Please wait a moment."
    });
  }

  const { text, languageCode = "en-IN" } = req.body || {};
  if (typeof text !== "string" || !text.trim() || text.length > 1500) {
    return res.status(400).json({
      ok: false,
      error: "INVALID_TEXT",
      message: "Speech text must be between 1 and 1500 characters."
    });
  }

  try {
    const result = await synthesizeSpeech({ text, languageCode });
    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({
      ok: false,
      error: err.code || "TTS_ERROR",
      requiredEnvVars: err.requiredEnvVars || [],
      message: err.message
    });
  }
});

app.post("/api/sessions", (req, res) => {
  const ip = req.ip || "local";
  if (!checkRateLimit(`create:${ip}`, 30, 60_000)) {
    return res.status(429).json({ error: "RATE_LIMITED", message: "Too many sessions created." });
  }

  const {
    code: requestedCode = null,
    role = "customer",
    customerLanguage = "te-IN",
    partnerLanguage = "hi-IN"
  } = req.body || {};

  const validRole = validateRole(role);
  if (!validRole) {
    return res.status(400).json({ error: "INVALID_ROLE", message: "Role must be customer or partner." });
  }
  if (!isSupportedSpokenLanguage(customerLanguage) || !isSupportedSpokenLanguage(partnerLanguage)) {
    return res.status(400).json({ error: "UNSUPPORTED_LANGUAGE", message: "Unsupported language selected." });
  }

  let cleanCode = null;
  if (requestedCode) {
    cleanCode = validateSessionCode(requestedCode);
    if (!cleanCode) {
      return res.status(400).json({ error: "INVALID_CODE", message: "Invalid session code format." });
    }
  }

  try {
    const created = db.createSession({
      requestedCode: cleanCode,
      creatorRole: validRole,
      customerLang: customerLanguage,
      partnerLang: partnerLanguage
    });
    return res.status(201).json(created);
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.code || "CREATE_SESSION_FAILED",
      message: err.message
    });
  }
});

app.post("/api/session/:code/join", (req, res) => {
  const ip = req.ip || "local";
  if (!checkRateLimit(`join:${ip}`, 25, 60_000)) {
    return res.status(429).json({ error: "RATE_LIMITED", message: "Too many join attempts." });
  }

  const code = validateSessionCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: "INVALID_CODE", message: "Invalid session code." });
  }

  const { accessKey, role = "partner" } = req.body || {};
  const validRole = validateRole(role);
  if (!validRole) {
    return res.status(400).json({ error: "INVALID_ROLE", message: "Role must be customer or partner." });
  }
  if (!accessKey || typeof accessKey !== "string" || !accessKey.trim()) {
    return res.status(400).json({ error: "MISSING_ACCESS_KEY", message: "Session access key is required." });
  }

  try {
    const joined = db.joinSession({ code, accessKey, role: validRole });
    return res.json(joined);
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.code || "JOIN_FAILED",
      message: err.message
    });
  }
});

app.get("/api/session/:code", requireSessionAuth, (req, res) => {
  const { sessionCode, role } = req.sessionAuth;
  const session = db.getSession(sessionCode, role);
  if (!session) {
    return res.status(404).json({ error: "SESSION_NOT_FOUND", message: "Session not found." });
  }
  return res.json({ code: sessionCode, exists: true, role, session });
});

app.post("/api/session/:code", requireSessionAuth, (req, res) => {
  const { sessionCode, role } = req.sessionAuth;
  const body = req.body || {};
  const patch = {};

  if ("customerLanguage" in body) {
    if (!isSupportedSpokenLanguage(body.customerLanguage)) {
      return res.status(400).json({ error: "UNSUPPORTED_LANGUAGE", message: "Unsupported customer language." });
    }
    patch.customerLanguage = body.customerLanguage;
  }

  if ("partnerLanguage" in body) {
    if (!isSupportedSpokenLanguage(body.partnerLanguage)) {
      return res.status(400).json({ error: "UNSUPPORTED_LANGUAGE", message: "Unsupported partner language." });
    }
    patch.partnerLanguage = body.partnerLanguage;
  }

  if ("location" in body) {
    const check = validateLocationPatch(body.location);
    if (!check.ok) return res.status(400).json({ error: "INVALID_LOCATION", message: check.error });
    patch.location = check.value;
  }

  if ("coordination" in body) {
    const check = validateCoordinationPatch(body.coordination);
    if (!check.ok) return res.status(400).json({ error: "INVALID_COORDINATION", message: check.error });
    patch.coordination = check.value;
  }

  if ("confirmations" in body) {
    if (!body.confirmations || typeof body.confirmations !== "object") {
      return res.status(400).json({ error: "INVALID_CONFIRMATIONS", message: "Invalid confirmations payload." });
    }
    patch.confirmations = body.confirmations;
  }

  if ("gps" in body) {
    if (!body.gps || typeof body.gps !== "object") {
      return res.status(400).json({ error: "INVALID_GPS", message: "Invalid GPS payload." });
    }
    patch.gps = {};
    if ("customer" in body.gps) {
      const check = validateGpsPayload(body.gps.customer);
      if (!check.ok) return res.status(400).json({ error: "INVALID_GPS", message: check.error });
      patch.gps.customer = check.value;
    }
    if ("partner" in body.gps) {
      const check = validateGpsPayload(body.gps.partner);
      if (!check.ok) return res.status(400).json({ error: "INVALID_GPS", message: check.error });
      patch.gps.partner = check.value;
    }
  }

  if ("appendMessages" in body) {
    if (!Array.isArray(body.appendMessages) || body.appendMessages.length > 20) {
      return res.status(400).json({ error: "INVALID_MESSAGES", message: "appendMessages must be an array of at most 20 items." });
    }
    const cleanMsgs = [];
    for (const item of body.appendMessages) {
      const check = validateMessageItem(item);
      if (!check.ok) return res.status(400).json({ error: "INVALID_MESSAGE", message: check.error });
      cleanMsgs.push(check.value);
    }
    patch.appendMessages = cleanMsgs;
  }

  if (body.clearMessages === true) {
    patch.clearMessages = true;
  }

  try {
    const updated = db.updateSession(sessionCode, role, patch);
    broadcastSessionUpdate(sessionCode, updated);
    const callerSession = role === "customer" ? updated.customerSession : updated.partnerSession;
    return res.json({ code: sessionCode, exists: true, role, session: callerSession });
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.code || "UPDATE_FAILED",
      message: err.message
    });
  }
});

app.post("/api/session/:code/verify-pin", requireSessionAuth, (req, res) => {
  const ip = req.ip || "local";
  if (!checkRateLimit(`pin:${req.sessionAuth.sessionCode}:${ip}`, 15, 60_000)) {
    return res.status(429).json({
      error: "RATE_LIMITED",
      message: "Too many PIN verification attempts. Please wait a minute."
    });
  }

  const pin = validatePinFormat(req.body?.pin);
  if (!pin) {
    return res.status(400).json({
      error: "INVALID_PIN_FORMAT",
      message: "Handoff PIN must be a 4-digit number."
    });
  }

  try {
    const result = db.verifyHandoffPin(req.sessionAuth.sessionCode, pin);
    if (!result.verified) {
      return res.status(400).json({
        verified: false,
        error: "INVALID_PIN",
        attemptsRemaining: result.attemptsRemaining,
        message: `Incorrect Handoff PIN (${result.attemptsRemaining} attempts remaining).`
      });
    }

    broadcastSessionUpdate(req.sessionAuth.sessionCode, {
      customerSession: result.customerSession,
      partnerSession: result.partnerSession
    });

    const callerSession =
      req.sessionAuth.role === "customer" ? result.customerSession : result.partnerSession;
    return res.json({ verified: true, session: callerSession });
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.code || "PIN_VERIFY_FAILED",
      message: err.message
    });
  }
});

server.on("upgrade", (req, socket, head) => {
  try {
    const parsed = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (parsed.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    const token = parsed.searchParams.get("token") || "";
    const auth = db.authenticateToken(token);
    if (!auth) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, auth);
    });
  } catch {
    socket.destroy();
  }
});

wss.on("connection", (ws, auth) => {
  const { sessionCode, role } = auth;
  if (!sessionSockets.has(sessionCode)) {
    sessionSockets.set(sessionCode, new Set());
  }
  const entry = { ws, role };
  sessionSockets.get(sessionCode).add(entry);

  const snapshot = db.getSession(sessionCode, role);
  if (snapshot) {
    ws.send(JSON.stringify({ type: "session_snapshot", session: snapshot }));
  }

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg?.type === "ping") {
        ws.send(JSON.stringify({ type: "pong" }));
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on("close", () => {
    const peers = sessionSockets.get(sessionCode);
    if (peers) {
      peers.delete(entry);
      if (peers.size === 0) {
        sessionSockets.delete(sessionCode);
      }
    }
  });
});

app.use(express.static(dist));
app.get("*", (_req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`DeliverMate is running on port ${port}`);
});
