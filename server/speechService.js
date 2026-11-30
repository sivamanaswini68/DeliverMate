import dns from "node:dns";
import { isSupportedSpokenLanguage } from "../src/data/languagesAndScenarios.js";

dns.setDefaultResultOrder("ipv4first");

const REQUEST_TIMEOUT_MS = 8000;

const GOOGLE_VOICE_MAP = {
  "en-IN": "en-IN-Standard-A",
  "hi-IN": "hi-IN-Standard-A",
  "te-IN": "te-IN-Standard-A",
  "ta-IN": "ta-IN-Standard-A",
  "kn-IN": "kn-IN-Standard-A",
  "ml-IN": "ml-IN-Standard-A",
  "mr-IN": "mr-IN-Standard-A",
  "bn-IN": "bn-IN-Standard-A"
};

const AZURE_VOICE_MAP = {
  "en-IN": "en-IN-NeerjaNeural",
  "hi-IN": "hi-IN-SwaraNeural",
  "te-IN": "te-IN-ShrutiNeural",
  "ta-IN": "ta-IN-PallaviNeural",
  "kn-IN": "kn-IN-SapnaNeural",
  "ml-IN": "ml-IN-SobhanaNeural",
  "mr-IN": "mr-IN-AarohiNeural",
  "bn-IN": "bn-IN-TanishaaNeural"
};

export function getSpeechConfig() {
  const forced = String(process.env.TTS_PROVIDER || "").trim().toLowerCase();
  if (forced === "none" || forced === "browser-only") {
    return {
      ttsConfigured: false,
      provider: null,
      requiredEnvVars: ["GOOGLE_TTS_API_KEY", "AZURE_SPEECH_KEY", "SPEECH_API_KEY"]
    };
  }

  if (process.env.GOOGLE_TTS_API_KEY || (forced === "google" && process.env.SPEECH_API_KEY) || (!forced && process.env.SPEECH_API_KEY)) {
    return {
      ttsConfigured: true,
      provider: "google-tts",
      apiKey: process.env.GOOGLE_TTS_API_KEY || process.env.SPEECH_API_KEY
    };
  }

  if (process.env.AZURE_SPEECH_KEY) {
    return {
      ttsConfigured: true,
      provider: "azure-tts",
      apiKey: process.env.AZURE_SPEECH_KEY,
      region: process.env.AZURE_SPEECH_REGION || "centralindia"
    };
  }

  return {
    ttsConfigured: false,
    provider: null,
    requiredEnvVars: ["GOOGLE_TTS_API_KEY", "AZURE_SPEECH_KEY", "SPEECH_API_KEY"]
  };
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function synthesizeSpeech({ text, languageCode }) {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    const err = new Error("Speech text cannot be empty.");
    err.status = 400;
    err.code = "EMPTY_TEXT";
    throw err;
  }

  if (!isSupportedSpokenLanguage(languageCode)) {
    const err = new Error("Unsupported speech language.");
    err.status = 400;
    err.code = "UNSUPPORTED_LANGUAGE";
    throw err;
  }

  const config = getSpeechConfig();
  if (!config.ttsConfigured) {
    const err = new Error(
      "Backend TTS service is not configured. Set GOOGLE_TTS_API_KEY (or SPEECH_API_KEY) or AZURE_SPEECH_KEY."
    );
    err.status = 503;
    err.code = "TTS_NOT_CONFIGURED";
    err.requiredEnvVars = config.requiredEnvVars;
    throw err;
  }

  try {
    if (config.provider === "google-tts") {
      const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(config.apiKey)}`;
      const voiceName = GOOGLE_VOICE_MAP[languageCode] || `${languageCode}-Standard-A`;
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: trimmed },
          voice: { languageCode, name: voiceName },
          audioConfig: { audioEncoding: "MP3" }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.audioContent) {
        throw new Error(data?.error?.message || `Google TTS HTTP ${res.status}`);
      }
      return {
        ok: true,
        audioContent: data.audioContent,
        mimeType: "audio/mpeg",
        provider: config.provider,
        voiceName
      };
    }

    if (config.provider === "azure-tts") {
      const voiceName = AZURE_VOICE_MAP[languageCode] || "en-IN-NeerjaNeural";
      const url = `https://${encodeURIComponent(config.region)}.tts.speech.microsoft.com/cognitiveservices/v1`;
      const ssml = `<speak version='1.0' xml:lang='${escapeXml(languageCode)}'><voice name='${escapeXml(voiceName)}'>${escapeXml(trimmed)}</voice></speak>`;
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": config.apiKey,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-16khz-128kbitrate-mono-mp3"
        },
        body: ssml
      });
      if (!res.ok) {
        throw new Error(`Azure TTS HTTP ${res.status}`);
      }
      const arr = await res.arrayBuffer();
      const base64 = Buffer.from(arr).toString("base64");
      return {
        ok: true,
        audioContent: base64,
        mimeType: "audio/mpeg",
        provider: config.provider,
        voiceName
      };
    }

    throw new Error(`Unsupported TTS provider: ${config.provider}`);
  } catch (error) {
    const err = new Error(error?.message || "Speech synthesis request failed.");
    err.status = 502;
    err.code = "TTS_PROVIDER_ERROR";
    throw err;
  }
}
