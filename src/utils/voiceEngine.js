export const MAX_RECORDING_SECONDS = 60;

export function selectVoiceForLanguage(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0 || !langCode) {
    return { voice: null, matchType: "none" };
  }

  const normalized = langCode.toLowerCase();
  const prefix = normalized.split("-")[0];

  // Prefer exact locale match (e.g. te-IN, hi-IN, en-IN)
  const exact = voices.find((v) => v.lang && v.lang.toLowerCase() === normalized);
  if (exact) {
    return { voice: exact, matchType: "exact" };
  }

  // Fallback to language prefix match (e.g. hi, te, en)
  const byPrefix = voices.find(
    (v) => v.lang && v.lang.toLowerCase().split("-")[0] === prefix
  );
  if (byPrefix) {
    return { voice: byPrefix, matchType: "prefix" };
  }

  return { voice: null, matchType: "none" };
}

export function getSpeechCapabilities() {
  const hasTTS = typeof window !== "undefined" && "speechSynthesis" in window;
  const hasSTT =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  return { hasTTS, hasSTT };
}

export function getLanguageDisplayLabel(langCode, nativeName) {
  return `${nativeName} (${langCode})`;
}
