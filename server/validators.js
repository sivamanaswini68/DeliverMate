import { isSupportedSpokenLanguage } from "../src/data/languagesAndScenarios.js";

const PREFERENCES = new Set(["hand", "door", "guard", "call"]);
const ORDER_TYPES = new Set(["parcel", "grocery", "food"]);
const TIME_SLOTS = new Set(["", "now", "after-7", "after-730", "tomorrow-morning"]);
const PARTNER_REPLIES = new Set([
  "pending",
  "accepted-now",
  "accepted-gate",
  "accepted-7",
  "accepted-730",
  "suggest",
  "unable"
]);
const TRACKER_STAGES = new Set(["picked_up", "on_way", "near_gate", "handed_over"]);
const TRANSLATION_STATUSES = new Set(["translated", "same-language", "unavailable", "error"]);
const SHARE_TYPES = new Set(["location", "time"]);

export function cleanString(val, maxLen = 200) {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function validateSessionCode(raw) {
  const code = cleanString(raw, 24).toUpperCase();
  return /^[A-Z0-9-]{4,20}$/.test(code) ? code : null;
}

export function validateRole(raw) {
  return raw === "customer" || raw === "partner" ? raw : null;
}

export function validatePinFormat(raw) {
  const pin = cleanString(raw, 10);
  return /^\d{4}$/.test(pin) ? pin : null;
}

export function validateGpsPayload(raw) {
  if (raw === null) return { ok: true, value: null };
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "GPS payload must be an object or null." };
  }
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  const accuracy = raw.accuracy === undefined ? 0 : Number(raw.accuracy);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: "Invalid GPS latitude." };
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return { ok: false, error: "Invalid GPS longitude." };
  }
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100000) {
    return { ok: false, error: "Invalid GPS accuracy." };
  }

  return {
    ok: true,
    value: {
      lat,
      lng,
      accuracy: Math.round(accuracy),
      updatedAt: new Date().toISOString()
    }
  };
}

export function validateLocationPatch(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid location object." };
  const out = {};
  if ("building" in raw) out.building = cleanString(raw.building, 160);
  if ("block" in raw) out.block = cleanString(raw.block, 80);
  if ("apartment" in raw) out.apartment = cleanString(raw.apartment, 80);
  if ("floor" in raw) out.floor = cleanString(raw.floor, 80);
  if ("landmark" in raw) out.landmark = cleanString(raw.landmark, 160);
  if ("orderNotes" in raw) out.orderNotes = cleanString(raw.orderNotes, 240);
  if ("preference" in raw) {
    if (!PREFERENCES.has(raw.preference)) {
      return { ok: false, error: "Invalid delivery preference." };
    }
    out.preference = raw.preference;
  }
  if ("orderType" in raw) {
    if (!ORDER_TYPES.has(raw.orderType)) {
      return { ok: false, error: "Invalid order type." };
    }
    out.orderType = raw.orderType;
  }
  return { ok: true, value: out };
}

export function validateCoordinationPatch(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid coordination object." };
  const out = {};
  if ("time" in raw) {
    if (!TIME_SLOTS.has(raw.time)) return { ok: false, error: "Invalid delivery time slot." };
    out.time = raw.time;
  }
  if ("suggestedTime" in raw) {
    if (!TIME_SLOTS.has(raw.suggestedTime)) return { ok: false, error: "Invalid suggested time slot." };
    out.suggestedTime = raw.suggestedTime;
  }
  if ("partnerReply" in raw) {
    if (!PARTNER_REPLIES.has(raw.partnerReply)) return { ok: false, error: "Invalid partner reply status." };
    out.partnerReply = raw.partnerReply;
  }
  if ("trackerStage" in raw) {
    if (!TRACKER_STAGES.has(raw.trackerStage)) return { ok: false, error: "Invalid tracker stage." };
    out.trackerStage = raw.trackerStage;
  }
  if ("orderType" in raw) {
    if (!ORDER_TYPES.has(raw.orderType)) return { ok: false, error: "Invalid order type." };
    out.orderType = raw.orderType;
  }
  if ("delivered" in raw) {
    if (typeof raw.delivered !== "boolean") return { ok: false, error: "delivered must be boolean." };
    out.delivered = raw.delivered;
  }
  return { ok: true, value: out };
}

export function validateMessageItem(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid message item." };
  const id = cleanString(raw.id, 80);
  const originalText = cleanString(raw.originalText, 2000);
  const sourceLang = cleanString(raw.sourceLang, 16);
  const targetLang = cleanString(raw.targetLang, 16);

  if (!id) return { ok: false, error: "Message id is required." };
  if (!originalText) return { ok: false, error: "Message originalText cannot be empty." };
  if (!isSupportedSpokenLanguage(sourceLang) || !isSupportedSpokenLanguage(targetLang)) {
    return { ok: false, error: "Unsupported message language." };
  }

  let translatedText = null;
  if (raw.translatedText !== null && raw.translatedText !== undefined) {
    translatedText = cleanString(raw.translatedText, 4000) || null;
  }

  const translationStatus = TRANSLATION_STATUSES.has(raw.translationStatus)
    ? raw.translationStatus
    : "unavailable";

  let shareType = null;
  if (raw.shareType !== null && raw.shareType !== undefined) {
    if (!SHARE_TYPES.has(raw.shareType)) {
      return { ok: false, error: "Invalid shareType." };
    }
    shareType = raw.shareType;
  }

  return {
    ok: true,
    value: {
      id,
      originalText,
      sourceLang,
      translatedText,
      targetLang,
      translationStatus,
      translationProvider: cleanString(raw.translationProvider || "", 60) || null,
      shareType,
      sharePayload: raw.sharePayload && typeof raw.sharePayload === "object" ? raw.sharePayload : null,
      timestamp: cleanString(raw.timestamp || "", 40) || new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    }
  };
}
