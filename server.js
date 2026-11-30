import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { isSupportedSpokenLanguage } from "./src/data/languagesAndScenarios.js";
import { translateWithEngine } from "./src/data/translationEngine.js";

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "dist");
const port = process.env.PORT || 3000;

// In-memory multi-user demo session store
const sessions = new Map();

function createDefaultSession(code) {
  return {
    code,
    version: 1,
    updatedAt: new Date().toISOString(),
    messages: [],
    location: {
      building: "Sri Sai Apartments",
      block: "Block B",
      apartment: "Flat 302",
      floor: "3rd Floor",
      landmark: "Main Gate",
      sharedPinLabel: "",
      preference: "hand"
    },
    coordination: {
      time: "now",
      partnerReply: "accepted-now",
      suggestedTime: "after-730",
      trackerStage: "on_way",
      orderType: "parcel"
    },
    confirmations: {
      customerConfirmed: false,
      partnerConfirmed: false
    }
  };
}

function deduplicateMessages(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: "DeliverMate",
    mode: "prototype",
    integrations: {
      translation: process.env.TRANSLATION_API_KEY ? "configured" : "simulated",
      speech: process.env.SPEECH_API_KEY ? "configured" : "browser-web-speech",
      courier: "none"
    }
  });
});

app.post("/api/translate", (req, res) => {
  const { text, sourceLang = "te-IN", targetLang = "hi-IN" } = req.body || {};

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "EMPTY_TEXT", message: "Please enter or speak a message." });
  }
  if (!isSupportedSpokenLanguage(sourceLang) || !isSupportedSpokenLanguage(targetLang)) {
    return res.status(400).json({ error: "UNSUPPORTED_LANGUAGE", message: "Selected language is not supported." });
  }

  const result = translateWithEngine({ text, sourceLang, targetLang });
  return res.json(result);
});

app.get("/api/session/:code", (req, res) => {
  const code = String(req.params.code || "").trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ error: "INVALID_CODE" });
  }
  const existing = sessions.get(code) || null;
  return res.json({ code, exists: Boolean(existing), session: existing, mode: "demo" });
});

app.post("/api/session/:code", (req, res) => {
  const code = String(req.params.code || "").trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ error: "INVALID_CODE" });
  }

  const body = req.body || {};
  let current = sessions.get(code);

  // If initializing only when missing and session already exists, return current without overwriting
  if (body.initIfMissing && current) {
    return res.json({ code, exists: true, session: current, mode: "demo" });
  }

  if (!current) {
    current = createDefaultSession(code);
  }

  const next = {
    ...current,
    version: current.version + 1,
    updatedAt: new Date().toISOString(),
    messages: [...current.messages],
    location: { ...current.location },
    coordination: { ...current.coordination },
    confirmations: { ...current.confirmations }
  };

  if (Array.isArray(body.replaceMessages)) {
    next.messages = deduplicateMessages(body.replaceMessages);
  } else if (Array.isArray(body.appendMessages) && body.appendMessages.length > 0) {
    next.messages = deduplicateMessages([...next.messages, ...body.appendMessages]);
  }

  if (body.location && typeof body.location === "object") {
    next.location = { ...next.location, ...body.location };
  }

  if (body.coordination && typeof body.coordination === "object") {
    next.coordination = { ...next.coordination, ...body.coordination };
  }

  if (body.confirmations && typeof body.confirmations === "object") {
    next.confirmations = { ...next.confirmations, ...body.confirmations };
  }

  sessions.set(code, next);
  return res.json({ code, exists: true, session: next, mode: "demo" });
});

app.use(express.static(dist));
app.get("*", (_req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`DeliverMate is running on port ${port}`);
});
