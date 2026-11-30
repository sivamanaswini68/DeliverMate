import { PHRASE_BOOK, getLangInfo, getPhrase, matchPhraseKey } from "./languagesAndScenarios.js";

const SCRIPT_PATTERNS = [
  { code: "te-IN", regex: /[\u0C00-\u0C7F]/g },
  { code: "hi-IN", regex: /[\u0900-\u097F]/g },
  { code: "ta-IN", regex: /[\u0B80-\u0BFF]/g },
  { code: "kn-IN", regex: /[\u0C80-\u0CFF]/g },
  { code: "ml-IN", regex: /[\u0D00-\u0D7F]/g },
  { code: "bn-IN", regex: /[\u0980-\u09FF]/g }
];

const ROMANIZED_TE_TERMS = [
  "nenu", "unnanu", "randi", "tarvata", "ikkada", "ekkada", "kinda", "vastunna",
  "pettu", "pettandi", "cheppandi", "bayata", "intlo", "sayantram", "ganta"
];

const ROMANIZED_HI_TERMS = [
  "main", "hoon", "hain", "kahan", "aao", "aaiye", "ruko", "rukiye", "baje",
  "ke baad", "paas", "rakh", "darwaze", "niche", "abhi", "jaldi", "bhai"
];

const ENGLISH_DELIVERY_TERMS = [
  "gate", "floor", "flat", "block", "apartment", "guard", "security", "call",
  "deliver", "order", "please", "wait", "coming", "evening", "morning", "door", "pin",
  "college", "office", "home", "lobby", "minutes", "mins", "pm", "am"
];

export function detectScriptLanguage(text) {
  if (!text || typeof text !== "string") return null;

  let bestCode = null;
  let bestCount = 0;

  for (const { code, regex } of SCRIPT_PATTERNS) {
    const matches = text.match(regex);
    const count = matches ? matches.length : 0;
    if (count > bestCount) {
      bestCount = count;
      bestCode = code;
    }
  }

  if (bestCode) return bestCode;

  const lower = text.toLowerCase();
  if (ROMANIZED_TE_TERMS.some((term) => lower.includes(term))) return "te-IN";
  if (ROMANIZED_HI_TERMS.some((term) => lower.includes(term))) return "hi-IN";
  if (/[a-zA-Z]/.test(text)) return "en-IN";
  return null;
}

export function isCodeMixedText(text) {
  if (!text || typeof text !== "string") return false;
  let scriptHits = 0;
  for (const { regex } of SCRIPT_PATTERNS) {
    if (regex.test(text)) scriptHits += 1;
    regex.lastIndex = 0;
  }
  const hasLatin = /[a-zA-Z]{2,}/.test(text);
  if (scriptHits >= 1 && hasLatin) return true;

  const lower = text.toLowerCase();
  const hasRomanIndic =
    ROMANIZED_TE_TERMS.some((t) => lower.includes(t)) ||
    ROMANIZED_HI_TERMS.some((t) => lower.includes(t));
  const hasEnglish = ENGLISH_DELIVERY_TERMS.some((t) => lower.includes(t));
  return hasRomanIndic && hasEnglish;
}

// Extract structured flat / block / floor / time tokens for clearer translation
function extractStructuredTokens(text) {
  const flatMatch = text.match(/\b(?:flat|apt|apartment|house|no\.?)\s*#?\s*([a-z0-9-]*\d[a-z0-9-]*)\b/i);
  const blockMatch = text.match(/\b(?:block|wing|tower)\s+([a-z0-9-]+)\b/i);
  const floorMatch = text.match(/\b(\d+(?:st|nd|rd|th)?)\s*floor\b/i);
  const timeMatch = text.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i);

  return {
    flat: flatMatch ? flatMatch[1] : null,
    block: blockMatch ? blockMatch[1].toUpperCase() : null,
    floor: floorMatch ? floorMatch[1] : null,
    time: timeMatch ? timeMatch[1] : null
  };
}

function formatStructuredTranslation(tokens, targetLang) {
  const parts = [];
  if (tokens.block) {
    parts.push(
      targetLang === "te-IN"
        ? `బ్లాక్ ${tokens.block}`
        : targetLang === "hi-IN"
          ? `ब्लॉक ${tokens.block}`
          : `Block ${tokens.block}`
    );
  }
  if (tokens.floor) {
    parts.push(
      targetLang === "te-IN"
        ? `${tokens.floor} అంతస్తు`
        : targetLang === "hi-IN"
          ? `${tokens.floor} मंज़िल`
          : `${tokens.floor} Floor`
    );
  }
  if (tokens.flat) {
    parts.push(
      targetLang === "te-IN"
        ? `ఫ్లాట్ ${tokens.flat}`
        : targetLang === "hi-IN"
          ? `फ़्लैट ${tokens.flat}`
          : `Flat ${tokens.flat}`
    );
  }
  if (parts.length === 0) return null;

  const joined = parts.join(", ");
  if (targetLang === "te-IN") return `దయచేసి ${joined} వద్దకు రండి.`;
  if (targetLang === "hi-IN") return `कृपया ${joined} पर आइए।`;
  return `Please deliver to ${joined}.`;
}

export function translateWithEngine({ text, sourceLang, targetLang }) {
  const trimmed = (text || "").trim();
  if (!trimmed) {
    return {
      translatedText: "",
      detectedLang: sourceLang,
      isCodeMixed: false,
      languageMismatch: false,
      confidence: 0,
      uncertain: true,
      mode: "demo",
      phraseKey: null
    };
  }

  const detectedLang = detectScriptLanguage(trimmed) || sourceLang;
  const codeMixed = isCodeMixedText(trimmed);
  // Only flag mismatch when a distinct non-English script clearly differs from selected sourceLang
  const nonLatinDetected =
    detectedLang && detectedLang !== "en-IN" && detectedLang !== sourceLang && !codeMixed;
  const effectiveSource = nonLatinDetected ? detectedLang : sourceLang;

  const phraseKey = matchPhraseKey(trimmed);
  if (phraseKey && PHRASE_BOOK[phraseKey]) {
    return {
      translatedText: getPhrase(phraseKey, targetLang),
      detectedLang: effectiveSource,
      isCodeMixed: codeMixed,
      languageMismatch: Boolean(nonLatinDetected),
      confidence: 0.94,
      uncertain: false,
      mode: "demo",
      phraseKey
    };
  }

  const tokens = extractStructuredTokens(trimmed);
  const structuredTranslation = formatStructuredTranslation(tokens, targetLang);
  if (structuredTranslation) {
    return {
      translatedText: structuredTranslation,
      detectedLang: effectiveSource,
      isCodeMixed: codeMixed,
      languageMismatch: Boolean(nonLatinDetected),
      confidence: 0.82,
      uncertain: false,
      mode: "demo",
      phraseKey: null
    };
  }

  const targetInfo = getLangInfo(targetLang);
  return {
    translatedText: trimmed,
    detectedLang: effectiveSource,
    isCodeMixed: codeMixed,
    languageMismatch: Boolean(nonLatinDetected),
    confidence: 0.42,
    uncertain: true,
    mode: "demo",
    targetNative: targetInfo.native,
    phraseKey: null
  };
}
