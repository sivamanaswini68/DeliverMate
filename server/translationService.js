import dns from "node:dns";
import { getLangInfo, isSupportedSpokenLanguage } from "../src/data/languagesAndScenarios.js";

dns.setDefaultResultOrder("ipv4first");

const REQUEST_TIMEOUT_MS = 15000;

function toBaseIsoCode(bcp47) {
  return String(bcp47 || "en-IN").split("-")[0].toLowerCase();
}

export function getTranslationConfig() {
  const forced = String(process.env.TRANSLATION_PROVIDER || "").trim().toLowerCase();
  if (forced === "none" || forced === "disabled") {
    return {
      configured: false,
      provider: null,
      requiredEnvVars: [
        "GOOGLE_TRANSLATE_API_KEY",
        "AZURE_TRANSLATOR_KEY",
        "LIBRETRANSLATE_URL",
        "GEMINI_API_KEY"
      ]
    };
  }

  if ((forced === "google" || !forced) && (process.env.GOOGLE_TRANSLATE_API_KEY || (forced === "google" && process.env.TRANSLATION_API_KEY))) {
    return {
      configured: true,
      provider: "google",
      apiKey: process.env.GOOGLE_TRANSLATE_API_KEY || process.env.TRANSLATION_API_KEY
    };
  }

  if ((forced === "azure" || !forced) && (process.env.AZURE_TRANSLATOR_KEY || (forced === "azure" && process.env.TRANSLATION_API_KEY))) {
    return {
      configured: true,
      provider: "azure",
      apiKey: process.env.AZURE_TRANSLATOR_KEY || process.env.TRANSLATION_API_KEY,
      region: process.env.AZURE_TRANSLATOR_REGION || "global",
      endpoint: process.env.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com"
    };
  }

  if ((forced === "libretranslate" || !forced) && process.env.LIBRETRANSLATE_URL) {
    return {
      configured: true,
      provider: "libretranslate",
      url: process.env.LIBRETRANSLATE_URL,
      apiKey: process.env.LIBRETRANSLATE_API_KEY || process.env.TRANSLATION_API_KEY || ""
    };
  }

  if ((forced === "gemini" || !forced) && process.env.GEMINI_API_KEY) {
    return {
      configured: true,
      provider: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_TRANSLATION_MODEL || "gemini-3.1-flash-lite"
    };
  }

  return {
    configured: false,
    provider: null,
    requiredEnvVars: [
      "GOOGLE_TRANSLATE_API_KEY",
      "AZURE_TRANSLATOR_KEY",
      "LIBRETRANSLATE_URL",
      "GEMINI_API_KEY"
    ]
  };
}

async function fetchWithTimeout(url, options) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
      lastErr = err;
      if (err?.name === "AbortError" || attempt === 1) throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function translateWithGoogle({ text, sourceCode, targetCode, apiKey }) {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      q: text,
      source: sourceCode,
      target: targetCode,
      format: "text"
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Google Translate HTTP ${res.status}`);
  }
  const translatedText = data?.data?.translations?.[0]?.translatedText;
  if (typeof translatedText !== "string" || !translatedText.trim()) {
    throw new Error("Google Translate returned an empty response.");
  }
  return translatedText.trim();
}

async function translateWithAzure({ text, sourceCode, targetCode, apiKey, region, endpoint }) {
  const base = endpoint.replace(/\/+$/, "");
  const url = `${base}/translate?api-version=3.0&from=${encodeURIComponent(sourceCode)}&to=${encodeURIComponent(targetCode)}`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Ocp-Apim-Subscription-Key": apiKey,
      "Ocp-Apim-Subscription-Region": region
    },
    body: JSON.stringify([{ Text: text }])
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Azure Translator HTTP ${res.status}`);
  }
  const translatedText = data?.[0]?.translations?.[0]?.text;
  if (typeof translatedText !== "string" || !translatedText.trim()) {
    throw new Error("Azure Translator returned an empty response.");
  }
  return translatedText.trim();
}

async function translateWithLibreTranslate({ text, sourceCode, targetCode, url, apiKey }) {
  const endpoint = url.endsWith("/translate") ? url : `${url.replace(/\/+$/, "")}/translate`;
  const payload = {
    q: text,
    source: sourceCode,
    target: targetCode,
    format: "text"
  };
  if (apiKey) payload.api_key = apiKey;

  const res = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `LibreTranslate HTTP ${res.status}`);
  }
  const translatedText = data?.translatedText;
  if (typeof translatedText !== "string" || !translatedText.trim()) {
    throw new Error("LibreTranslate returned an empty response.");
  }
  return translatedText.trim();
}

async function translateWithGemini({ text, sourceLang, targetLang, apiKey, model }) {
  const srcInfo = getLangInfo(sourceLang);
  const tgtInfo = getLangInfo(targetLang);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const prompt = [
    `Translate the following delivery coordination message from ${srcInfo.label} (${sourceLang}) to natural, polite spoken ${tgtInfo.label} (${targetLang}) in native script.`,
    "Preserve numbers, flat/block/apartment identifiers, times, and landmarks accurately.",
    "Return ONLY valid JSON with key \"translatedText\".",
    "",
    `Message: ${JSON.stringify(text)}`
  ].join("\n");

  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json"
      }
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini Translation HTTP ${res.status}`);
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const parsed = JSON.parse(rawText);
  if (typeof parsed?.translatedText !== "string" || !parsed.translatedText.trim()) {
    throw new Error("Gemini returned an empty translation.");
  }
  return parsed.translatedText.trim();
}

export async function translateMessage({ text, sourceLang, targetLang }) {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    const err = new Error("Message text cannot be empty.");
    err.status = 400;
    err.code = "EMPTY_TEXT";
    throw err;
  }

  if (!isSupportedSpokenLanguage(sourceLang) || !isSupportedSpokenLanguage(targetLang)) {
    const err = new Error("Unsupported source or target language.");
    err.status = 400;
    err.code = "UNSUPPORTED_LANGUAGE";
    throw err;
  }

  if (sourceLang === targetLang) {
    return {
      ok: true,
      translatedText: trimmed,
      sourceLang,
      targetLang,
      provider: "direct-same-language",
      sameLanguage: true
    };
  }

  const config = getTranslationConfig();
  if (!config.configured) {
    const err = new Error(
      "Machine translation is not configured on the server. Set GOOGLE_TRANSLATE_API_KEY, AZURE_TRANSLATOR_KEY, LIBRETRANSLATE_URL, or GEMINI_API_KEY."
    );
    err.status = 503;
    err.code = "TRANSLATION_NOT_CONFIGURED";
    err.requiredEnvVars = config.requiredEnvVars;
    throw err;
  }

  const sourceCode = toBaseIsoCode(sourceLang);
  const targetCode = toBaseIsoCode(targetLang);

  try {
    let translatedText = "";
    if (config.provider === "google") {
      translatedText = await translateWithGoogle({
        text: trimmed,
        sourceCode,
        targetCode,
        apiKey: config.apiKey
      });
    } else if (config.provider === "azure") {
      translatedText = await translateWithAzure({
        text: trimmed,
        sourceCode,
        targetCode,
        apiKey: config.apiKey,
        region: config.region,
        endpoint: config.endpoint
      });
    } else if (config.provider === "libretranslate") {
      translatedText = await translateWithLibreTranslate({
        text: trimmed,
        sourceCode,
        targetCode,
        url: config.url,
        apiKey: config.apiKey
      });
    } else if (config.provider === "gemini") {
      translatedText = await translateWithGemini({
        text: trimmed,
        sourceLang,
        targetLang,
        apiKey: config.apiKey,
        model: config.model
      });
    } else {
      throw new Error(`Unsupported translation provider: ${config.provider}`);
    }

    return {
      ok: true,
      translatedText,
      sourceLang,
      targetLang,
      provider: config.provider,
      sameLanguage: false
    };
  } catch (error) {
    const err = new Error(error?.message || "Translation provider request failed.");
    err.status = 502;
    err.code = "TRANSLATION_PROVIDER_ERROR";
    err.provider = config.provider;
    throw err;
  }
}
