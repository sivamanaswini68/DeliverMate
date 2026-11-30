import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DEFAULT_DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "data", "delivermate.db");

// Server-only signing/encryption secret (generated securely if not provided via env)
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
function getServerSecret() {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

function deriveAesKey() {
  return crypto.createHash("sha256").update(getServerSecret()).digest();
}

function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function encryptPin(pin) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveAesKey(), iv);
  const enc = Buffer.concat([cipher.update(String(pin), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

function decryptPin(payload) {
  if (!payload) return null;
  try {
    const [ivHex, tagHex, dataHex] = payload.split(":");
    const decipher = crypto.createDecipheriv("aes-256-gcm", deriveAesKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}

export function timingSafeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export function generateSessionCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "DM-";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return code;
}

export function generateAccessKey() {
  return crypto.randomBytes(6).toString("hex").toUpperCase();
}

export function generateHandoffPin() {
  return String(crypto.randomInt(1000, 10000));
}

export function defaultLocation() {
  return {
    building: "",
    block: "",
    apartment: "",
    floor: "",
    landmark: "",
    preference: "hand",
    orderNotes: "",
    orderType: "parcel"
  };
}

export function defaultCoordination() {
  return {
    time: "now",
    partnerReply: "pending",
    suggestedTime: "",
    trackerStage: "on_way",
    orderType: "parcel",
    delivered: false
  };
}

export function defaultConfirmations() {
  return {
    customerConfirmed: false,
    partnerConfirmed: false
  };
}

export function defaultGps() {
  return {
    customer: null,
    partner: null
  };
}

export function createDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS sessions (
      code TEXT PRIMARY KEY,
      access_key_hash TEXT NOT NULL,
      handoff_pin_hash TEXT NOT NULL,
      handoff_pin_ciphertext TEXT NOT NULL,
      pin_verified INTEGER NOT NULL DEFAULT 0,
      pin_failed_attempts INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      customer_lang TEXT NOT NULL DEFAULT 'te-IN',
      partner_lang TEXT NOT NULL DEFAULT 'hi-IN',
      location_json TEXT NOT NULL,
      coordination_json TEXT NOT NULL,
      confirmations_json TEXT NOT NULL,
      gps_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_code TEXT NOT NULL REFERENCES sessions(code) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      speaker TEXT NOT NULL,
      original_text TEXT NOT NULL,
      source_lang TEXT NOT NULL,
      translated_text TEXT,
      target_lang TEXT NOT NULL,
      translation_status TEXT NOT NULL,
      translation_provider TEXT,
      share_type TEXT,
      share_payload_json TEXT,
      timestamp_label TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_session_seq ON messages(session_code, seq);

    CREATE TABLE IF NOT EXISTS participants (
      token_hash TEXT PRIMARY KEY,
      session_code TEXT NOT NULL REFERENCES sessions(code) ON DELETE CASCADE,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );
  `);

  function readMessages(code) {
    const rows = db
      .prepare("SELECT * FROM messages WHERE session_code = ? ORDER BY seq ASC, created_at ASC")
      .all(code);

    return rows.map((row) => ({
      id: row.id,
      speaker: row.speaker,
      originalText: row.original_text,
      sourceLang: row.source_lang,
      translatedText: row.translated_text,
      targetLang: row.target_lang,
      translationStatus: row.translation_status,
      translationProvider: row.translation_provider,
      shareType: row.share_type || null,
      sharePayload: row.share_payload_json ? JSON.parse(row.share_payload_json) : null,
      timestamp: row.timestamp_label,
      createdAt: row.created_at
    }));
  }

  function serializeSessionForRole(row, role = null) {
    if (!row) return null;
    const location = JSON.parse(row.location_json);
    const coordination = JSON.parse(row.coordination_json);
    const confirmations = JSON.parse(row.confirmations_json);
    const gps = JSON.parse(row.gps_json);

    // Security: only the authenticated customer receives the actual handoff PIN.
    // Delivery partner sees pinVerified status and must verify the PIN customer shares in person.
    const handoffPin = role === "customer" ? decryptPin(row.handoff_pin_ciphertext) : null;

    return {
      code: row.code,
      version: row.version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      customerLanguage: row.customer_lang,
      partnerLanguage: row.partner_lang,
      location,
      coordination,
      confirmations,
      gps,
      pinVerified: Boolean(row.pin_verified),
      handoffPin,
      messages: readMessages(row.code)
    };
  }

  function issueParticipantToken(code, role) {
    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = sha256(rawToken);
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO participants (token_hash, session_code, role, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?)"
    ).run(tokenHash, code, role, now, now);
    return rawToken;
  }

  function authenticateToken(rawToken) {
    if (!rawToken || typeof rawToken !== "string") return null;
    const tokenHash = sha256(rawToken.trim());
    const row = db
      .prepare("SELECT token_hash, session_code, role FROM participants WHERE token_hash = ?")
      .get(tokenHash);
    if (!row) return null;
    db.prepare("UPDATE participants SET last_seen_at = ? WHERE token_hash = ?").run(
      new Date().toISOString(),
      tokenHash
    );
    return { sessionCode: row.session_code, role: row.role };
  }

  function createSession({
    requestedCode = null,
    creatorRole = "customer",
    customerLang = "te-IN",
    partnerLang = "hi-IN"
  } = {}) {
    let code = requestedCode ? String(requestedCode).trim().toUpperCase() : generateSessionCode();
    if (!requestedCode) {
      while (db.prepare("SELECT 1 FROM sessions WHERE code = ?").get(code)) {
        code = generateSessionCode();
      }
    } else if (db.prepare("SELECT 1 FROM sessions WHERE code = ?").get(code)) {
      const err = new Error("Session code already exists. Join with the session access key instead.");
      err.status = 409;
      err.code = "SESSION_EXISTS";
      throw err;
    }

    const accessKey = generateAccessKey();
    const handoffPin = generateHandoffPin();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sessions (
        code, access_key_hash, handoff_pin_hash, handoff_pin_ciphertext,
        pin_verified, pin_failed_attempts, version, created_at, updated_at,
        customer_lang, partner_lang, location_json, coordination_json, confirmations_json, gps_json
      ) VALUES (?, ?, ?, ?, 0, 0, 1, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      code,
      sha256(accessKey),
      sha256(`${code}:${handoffPin}`),
      encryptPin(handoffPin),
      now,
      now,
      customerLang,
      partnerLang,
      JSON.stringify(defaultLocation()),
      JSON.stringify(defaultCoordination()),
      JSON.stringify(defaultConfirmations()),
      JSON.stringify(defaultGps())
    );

    const token = issueParticipantToken(code, creatorRole);
    const row = db.prepare("SELECT * FROM sessions WHERE code = ?").get(code);
    return {
      code,
      accessKey,
      token,
      role: creatorRole,
      session: serializeSessionForRole(row, creatorRole)
    };
  }

  function joinSession({ code, accessKey, role }) {
    const normalized = String(code || "").trim().toUpperCase();
    const row = db.prepare("SELECT * FROM sessions WHERE code = ?").get(normalized);
    if (!row) {
      const err = new Error("Delivery session not found.");
      err.status = 404;
      err.code = "SESSION_NOT_FOUND";
      throw err;
    }
    const providedHash = sha256(String(accessKey || "").trim().toUpperCase());
    if (!timingSafeEqualHex(providedHash, row.access_key_hash)) {
      const err = new Error("Invalid session access key.");
      err.status = 403;
      err.code = "INVALID_ACCESS_KEY";
      throw err;
    }

    const token = issueParticipantToken(normalized, role);
    return {
      code: normalized,
      token,
      role,
      session: serializeSessionForRole(row, role)
    };
  }

  function getSession(code, role) {
    const row = db.prepare("SELECT * FROM sessions WHERE code = ?").get(code);
    return serializeSessionForRole(row, role);
  }

  function updateSession(code, actorRole, patch) {
    const row = db.prepare("SELECT * FROM sessions WHERE code = ?").get(code);
    if (!row) {
      const err = new Error("Session not found.");
      err.status = 404;
      err.code = "SESSION_NOT_FOUND";
      throw err;
    }

    let location = JSON.parse(row.location_json);
    let coordination = JSON.parse(row.coordination_json);
    let confirmations = JSON.parse(row.confirmations_json);
    let gps = JSON.parse(row.gps_json);
    let customerLang = row.customer_lang;
    let partnerLang = row.partner_lang;

    if (patch.customerLanguage) customerLang = patch.customerLanguage;
    if (patch.partnerLanguage) partnerLang = patch.partnerLanguage;

    if (patch.location && typeof patch.location === "object") {
      location = { ...location, ...patch.location };
      // Address change invalidates mutual confirmation & delivery status
      confirmations = { customerConfirmed: false, partnerConfirmed: false };
      coordination = { ...coordination, delivered: false };
    }

    if (patch.gps && typeof patch.gps === "object") {
      if ("customer" in patch.gps) {
        if (actorRole !== "customer") {
          const err = new Error("Only the customer participant can update customer GPS location.");
          err.status = 403;
          err.code = "ROLE_FORBIDDEN";
          throw err;
        }
        gps.customer = patch.gps.customer;
      }
      if ("partner" in patch.gps) {
        if (actorRole !== "partner") {
          const err = new Error("Only the delivery partner participant can update partner GPS location.");
          err.status = 403;
          err.code = "ROLE_FORBIDDEN";
          throw err;
        }
        gps.partner = patch.gps.partner;
      }
    }

    if (patch.coordination && typeof patch.coordination === "object") {
      if (patch.coordination.delivered === true) {
        if (!confirmations.customerConfirmed || !confirmations.partnerConfirmed) {
          const err = new Error("Both customer and delivery partner must confirm before marking delivered.");
          err.status = 400;
          err.code = "CONFIRMATIONS_REQUIRED";
          throw err;
        }
        if (!row.pin_verified) {
          const err = new Error("Customer Handoff PIN must be verified on the server before completing delivery.");
          err.status = 400;
          err.code = "PIN_VERIFICATION_REQUIRED";
          throw err;
        }
      }
      coordination = { ...coordination, ...patch.coordination };
    }

    if (patch.confirmations && typeof patch.confirmations === "object") {
      if ("customerConfirmed" in patch.confirmations) {
        if (actorRole !== "customer") {
          const err = new Error("Only the customer participant can confirm as customer.");
          err.status = 403;
          err.code = "ROLE_FORBIDDEN";
          throw err;
        }
        confirmations.customerConfirmed = Boolean(patch.confirmations.customerConfirmed);
        if (!confirmations.customerConfirmed) coordination.delivered = false;
      }
      if ("partnerConfirmed" in patch.confirmations) {
        if (actorRole !== "partner") {
          const err = new Error("Only the delivery partner participant can confirm as partner.");
          err.status = 403;
          err.code = "ROLE_FORBIDDEN";
          throw err;
        }
        confirmations.partnerConfirmed = Boolean(patch.confirmations.partnerConfirmed);
        if (!confirmations.partnerConfirmed) coordination.delivered = false;
      }
    }

    if (Array.isArray(patch.appendMessages) && patch.appendMessages.length > 0) {
      const maxRow = db
        .prepare("SELECT COALESCE(MAX(seq), 0) AS maxSeq FROM messages WHERE session_code = ?")
        .get(code);
      let nextSeq = (maxRow?.maxSeq || 0) + 1;

      const insertMsg = db.prepare(`
        INSERT OR IGNORE INTO messages (
          id, session_code, seq, speaker, original_text, source_lang,
          translated_text, target_lang, translation_status, translation_provider,
          share_type, share_payload_json, timestamp_label, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const msg of patch.appendMessages) {
        insertMsg.run(
          msg.id,
          code,
          nextSeq,
          actorRole,
          msg.originalText,
          msg.sourceLang,
          msg.translatedText ?? null,
          msg.targetLang,
          msg.translationStatus || "unavailable",
          msg.translationProvider || null,
          msg.shareType || null,
          msg.sharePayload ? JSON.stringify(msg.sharePayload) : null,
          msg.timestamp || new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
          new Date().toISOString()
        );
        nextSeq += 1;
      }

      confirmations = { customerConfirmed: false, partnerConfirmed: false };
      coordination = { ...coordination, delivered: false };
    }

    if (patch.clearMessages === true) {
      db.prepare("DELETE FROM messages WHERE session_code = ?").run(code);
    }

    const nextVersion = row.version + 1;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE sessions SET
        version = ?,
        updated_at = ?,
        customer_lang = ?,
        partner_lang = ?,
        location_json = ?,
        coordination_json = ?,
        confirmations_json = ?,
        gps_json = ?
      WHERE code = ?
    `).run(
      nextVersion,
      now,
      customerLang,
      partnerLang,
      JSON.stringify(location),
      JSON.stringify(coordination),
      JSON.stringify(confirmations),
      JSON.stringify(gps),
      code
    );

    return {
      customerSession: getSession(code, "customer"),
      partnerSession: getSession(code, "partner")
    };
  }

  function verifyHandoffPin(code, submittedPin) {
    const row = db.prepare("SELECT * FROM sessions WHERE code = ?").get(code);
    if (!row) {
      const err = new Error("Session not found.");
      err.status = 404;
      err.code = "SESSION_NOT_FOUND";
      throw err;
    }

    if (row.pin_failed_attempts >= 5 && !row.pin_verified) {
      const err = new Error("Too many incorrect PIN attempts. Ask customer to check their session PIN or create a new session.");
      err.status = 429;
      err.code = "PIN_LOCKED";
      throw err;
    }

    const cleanPin = String(submittedPin || "").trim();
    const expectedHash = row.handoff_pin_hash;
    const actualHash = sha256(`${code}:${cleanPin}`);
    if (!timingSafeEqualHex(actualHash, expectedHash)) {
      const nextAttempts = row.pin_failed_attempts + 1;
      db.prepare("UPDATE sessions SET pin_failed_attempts = ?, updated_at = ? WHERE code = ?").run(
        nextAttempts,
        new Date().toISOString(),
        code
      );
      return {
        verified: false,
        attemptsRemaining: Math.max(0, 5 - nextAttempts)
      };
    }

    db.prepare(
      "UPDATE sessions SET pin_verified = 1, version = version + 1, updated_at = ? WHERE code = ?"
    ).run(new Date().toISOString(), code);

    return {
      verified: true,
      customerSession: getSession(code, "customer"),
      partnerSession: getSession(code, "partner")
    };
  }

  return {
    db,
    createSession,
    joinSession,
    authenticateToken,
    getSession,
    updateSession,
    verifyHandoffPin,
    close: () => db.close()
  };
}
