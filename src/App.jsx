import React, { useEffect, useMemo, useRef, useState } from "react";
import deliverMateLogo from "./assets/delivermate-logo.jpg";
import {
  CheckCircleIcon,
  GlobeTranslateIcon,
  InstructionIcon,
  MicIcon,
  PhoneConnectIcon,
  SendIcon,
  SwapIcon,
  VolumePlayIcon
} from "./components/Icons.jsx";
import LanguageModal from "./components/LanguageModal.jsx";
import LiveTrackerMap from "./components/LiveTrackerMap.jsx";
import {
  CUSTOMER_QUICK_REPLIES,
  PARTNER_QUICK_REPLIES,
  SPOKEN_LANGUAGES,
  formatLocationShareMessage,
  formatTimeMessage,
  getLangInfo,
  getPhrase,
  isSupportedSpokenLanguage
} from "./data/languagesAndScenarios.js";
import { UI_LANGUAGES, formatCopy } from "./data/translations.js";
import {
  MAX_RECORDING_SECONDS,
  getLanguageDisplayLabel,
  getSpeechCapabilities,
  selectVoiceForLanguage
} from "./utils/voiceEngine.js";

const STORAGE_LANG_KEY = "delivermate_ui_lang";
const SESSION_AUTH_KEY = "delivermate_session_auth";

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

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function loadStoredAuth() {
  try {
    const raw = sessionStorage.getItem(SESSION_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.code && parsed?.token && parsed?.role) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveStoredAuth(auth) {
  try {
    if (auth) {
      sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify(auth));
    } else {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function getInviteParamsFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const session = params.get("session")?.trim().toUpperCase() || "";
    const key = params.get("key")?.trim().toUpperCase() || "";
    const role = params.get("role") === "customer" ? "customer" : "partner";
    return { session, key, role };
  } catch {
    return { session: "", key: "", role: "partner" };
  }
}

function App() {
  const inviteParams = useMemo(() => getInviteParamsFromUrl(), []);
  const initialStoredAuth = useMemo(() => loadStoredAuth(), []);

  const [uiLanguage, setUiLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved && UI_LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return "en";
  });

  const [activeMode, setActiveMode] = useState("home"); // "home" | "simple" | "advanced"
  const [sessionAuth, setSessionAuth] = useState(initialStoredAuth);
  const [sessionCodeInput, setSessionCodeInput] = useState(
    inviteParams.session || initialStoredAuth?.code || ""
  );
  const [accessKeyInput, setAccessKeyInput] = useState(
    inviteParams.key || initialStoredAuth?.accessKey || ""
  );
  const [connectionStatus, setConnectionStatus] = useState("syncing"); // "connected" | "syncing" | "disconnected"
  const [healthInfo, setHealthInfo] = useState(null);

  const [langModalOpen, setLangModalOpen] = useState(false);
  const [role, setRole] = useState(
    initialStoredAuth?.role || (inviteParams.session ? inviteParams.role : "customer")
  );
  const [customerLanguage, setCustomerLanguage] = useState("te-IN");
  const [partnerLanguage, setPartnerLanguage] = useState("hi-IN");
  const [messages, setMessages] = useState([]);
  const [composerText, setComposerText] = useState("");

  // Simple Voice Mode draft state
  const [draftSpeech, setDraftSpeech] = useState("");
  const [draftTranslation, setDraftTranslation] = useState("");
  const [draftTranslationStatus, setDraftTranslationStatus] = useState("idle"); // "idle" | "loading" | "ok" | "unavailable" | "error"
  const [draftTranslationError, setDraftTranslationError] = useState("");
  const [draftProvider, setDraftProvider] = useState("");
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Structured location coordination state (empty until entered by user)
  const [building, setBuilding] = useState("");
  const [block, setBlock] = useState("");
  const [apartment, setApartment] = useState("");
  const [floor, setFloor] = useState("");
  const [landmark, setLandmark] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // Real device GPS state
  const [customerGps, setCustomerGps] = useState(null);
  const [partnerGps, setPartnerGps] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(null);
  const [liveWatchActive, setLiveWatchActive] = useState(false);
  const [gpsError, setGpsError] = useState("");

  // Audio playback state
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [audioState, setAudioState] = useState({
    status: "idle", // "idle" | "playing" | "paused"
    msgId: null,
    languageCode: "",
    languageLabel: "",
    voiceName: ""
  });

  const [preference, setPreference] = useState("hand");
  const [time, setTime] = useState("now");
  const [partnerReply, setPartnerReply] = useState("pending");
  const [suggestedTime, setSuggestedTime] = useState("");

  const [trackerStage, setTrackerStage] = useState("on_way");
  const [orderType, setOrderType] = useState("parcel");
  const [delivered, setDelivered] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [customerConfirmed, setCustomerConfirmed] = useState(false);
  const [partnerConfirmed, setPartnerConfirmed] = useState(false);

  // Server-generated & server-verified Handoff PIN
  const [handoffPin, setHandoffPin] = useState(null);
  const [pinVerified, setPinVerified] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinErrorText, setPinErrorText] = useState("");

  const [noticeState, setNoticeState] = useState({ key: "ready", vars: {} });
  const [listening, setListening] = useState(false);
  const [copiedType, setCopiedType] = useState(""); // "" | "code" | "invite"

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const sttFinalTranscriptRef = useRef("");
  const sttModeRef = useRef("simple");
  const audioElementRef = useRef(null);
  const gpsWatchIdRef = useRef(null);
  const lastLiveGpsSentRef = useRef(0);

  const wsRef = useRef(null);
  const lastVersionRef = useRef(0);
  const pendingMessagesRef = useRef([]);
  const pendingPatchQueueRef = useRef([]);
  const locationSyncTimerRef = useRef(null);
  const suppressRemoteLocationRef = useRef(false);
  const knownMessageIdsRef = useRef(new Set());
  const ownSentMessageIdsRef = useRef(new Set());
  const sessionAuthRef = useRef(sessionAuth);
  const healthInfoRef = useRef(healthInfo);

  const voiceSettingsRef = useRef({
    autoSpeak: false,
    isMuted: false,
    role: "customer",
    customerLanguage: "te-IN",
    partnerLanguage: "hi-IN"
  });
  const locationRef = useRef({
    building: "",
    block: "",
    apartment: "",
    floor: "",
    landmark: "",
    orderNotes: "",
    preference: "hand",
    orderType: "parcel"
  });

  const t = (key, vars = {}) => formatCopy(uiLanguage, key, vars);
  const speechCaps = useMemo(() => getSpeechCapabilities(), []);

  useEffect(() => {
    sessionAuthRef.current = sessionAuth;
  }, [sessionAuth]);

  useEffect(() => {
    healthInfoRef.current = healthInfo;
  }, [healthInfo]);

  useEffect(() => {
    document.documentElement.lang = uiLanguage;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, uiLanguage);
    } catch {
      // ignore storage errors
    }
  }, [uiLanguage]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages.length]);

  useEffect(() => {
    voiceSettingsRef.current = {
      autoSpeak,
      isMuted,
      role,
      customerLanguage,
      partnerLanguage
    };
  }, [autoSpeak, isMuted, role, customerLanguage, partnerLanguage]);

  // Fetch real server health & integration configuration status
  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setHealthInfo(data);
      })
      .catch(() => {
        // leave healthInfo null if offline
      });
  }, []);

  // Auto-join from URL invite link (?session=DM-XXXX&key=YYYY) if present and not already authenticated for that session
  useEffect(() => {
    if (!inviteParams.session || !inviteParams.key) return;
    if (sessionAuth?.code === inviteParams.session && sessionAuth?.token) return;
    joinExistingSession(inviteParams.session, inviteParams.key, inviteParams.role);
  }, []);

  // Load browser SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const syncVoices = () => {
      try {
        setAvailableVoices(window.speechSynthesis.getVoices() || []);
      } catch {
        setAvailableVoices([]);
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", syncVoices);
    };
  }, []);

  // 60-second recording timer
  useEffect(() => {
    if (!listening) {
      setRecordingSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setRecordingSeconds((prev) => {
        const next = prev + 1;
        if (next >= MAX_RECORDING_SECONDS) {
          stopListening(true);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [listening]);

  useEffect(() => {
    if (recognitionRef.current && listening) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort error
      }
      setListening(false);
    }
  }, [role, customerLanguage, partnerLanguage]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (gpsWatchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }
      if (locationSyncTimerRef.current) clearTimeout(locationSyncTimerRef.current);
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function applyServerSession(serverSession, options = { isInitial: false }) {
    if (!serverSession) return;
    lastVersionRef.current = serverSession.version || 0;

    if (typeof serverSession.customerLanguage === "string") {
      setCustomerLanguage(serverSession.customerLanguage);
    }
    if (typeof serverSession.partnerLanguage === "string") {
      setPartnerLanguage(serverSession.partnerLanguage);
    }
    if ("handoffPin" in serverSession) {
      setHandoffPin(serverSession.handoffPin || null);
    }
    if (typeof serverSession.pinVerified === "boolean") {
      setPinVerified(serverSession.pinVerified);
    }

    if (Array.isArray(serverSession.messages)) {
      const serverIds = new Set(serverSession.messages.map((m) => m.id));
      pendingMessagesRef.current = pendingMessagesRef.current.filter((m) => !serverIds.has(m.id));
      const merged = deduplicateMessages([...serverSession.messages, ...pendingMessagesRef.current]);
      setMessages(merged);

      if (options.isInitial) {
        for (const m of merged) {
          knownMessageIdsRef.current.add(m.id);
        }
      } else {
        const settings = voiceSettingsRef.current;
        const unseenIncoming = merged.filter(
          (m) =>
            m &&
            m.id &&
            m.speaker !== settings.role &&
            !knownMessageIdsRef.current.has(m.id) &&
            !ownSentMessageIdsRef.current.has(m.id)
        );
        for (const m of merged) {
          if (m?.id) knownMessageIdsRef.current.add(m.id);
        }

        if (settings.autoSpeak && unseenIncoming.length > 0) {
          const latestIncoming = unseenIncoming[unseenIncoming.length - 1];
          const resolved = resolveMessageContent(latestIncoming, settings);
          if (resolved.playableText) {
            speak(resolved.playableText, resolved.targetCode, latestIncoming.id, { isAutoPlay: true });
          }
        }
      }
    }

    if (serverSession.location && !suppressRemoteLocationRef.current) {
      const loc = serverSession.location;
      locationRef.current = { ...locationRef.current, ...loc };
      if (typeof loc.building === "string") setBuilding(loc.building);
      if (typeof loc.block === "string") setBlock(loc.block);
      if (typeof loc.apartment === "string") setApartment(loc.apartment);
      if (typeof loc.floor === "string") setFloor(loc.floor);
      if (typeof loc.landmark === "string") setLandmark(loc.landmark);
      if (typeof loc.orderNotes === "string") setOrderNotes(loc.orderNotes);
      if (typeof loc.preference === "string") setPreference(loc.preference);
      if (typeof loc.orderType === "string") setOrderType(loc.orderType);
    }

    if (serverSession.gps) {
      if ("customer" in serverSession.gps) setCustomerGps(serverSession.gps.customer);
      if ("partner" in serverSession.gps) setPartnerGps(serverSession.gps.partner);
    }

    if (serverSession.coordination) {
      const coord = serverSession.coordination;
      if (typeof coord.time === "string") setTime(coord.time);
      if (typeof coord.partnerReply === "string") setPartnerReply(coord.partnerReply);
      if (typeof coord.suggestedTime === "string") setSuggestedTime(coord.suggestedTime);
      if (typeof coord.trackerStage === "string") setTrackerStage(coord.trackerStage);
      if (typeof coord.orderType === "string") setOrderType(coord.orderType);
      if (typeof coord.delivered === "boolean") setDelivered(coord.delivered);
    }

    if (serverSession.confirmations) {
      if (typeof serverSession.confirmations.customerConfirmed === "boolean") {
        setCustomerConfirmed(serverSession.confirmations.customerConfirmed);
      }
      if (typeof serverSession.confirmations.partnerConfirmed === "boolean") {
        setPartnerConfirmed(serverSession.confirmations.partnerConfirmed);
      }
    }
  }

  async function createNewSession(creatorRole = role) {
    setConnectionStatus("syncing");
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: creatorRole,
        customerLanguage,
        partnerLanguage
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setConnectionStatus("disconnected");
      throw new Error(data?.message || "Failed to create session");
    }

    const nextAuth = {
      code: data.code,
      accessKey: data.accessKey,
      token: data.token,
      role: data.role
    };
    saveStoredAuth(nextAuth);
    setSessionAuth(nextAuth);
    setSessionCodeInput(data.code);
    setAccessKeyInput(data.accessKey);
    setRole(data.role);
    knownMessageIdsRef.current = new Set();
    ownSentMessageIdsRef.current = new Set();
    applyServerSession(data.session, { isInitial: true });
    setConnectionStatus("connected");
    setNoticeState({ key: "createdSessionNotice", vars: { code: data.code } });
    return nextAuth;
  }

  async function joinExistingSession(codeRaw, keyRaw, joinRole = role) {
    const cleanCode = String(codeRaw || "").trim().toUpperCase();
    const cleanKey = String(keyRaw || "").trim().toUpperCase();
    if (!cleanCode || !cleanKey) return null;

    setConnectionStatus("syncing");
    const res = await fetch(`/api/session/${encodeURIComponent(cleanCode)}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessKey: cleanKey, role: joinRole })
    });
    const data = await res.json();
    if (!res.ok) {
      setConnectionStatus("disconnected");
      setNoticeState({ key: "genericErrorNotice", vars: { message: data?.message || "Join failed." } });
      return null;
    }

    const nextAuth = {
      code: data.code,
      accessKey: cleanKey,
      token: data.token,
      role: data.role
    };
    saveStoredAuth(nextAuth);
    setSessionAuth(nextAuth);
    setSessionCodeInput(data.code);
    setAccessKeyInput(cleanKey);
    setRole(data.role);
    knownMessageIdsRef.current = new Set();
    ownSentMessageIdsRef.current = new Set();
    applyServerSession(data.session, { isInitial: true });
    setConnectionStatus("connected");
    setNoticeState({ key: "joinedSessionNotice", vars: { code: data.code } });
    return nextAuth;
  }

  async function ensureActiveSession(targetRole = role) {
    if (sessionAuthRef.current?.code && sessionAuthRef.current?.token) {
      return sessionAuthRef.current;
    }
    return createNewSession(targetRole);
  }

  async function switchActiveRole(nextRole) {
    setRole(nextRole);
    const current = sessionAuthRef.current;
    if (!current?.code) return;
    if (current.role === nextRole) return;
    if (current.accessKey) {
      await joinExistingSession(current.code, current.accessKey, nextRole);
    }
  }

  async function postSessionPatch(patch, showSyncing = true) {
    let auth = sessionAuthRef.current;
    if (!auth?.code || !auth?.token) {
      try {
        auth = await ensureActiveSession(voiceSettingsRef.current.role);
      } catch {
        setConnectionStatus("disconnected");
        return false;
      }
    }

    if (showSyncing) setConnectionStatus("syncing");
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`/api/session/${encodeURIComponent(auth.code)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`
        },
        body: JSON.stringify(patch),
        signal: controller.signal
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        if (data?.message) {
          setNoticeState({ key: "genericErrorNotice", vars: { message: data.message } });
        }
        return false;
      }
      if (!res.ok) {
        if (data?.message) {
          setNoticeState({ key: "genericErrorNotice", vars: { message: data.message } });
        }
        throw new Error(data?.message || "Session POST failed");
      }
      setConnectionStatus("connected");
      if (data.session) {
        applyServerSession(data.session);
      }
      return true;
    } catch {
      pendingPatchQueueRef.current.push(patch);
      setConnectionStatus("disconnected");
      return false;
    }
  }

  async function flushPendingPatches(auth) {
    if (pendingPatchQueueRef.current.length === 0) return true;
    const queued = [...pendingPatchQueueRef.current];
    pendingPatchQueueRef.current = [];
    for (const patch of queued) {
      const ok = await postSessionPatch(patch, true);
      if (!ok) return false;
    }
    return true;
  }

  // Real-time WebSocket connection with automatic reconnect and initial HTTP hydration
  useEffect(() => {
    if (!sessionAuth?.code || !sessionAuth?.token) {
      setConnectionStatus("disconnected");
      return undefined;
    }

    let cancelled = false;
    let reconnectTimer = null;
    let heartbeatTimer = null;
    let hasInitialLoaded = false;

    async function hydrateViaHttp() {
      try {
        const res = await fetch(`/api/session/${encodeURIComponent(sessionAuth.code)}`, {
          headers: { Authorization: `Bearer ${sessionAuth.token}` }
        });
        if (res.status === 401 || res.status === 403) {
          if (!cancelled) {
            saveStoredAuth(null);
            setSessionAuth(null);
            setConnectionStatus("disconnected");
          }
          return false;
        }
        if (!res.ok) return false;
        const data = await res.json();
        if (!cancelled && data.session) {
          applyServerSession(data.session, { isInitial: !hasInitialLoaded });
          hasInitialLoaded = true;
        }
        return true;
      } catch {
        return false;
      }
    }

    function connectWs() {
      if (cancelled) return;
      setConnectionStatus("syncing");
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(sessionAuth.token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        if (cancelled) {
          ws.close();
          return;
        }
        setConnectionStatus("connected");
        if (pendingPatchQueueRef.current.length > 0) {
          await flushPendingPatches(sessionAuth);
        }
        heartbeatTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg?.type === "session_snapshot" && msg.session) {
            applyServerSession(msg.session, { isInitial: !hasInitialLoaded });
            hasInitialLoaded = true;
            setConnectionStatus("connected");
          }
        } catch {
          // ignore malformed WS messages
        }
      };

      ws.onerror = () => {
        if (!cancelled) setConnectionStatus("disconnected");
      };

      ws.onclose = () => {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        if (!cancelled) {
          setConnectionStatus("disconnected");
          reconnectTimer = setTimeout(() => {
            hydrateViaHttp().then(() => connectWs());
          }, 1500);
        }
      };
    }

    hydrateViaHttp().then((ok) => {
      if (!cancelled && ok !== false) {
        connectWs();
      }
    });

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [sessionAuth?.code, sessionAuth?.token]);

  const customerLang = useMemo(() => getLangInfo(customerLanguage), [customerLanguage]);
  const partnerLang = useMemo(() => getLangInfo(partnerLanguage), [partnerLanguage]);
  const currentUiLang = useMemo(
    () => UI_LANGUAGES.find((l) => l.code === uiLanguage) || UI_LANGUAGES[0],
    [uiLanguage]
  );

  const locationSummary = useMemo(() => {
    const parts = [building, block, apartment, floor, landmark].map((s) => s.trim()).filter(Boolean);
    return parts.join(", ");
  }, [building, block, apartment, floor, landmark]);

  const hasValidLocation = Boolean(building.trim() && (apartment.trim() || landmark.trim()));
  const timeAgreementMismatch =
    (partnerReply === "suggest" && suggestedTime !== time) || partnerReply === "unable";
  const bothConfirmed = customerConfirmed && partnerConfirmed && hasValidLocation && !timeAgreementMismatch;
  const activeRoleHasGps = Boolean(role === "customer" ? customerGps : partnerGps);
  const activeSessionCode = sessionAuth?.code || "—";

  let workflowBadgeText = t("waitingForCustomer");
  let workflowBadgeClass = "";
  if (delivered && bothConfirmed && pinVerified) {
    workflowBadgeText = t("deliveredStatus");
    workflowBadgeClass = "is-delivered";
  } else if (bothConfirmed) {
    workflowBadgeText = t("deliveryConfirmedStatus");
    workflowBadgeClass = "is-confirmed";
  } else if (customerConfirmed && !partnerConfirmed) {
    workflowBadgeText = t("waitingForPartner");
  } else {
    workflowBadgeText = t("waitingForCustomer");
  }

  async function handleEnterMode(targetMode) {
    if (!sessionAuth?.code) {
      try {
        await createNewSession(role);
      } catch (err) {
        setNoticeState({ key: "genericErrorNotice", vars: { message: err.message } });
      }
    }
    setActiveMode(targetMode);
  }

  async function handleCreateSessionClick() {
    try {
      await createNewSession(role);
    } catch (err) {
      setNoticeState({ key: "genericErrorNotice", vars: { message: err.message } });
    }
  }

  async function handleJoinSession(event) {
    event.preventDefault();
    if (!sessionCodeInput.trim() || !accessKeyInput.trim()) {
      setNoticeState({
        key: "genericErrorNotice",
        vars: { message: "Enter both Session Code and Access Key to join." }
      });
      return;
    }
    await joinExistingSession(sessionCodeInput, accessKeyInput, role);
  }

  function scheduleLocationSync(nextLocation) {
    suppressRemoteLocationRef.current = true;
    if (locationSyncTimerRef.current) clearTimeout(locationSyncTimerRef.current);
    locationSyncTimerRef.current = setTimeout(() => {
      suppressRemoteLocationRef.current = false;
      postSessionPatch({
        location: nextLocation,
        coordination: { delivered: false },
        confirmations: { [role === "customer" ? "customerConfirmed" : "partnerConfirmed"]: false }
      });
    }, 280);
  }

  function updateLocationField(field, value) {
    const nextLocation = {
      ...locationRef.current,
      [field]: value
    };
    locationRef.current = nextLocation;
    if (field === "building") setBuilding(value);
    if (field === "block") setBlock(value);
    if (field === "apartment") setApartment(value);
    if (field === "floor") setFloor(value);
    if (field === "landmark") setLandmark(value);
    if (field === "orderNotes") setOrderNotes(value);
    if (field === "preference") setPreference(value);

    resetLocalConfirmation();

    if (field === "preference" || field === "landmark") {
      suppressRemoteLocationRef.current = false;
      postSessionPatch({
        location: nextLocation,
        coordination: { delivered: false }
      });
    } else {
      scheduleLocationSync(nextLocation);
    }
  }

  function resetLocalConfirmation() {
    setCustomerConfirmed(false);
    setPartnerConfirmed(false);
    setDelivered(false);
  }

  function createMessageObject({
    speaker,
    originalText,
    sourceLang,
    translatedText = null,
    targetLang,
    translationStatus = "unavailable",
    translationProvider = null,
    shareType = null,
    sharePayload = null
  }) {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      speaker,
      originalText,
      sourceLang,
      translatedText,
      targetLang,
      translationStatus,
      translationProvider,
      shareType,
      sharePayload,
      timestamp: nowLabel
    };
  }

  function addAndSyncMessage(msgData, extraPatch = {}) {
    const nextMsg = createMessageObject(msgData);
    ownSentMessageIdsRef.current.add(nextMsg.id);
    knownMessageIdsRef.current.add(nextMsg.id);
    pendingMessagesRef.current.push(nextMsg);
    setMessages((prev) => deduplicateMessages([...prev, nextMsg]));
    postSessionPatch({
      ...extraPatch,
      appendMessages: [nextMsg]
    });
    return nextMsg.id;
  }

  async function requestBackendTranslation(text, sourceLang, targetLang) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, sourceLang, targetLang }),
        signal: controller.signal
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          statusCode: res.status,
          error: data.error || "TRANSLATION_ERROR",
          message: data.message || "Translation service unavailable."
        };
      }
      return {
        ok: true,
        translatedText: data.translatedText,
        provider: data.provider || "server",
        sameLanguage: Boolean(data.sameLanguage)
      };
    } catch {
      return {
        ok: false,
        statusCode: 0,
        error: "NETWORK_ERROR",
        message: "Could not reach translation backend."
      };
    }
  }

  async function translateDraftPreview(rawOverride = null) {
    const text = String(rawOverride !== null ? rawOverride : draftSpeech).trim();
    if (!text) {
      setDraftTranslation("");
      setDraftTranslationStatus("idle");
      setDraftTranslationError("");
      setDraftProvider("");
      return;
    }

    const sourceLang = role === "customer" ? customerLanguage : partnerLanguage;
    const targetLang = role === "customer" ? partnerLanguage : customerLanguage;

    setDraftTranslationStatus("loading");
    setDraftTranslationError("");
    const result = await requestBackendTranslation(text, sourceLang, targetLang);

    if (result.ok) {
      setDraftTranslation(result.translatedText);
      setDraftTranslationStatus("ok");
      setDraftProvider(result.provider);
    } else if (result.error === "TRANSLATION_NOT_CONFIGURED") {
      setDraftTranslation("");
      setDraftTranslationStatus("unavailable");
      setDraftTranslationError(t("translationServiceNotConfigured"));
      setNoticeState({ key: "translationServiceNotConfigured", vars: {} });
    } else {
      setDraftTranslation("");
      setDraftTranslationStatus("error");
      setDraftTranslationError(result.message);
      setNoticeState({ key: "translationFailedNotice", vars: { reason: result.message } });
    }
  }

  async function processAndTranslateInput(speakerRole, rawText, extraPatch = {}) {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) return;

    const sourceLang = speakerRole === "customer" ? customerLanguage : partnerLanguage;
    const targetLang = speakerRole === "customer" ? partnerLanguage : customerLanguage;

    if (!isSupportedSpokenLanguage(sourceLang) || !isSupportedSpokenLanguage(targetLang)) {
      setNoticeState({ key: "micUnsupportedLang", vars: { lang: sourceLang } });
      return;
    }

    const result = await requestBackendTranslation(trimmed, sourceLang, targetLang);
    const fromInfo = getLangInfo(sourceLang);
    const toInfo = getLangInfo(targetLang);

    let translationStatus = "unavailable";
    let translatedText = null;
    let translationProvider = null;

    if (result.ok) {
      translationStatus = result.sameLanguage ? "same-language" : "translated";
      translatedText = result.translatedText;
      translationProvider = result.provider;
      setNoticeState({
        key: "sentNotice",
        vars: { provider: result.provider, from: fromInfo.native, to: toInfo.native }
      });
    } else if (result.error === "TRANSLATION_NOT_CONFIGURED") {
      translationStatus = "unavailable";
      setNoticeState({ key: "translationServiceNotConfigured", vars: {} });
    } else {
      translationStatus = "error";
      setNoticeState({ key: "translationFailedNotice", vars: { reason: result.message } });
    }

    resetLocalConfirmation();
    addAndSyncMessage(
      {
        speaker: speakerRole,
        originalText: trimmed,
        sourceLang,
        translatedText,
        targetLang,
        translationStatus,
        translationProvider
      },
      extraPatch
    );
  }

  async function handleQuickReply(item) {
    const activeLangCode = role === "customer" ? customerLanguage : partnerLanguage;
    const phraseText = getPhrase(item.key, activeLangCode);
    if (!phraseText) return;

    const coordPatch = { delivered: false };
    const locPatch = {};
    if (item.stage) {
      setTrackerStage(item.stage);
      coordPatch.trackerStage = item.stage;
    }
    if (item.pref) {
      setPreference(item.pref);
      locPatch.preference = item.pref;
    }
    if (item.time) {
      setTime(item.time);
      coordPatch.time = item.time;
    }
    if (item.reply) {
      setPartnerReply(item.reply);
      coordPatch.partnerReply = item.reply;
    }
    if (item.suggestedTime) {
      setSuggestedTime(item.suggestedTime);
      coordPatch.suggestedTime = item.suggestedTime;
    }

    await processAndTranslateInput(role, phraseText, {
      coordination: coordPatch,
      ...(Object.keys(locPatch).length ? { location: locPatch } : {})
    });
  }

  async function handleSendCustom(event) {
    event.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) return;
    setComposerText("");
    await processAndTranslateInput(role, trimmed);
  }

  async function handleConfirmDraftSend() {
    const trimmed = draftSpeech.trim();
    if (!trimmed) return;
    setDraftSpeech("");
    setDraftTranslation("");
    setDraftTranslationStatus("idle");
    setDraftTranslationError("");
    setDraftProvider("");
    await processAndTranslateInput(role, trimmed);
  }

  function stopAudio() {
    if (audioElementRef.current) {
      try {
        audioElementRef.current.pause();
        audioElementRef.current.currentTime = 0;
        if (audioElementRef.current.src?.startsWith("blob:")) {
          URL.revokeObjectURL(audioElementRef.current.src);
        }
        audioElementRef.current = null;
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setAudioState({
      status: "idle",
      msgId: null,
      languageCode: "",
      languageLabel: "",
      voiceName: ""
    });
  }

  function pauseAudio() {
    if (audioElementRef.current && !audioElementRef.current.paused) {
      audioElementRef.current.pause();
      setAudioState((prev) => (prev.status === "playing" ? { ...prev, status: "paused" } : prev));
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.pause();
        setAudioState((prev) => (prev.status === "playing" ? { ...prev, status: "paused" } : prev));
      } catch {
        // ignore
      }
    }
  }

  function resumeAudio() {
    if (audioElementRef.current && audioElementRef.current.paused) {
      audioElementRef.current.play().catch(() => {});
      setAudioState((prev) => (prev.status === "paused" ? { ...prev, status: "playing" } : prev));
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.resume();
        setAudioState((prev) => (prev.status === "paused" ? { ...prev, status: "playing" } : prev));
      } catch {
        // ignore
      }
    }
  }

  function toggleMute() {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) stopAudio();
      return next;
    });
  }

  async function tryBackendTtsPlayback(text, languageCode, msgId, languageLabel, isAutoPlay) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, languageCode })
      });
      if (!res.ok) {
        setNoticeState({ key: "ttsVoiceUnavailable", vars: { lang: languageLabel } });
        return false;
      }
      const data = await res.json();
      if (!data?.audioContent) {
        setNoticeState({ key: "ttsVoiceUnavailable", vars: { lang: languageLabel } });
        return false;
      }

      stopAudio();
      const bytes = Uint8Array.from(atob(data.audioContent), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.mimeType || "audio/mpeg" });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioElementRef.current = audio;

      audio.onplay = () => {
        setAudioState({
          status: "playing",
          msgId,
          languageCode,
          languageLabel,
          voiceName: data.voiceName || data.provider || "Server TTS"
        });
      };
      audio.onpause = () => {
        if (!audio.ended) {
          setAudioState((prev) => (prev.msgId === msgId ? { ...prev, status: "paused" } : prev));
        }
      };
      audio.onended = () => {
        URL.revokeObjectURL(url);
        audioElementRef.current = null;
        setAudioState((prev) =>
          prev.msgId === msgId
            ? { status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" }
            : prev
        );
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        audioElementRef.current = null;
        setAudioState({ status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" });
        setNoticeState({ key: "unsupportedSpeech", vars: {} });
      };

      await audio.play();
      return true;
    } catch (err) {
      if (err?.name === "NotAllowedError" && isAutoPlay) {
        setNoticeState({ key: "autoPlayBlockedNotice", vars: {} });
      } else {
        setNoticeState({ key: "ttsVoiceUnavailable", vars: { lang: languageLabel } });
      }
      return false;
    }
  }

  async function speak(text, languageCode, msgId, options = { isAutoPlay: false }) {
    if (!text) return;
    if (voiceSettingsRef.current.isMuted || isMuted) {
      if (!options.isAutoPlay) {
        setNoticeState({ key: "audioMutedNotice", vars: {} });
      }
      return;
    }
    if (!isSupportedSpokenLanguage(languageCode)) {
      setAudioState({ status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" });
      setNoticeState({ key: "micUnsupportedLang", vars: { lang: languageCode } });
      return;
    }

    const langInfo = getLangInfo(languageCode);
    const languageLabel = getLanguageDisplayLabel(languageCode, langInfo.native);

    const hasBrowserSynth =
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined";

    const liveVoices = hasBrowserSynth ? window.speechSynthesis.getVoices() : [];
    const voices = liveVoices.length > 0 ? liveVoices : availableVoices;
    const { voice } = selectVoiceForLanguage(voices, languageCode);

    // If browser lacks a matching language voice, try backend TTS if configured, otherwise report honestly
    if (!hasBrowserSynth || (voices.length > 0 && !voice)) {
      if (healthInfoRef.current?.integrations?.tts?.configured) {
        await tryBackendTtsPlayback(text, languageCode, msgId, languageLabel, options.isAutoPlay);
        return;
      }
      if (hasBrowserSynth) window.speechSynthesis.cancel();
      setAudioState({ status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" });
      setNoticeState({ key: "ttsVoiceUnavailable", vars: { lang: languageLabel } });
      return;
    }

    try {
      stopAudio();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = languageCode;
      if (voice) {
        utterance.voice = voice;
      }

      let hasStarted = false;
      const resetGuard = setTimeout(() => {
        if (!hasStarted && !window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          setAudioState((prev) =>
            prev.msgId === msgId
              ? { status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" }
              : prev
          );
          setNoticeState({
            key: !voice ? "ttsVoiceUnavailable" : "unsupportedSpeech",
            vars: !voice ? { lang: languageLabel } : {}
          });
        }
      }, 1200);

      utterance.onstart = () => {
        hasStarted = true;
        clearTimeout(resetGuard);
        setAudioState({
          status: "playing",
          msgId,
          languageCode,
          languageLabel,
          voiceName: voice ? voice.name : ""
        });
      };

      utterance.onend = () => {
        clearTimeout(resetGuard);
        setAudioState((prev) =>
          prev.msgId === msgId
            ? { status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" }
            : prev
        );
      };
      utterance.onpause = () => {
        setAudioState((prev) => (prev.msgId === msgId ? { ...prev, status: "paused" } : prev));
      };
      utterance.onresume = () => {
        setAudioState((prev) => (prev.msgId === msgId ? { ...prev, status: "playing" } : prev));
      };
      utterance.onerror = (event) => {
        clearTimeout(resetGuard);
        setAudioState({ status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" });
        if (event?.error === "not-allowed" && options.isAutoPlay) {
          setNoticeState({ key: "autoPlayBlockedNotice", vars: {} });
        } else if (event?.error !== "canceled" && event?.error !== "interrupted") {
          setNoticeState({ key: "unsupportedSpeech", vars: {} });
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      setAudioState({ status: "idle", msgId: null, languageCode: "", languageLabel: "", voiceName: "" });
      setNoticeState({ key: "unsupportedSpeech", vars: {} });
    }
  }

  function stopListening(hitLimit = false) {
    if (recognitionRef.current && listening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
    if (hitLimit) {
      setNoticeState({ key: "maxRecordingReached", vars: {} });
    }
    if (sttModeRef.current === "simple") {
      const captured = sttFinalTranscriptRef.current.trim();
      if (captured) {
        translateDraftPreview(captured);
      }
    }
  }

  function startListening(targetMode = "advanced") {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNoticeState({ key: "unsupportedMic", vars: {} });
      return;
    }

    const activeLangCode = role === "customer" ? customerLanguage : partnerLanguage;
    const activeLangInfo = getLangInfo(activeLangCode);

    if (listening && recognitionRef.current) {
      stopListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      sttModeRef.current = targetMode;
      sttFinalTranscriptRef.current = targetMode === "simple" ? draftSpeech.trim() : composerText.trim();

      recognition.lang = activeLangCode;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      setListening(true);
      setNoticeState({ key: "listeningNotice", vars: {} });

      recognition.onresult = (event) => {
        let interimPart = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript?.trim() || "";
          const confidence = typeof result?.[0]?.confidence === "number" ? result[0].confidence : 1;

          if (result.isFinal) {
            if (text && confidence > 0 && confidence < 0.55) {
              setNoticeState({
                key: "lowConfidenceSpeech",
                vars: { pct: Math.round(confidence * 100), text }
              });
            }
            if (text) {
              sttFinalTranscriptRef.current = [sttFinalTranscriptRef.current, text]
                .filter(Boolean)
                .join(" ");
            }
          } else if (text) {
            interimPart = [interimPart, text].filter(Boolean).join(" ");
          }
        }

        const combined = [sttFinalTranscriptRef.current, interimPart].filter(Boolean).join(" ").trim();
        if (sttModeRef.current === "simple") {
          setDraftSpeech(combined);
        } else {
          setComposerText(combined);
        }
        if (combined) {
          setNoticeState({ key: "heard", vars: { text: combined } });
        }
      };

      recognition.onerror = (event) => {
        const err = event?.error;
        if (err === "not-allowed" || err === "service-not-allowed") {
          setNoticeState({ key: "micDenied", vars: {} });
        } else if (err === "audio-capture") {
          setNoticeState({ key: "micNoDevice", vars: {} });
        } else if (err === "language-not-supported") {
          setNoticeState({ key: "micUnsupportedLang", vars: { lang: activeLangInfo.native } });
        } else if (err === "network") {
          setNoticeState({ key: "networkFallbackNotice", vars: {} });
        } else if (err === "no-speech") {
          setNoticeState({ key: "micNoSpeech", vars: {} });
        } else if (err !== "aborted") {
          setNoticeState({ key: "micError", vars: {} });
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
        if (sttModeRef.current === "simple") {
          const captured = sttFinalTranscriptRef.current.trim();
          if (captured) translateDraftPreview(captured);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
      setNoticeState({ key: "micError", vars: {} });
    }
  }

  function applyGpsPosition(targetRole, pos, emitChatMessage = true) {
    const coords = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy || 0),
      updatedAt: new Date().toISOString()
    };
    setGpsLoading(null);
    setGpsError("");

    if (targetRole === "customer") {
      setCustomerGps(coords);
    } else {
      setPartnerGps(coords);
    }

    const coordSummary = `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} (±${coords.accuracy} m)`;
    const roleName = targetRole === "customer" ? t("customerTag") : t("partnerTag");
    const gpsPatch = { gps: targetRole === "customer" ? { customer: coords } : { partner: coords } };

    if (emitChatMessage) {
      const sourceLang = targetRole === "customer" ? customerLanguage : partnerLanguage;
      const targetLang = targetRole === "customer" ? partnerLanguage : customerLanguage;
      resetLocalConfirmation();
      addAndSyncMessage(
        {
          speaker: targetRole,
          originalText: formatLocationShareMessage(`GPS ${coordSummary}`),
          sourceLang,
          translatedText: formatLocationShareMessage(`GPS ${coordSummary}`),
          targetLang,
          translationStatus: "translated",
          translationProvider: "structured-gps",
          shareType: "location",
          sharePayload: { summary: `GPS ${coordSummary}` }
        },
        gpsPatch
      );
    } else {
      postSessionPatch(gpsPatch, false);
    }

    setNoticeState({
      key: "gpsSuccessNotice",
      vars: {
        role: roleName,
        lat: coords.lat.toFixed(5),
        lng: coords.lng.toFixed(5),
        acc: coords.accuracy
      }
    });
  }

  function handleGpsError(err) {
    setGpsLoading(null);
    setLiveWatchActive(false);
    if (gpsWatchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    let key = "gpsUnavailable";
    if (err?.code === 1) key = "gpsPermissionDenied";
    else if (err?.code === 3) key = "gpsTimeout";
    setGpsError(t(key));
    setNoticeState({ key, vars: {} });
  }

  function handleUseCurrentLocation(targetRole = role) {
    setGpsError("");
    if (!("geolocation" in navigator)) {
      const msg = t("gpsNotSupported");
      setGpsError(msg);
      setNoticeState({ key: "gpsNotSupported", vars: {} });
      return;
    }

    setGpsLoading(targetRole);
    navigator.geolocation.getCurrentPosition(
      (pos) => applyGpsPosition(targetRole, pos, true),
      handleGpsError,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function handleToggleLiveWatch() {
    setGpsError("");
    if (!("geolocation" in navigator)) {
      setGpsError(t("gpsNotSupported"));
      setNoticeState({ key: "gpsNotSupported", vars: {} });
      return;
    }

    if (liveWatchActive && gpsWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
      setLiveWatchActive(false);
      return;
    }

    setLiveWatchActive(true);
    gpsWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastLiveGpsSentRef.current < 3000) return;
        lastLiveGpsSentRef.current = now;
        applyGpsPosition(role, pos, false);
      },
      handleGpsError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  }

  function handleStopSharingLocation(targetRole = role) {
    if (gpsWatchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
      setLiveWatchActive(false);
    }
    if (targetRole === "customer") {
      setCustomerGps(null);
    } else {
      setPartnerGps(null);
    }
    setGpsError("");
    postSessionPatch({
      gps: targetRole === "customer" ? { customer: null } : { partner: null }
    });
    setNoticeState({ key: "locationStoppedNotice", vars: {} });
  }

  async function handleShareManualAddress() {
    if (!hasValidLocation) {
      setNoticeState({ key: "confirmBlockedMissingLocation", vars: {} });
      return;
    }
    const baseText = [building, block, apartment, floor, landmark]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ");

    const locPayload = {
      building,
      block,
      apartment,
      floor,
      landmark,
      orderNotes,
      preference,
      orderType
    };

    const sourceLang = role === "customer" ? customerLanguage : partnerLanguage;
    const targetLang = role === "customer" ? partnerLanguage : customerLanguage;
    const summaryMsg = formatLocationShareMessage(baseText);
    const transRes = await requestBackendTranslation(summaryMsg, sourceLang, targetLang);

    resetLocalConfirmation();
    addAndSyncMessage(
      {
        speaker: role,
        originalText: summaryMsg,
        sourceLang,
        translatedText: transRes.ok ? transRes.translatedText : null,
        targetLang,
        translationStatus: transRes.ok ? "translated" : "unavailable",
        translationProvider: transRes.ok ? transRes.provider : null,
        shareType: "location",
        sharePayload: { summary: baseText }
      },
      { location: locPayload }
    );
    setNoticeState({ key: "locationSharedNotice", vars: { summary: baseText } });
  }

  async function handlePartnerMarkArrived() {
    setTrackerStage("near_gate");
    setPartnerReply("accepted-gate");
    const msg = getPhrase("partnerAtGate", partnerLanguage);
    await processAndTranslateInput("partner", msg, {
      coordination: { trackerStage: "near_gate", partnerReply: "accepted-gate", delivered: false }
    });
  }

  async function handlePartnerAcceptTime() {
    const matchedReply =
      time === "after-7"
        ? "accepted-7"
        : time === "after-730"
          ? "accepted-730"
          : "accepted-now";
    const nextStage = time === "now" ? "on_way" : "picked_up";
    setPartnerReply(matchedReply);
    setTrackerStage(nextStage);
    const chosenLabel = timeOptions.find((o) => o.value === time)?.label || t("timeNow");
    const msg = formatTimeMessage(t("partnerTag"), chosenLabel);
    await processAndTranslateInput("partner", msg, {
      coordination: { partnerReply: matchedReply, trackerStage: nextStage, delivered: false }
    });
    setNoticeState({ key: "timeUpdatedNotice", vars: {} });
  }

  async function handlePartnerSuggestTime(nextSlot) {
    setSuggestedTime(nextSlot);
    setPartnerReply("suggest");
    setTrackerStage("on_way");
    const slotLabel = timeOptions.find((o) => o.value === nextSlot)?.label || t("time730");
    const msg = formatTimeMessage(t("partnerTag"), `${t("suggest")} (${slotLabel})`);
    await processAndTranslateInput("partner", msg, {
      coordination: {
        suggestedTime: nextSlot,
        partnerReply: "suggest",
        trackerStage: "on_way",
        delivered: false
      }
    });
    setNoticeState({ key: "timeUpdatedNotice", vars: {} });
  }

  async function handleCustomerAcceptSuggestedTime() {
    const nextReply =
      suggestedTime === "after-7"
        ? "accepted-7"
        : suggestedTime === "after-730"
          ? "accepted-730"
          : "accepted-now";
    setTime(suggestedTime);
    setPartnerReply(nextReply);
    const slotLabel = timeOptions.find((o) => o.value === suggestedTime)?.label || t("time730");
    const msg = formatTimeMessage(t("customerTag"), slotLabel);
    await processAndTranslateInput("customer", msg, {
      coordination: { time: suggestedTime, partnerReply: nextReply, delivered: false }
    });
    setNoticeState({ key: "timeUpdatedNotice", vars: {} });
  }

  async function handleCustomerRejectSuggestedTime() {
    setPartnerReply("unable");
    const slotLabel = timeOptions.find((o) => o.value === suggestedTime)?.label || t("time730");
    const msg = formatTimeMessage(t("customerTag"), `${t("rejectSuggestedTime")} (${slotLabel})`);
    await processAndTranslateInput("customer", msg, {
      coordination: { partnerReply: "unable", delivered: false }
    });
    setNoticeState({ key: "timeRejectedNotice", vars: {} });
  }

  async function handleConfirmToggle(side) {
    if (!hasValidLocation) {
      setNoticeState({ key: "confirmBlockedMissingLocation", vars: {} });
      return;
    }
    if (timeAgreementMismatch) {
      setNoticeState({ key: "confirmBlockedTimeMismatch", vars: {} });
      return;
    }
    if (side !== role) {
      await switchActiveRole(side);
    }
    if (side === "customer") {
      const next = !customerConfirmed;
      setCustomerConfirmed(next);
      if (!next) setDelivered(false);
      await postSessionPatch({
        confirmations: { customerConfirmed: next },
        ...(!next ? { coordination: { delivered: false } } : {})
      });
    } else {
      const next = !partnerConfirmed;
      setPartnerConfirmed(next);
      if (!next) setDelivered(false);
      await postSessionPatch({
        confirmations: { partnerConfirmed: next },
        ...(!next ? { coordination: { delivered: false } } : {})
      });
    }
  }

  async function handleMarkDelivered() {
    if (!bothConfirmed) return;
    if (!pinVerified) {
      setNoticeState({ key: "confirmBlockedPinRequired", vars: {} });
      return;
    }
    if (role !== "partner") {
      await switchActiveRole("partner");
    }
    const ok = await postSessionPatch({
      coordination: { delivered: true, trackerStage: "handed_over" }
    });
    if (ok) {
      setDelivered(true);
      setTrackerStage("handed_over");
    }
  }

  function toggleVoiceBridge() {
    setCallActive((prev) => {
      const next = !prev;
      setNoticeState({
        key: next ? "callStartedNotice" : "callEndedNotice",
        vars: { customer: customerLang.native, partner: partnerLang.native }
      });
      return next;
    });
  }

  function swapLanguages() {
    const nextCust = partnerLanguage;
    const nextPart = customerLanguage;
    setCustomerLanguage(nextCust);
    setPartnerLanguage(nextPart);
    if (sessionAuthRef.current?.code) {
      postSessionPatch({ customerLanguage: nextCust, partnerLanguage: nextPart });
    }
  }

  function handleLanguageSelect(kind, newCode) {
    if (kind === "customer") {
      setCustomerLanguage(newCode);
      if (sessionAuthRef.current?.code) {
        postSessionPatch({ customerLanguage: newCode });
      }
      if (newCode === partnerLanguage) {
        setNoticeState({ key: "sameLanguageHint", vars: { lang: getLangInfo(newCode).native } });
      }
    } else {
      setPartnerLanguage(newCode);
      if (sessionAuthRef.current?.code) {
        postSessionPatch({ partnerLanguage: newCode });
      }
      if (newCode === customerLanguage) {
        setNoticeState({ key: "sameLanguageHint", vars: { lang: getLangInfo(newCode).native } });
      }
    }
  }

  async function handleVerifyPin(event) {
    event.preventDefault();
    const auth = sessionAuthRef.current;
    if (!auth?.code || !auth?.token) {
      setPinErrorText("Join or create a session first.");
      return;
    }
    setPinErrorText("");
    try {
      const res = await fetch(`/api/session/${encodeURIComponent(auth.code)}/verify-pin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`
        },
        body: JSON.stringify({ pin: pinInput.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setPinVerified(false);
        setPinErrorText(data?.message || t("pinInvalidError"));
        return;
      }
      setPinVerified(true);
      setPinErrorText("");
      if (data.session) applyServerSession(data.session);
    } catch {
      setPinErrorText("Failed to reach server for PIN verification.");
    }
  }

  async function copySessionValue(type) {
    if (!sessionAuth?.code) return;
    const text =
      type === "invite" && sessionAuth.accessKey
        ? `${window.location.origin}/?session=${encodeURIComponent(sessionAuth.code)}&key=${encodeURIComponent(sessionAuth.accessKey)}`
        : sessionAuth.code;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        setCopiedType(type);
        setTimeout(() => setCopiedType(""), 1800);
      }
    } catch {
      setCopiedType("");
    }
  }

  function resolveMessageContent(msg, settingsOverride = null) {
    const custLang = settingsOverride ? settingsOverride.customerLanguage : customerLanguage;
    const partLang = settingsOverride ? settingsOverride.partnerLanguage : partnerLanguage;
    const sourceCode = msg.sourceLang || (msg.speaker === "customer" ? custLang : partLang);
    const targetCode = msg.targetLang || (msg.speaker === "customer" ? partLang : custLang);
    const sourceInfo = getLangInfo(sourceCode);
    const targetInfo = getLangInfo(targetCode);

    const hasRealTranslation =
      typeof msg.translatedText === "string" &&
      msg.translatedText.trim().length > 0 &&
      (msg.translationStatus === "translated" || msg.translationStatus === "same-language");

    return {
      originalLang: sourceInfo.native,
      translatedLang: targetInfo.native,
      targetCode,
      original: msg.originalText || "",
      translated: hasRealTranslation ? msg.translatedText : null,
      playableText: hasRealTranslation ? msg.translatedText : null,
      translationStatus: msg.translationStatus || "unavailable",
      translationProvider: msg.translationProvider || null
    };
  }

  const quickReplies = role === "customer" ? CUSTOMER_QUICK_REPLIES : PARTNER_QUICK_REPLIES;

  const preferences = [
    { id: "hand", label: t("prefHand") },
    { id: "door", label: t("prefDoor") },
    { id: "guard", label: t("prefGuard") },
    { id: "call", label: t("prefCall") }
  ];

  const timeOptions = [
    { value: "now", label: t("timeNow") },
    { value: "after-7", label: t("time7") },
    { value: "after-730", label: t("time730") },
    { value: "tomorrow-morning", label: t("tomorrowMorning") }
  ];

  const replyOptions = [
    { value: "pending", label: t("pendingStatusOption"), stage: "on_way" },
    { value: "accepted-now", label: t("acceptedNow"), stage: "on_way" },
    { value: "accepted-gate", label: t("acceptedGate"), stage: "near_gate" },
    { value: "accepted-7", label: t("accepted7"), stage: "on_way" },
    { value: "accepted-730", label: t("accepted7").replace("7:00", "7:30"), stage: "on_way" },
    { value: "suggest", label: t("suggest"), stage: "on_way" },
    { value: "unable", label: t("unable"), stage: "near_gate" }
  ];

  const quickLandmarks = [
    t("landmarkGate"),
    t("landmarkLobby"),
    t("landmarkGuard"),
    t("landmarkDoor")
  ];

  const activeTimeLabel = timeOptions.find((o) => o.value === time)?.label || t("timeNow");
  const activeReplyLabel = replyOptions.find((o) => o.value === partnerReply)?.label || t("pendingStatusOption");
  const activePrefLabel = preferences.find((p) => p.id === preference)?.label || t("prefHand");
  const suggestedTimeLabel = timeOptions.find((o) => o.value === suggestedTime)?.label || t("time730");
  const agreedTimeDisplay = timeAgreementMismatch ? t("pendingAgreement") : activeTimeLabel;

  const syncLabel =
    connectionStatus === "connected"
      ? t("syncConnected")
      : connectionStatus === "disconnected"
        ? t("syncDisconnected")
        : t("syncSyncing");

  const latestMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const latestResolved = latestMessage ? resolveMessageContent(latestMessage) : null;
  const targetDraftCode = role === "customer" ? partnerLanguage : customerLanguage;

  const translationConfigured = Boolean(healthInfo?.integrations?.translation?.configured);
  const translationProviderName = healthInfo?.integrations?.translation?.provider || "—";
  const ttsConfiguredServer = Boolean(healthInfo?.integrations?.tts?.configured);

  function renderNoticeText() {
    if (connectionStatus === "disconnected" && sessionAuth?.code) {
      return t("sessionOfflineNotice");
    }
    if (noticeState.key === "genericErrorNotice") {
      return noticeState.vars?.message || "";
    }
    return t(noticeState.key, noticeState.vars);
  }

  function renderMessageAudioControls(msgId, text, languageCode) {
    if (!text) return null;
    const isThisMsg = audioState.msgId === msgId && audioState.status !== "idle";
    const isPlayingThis = isThisMsg && audioState.status === "playing";
    const isPausedThis = isThisMsg && audioState.status === "paused";
    const langNative = getLangInfo(languageCode).native;

    return (
      <div className="msg-audio-controls">
        {!isThisMsg && (
          <button
            type="button"
            className="play-button"
            disabled={isMuted}
            onClick={() => speak(text, languageCode, msgId)}
          >
            <VolumePlayIcon active={false} />
            <span>{t("playAudioBtn")} ({langNative})</span>
          </button>
        )}
        {isPlayingThis && (
          <button type="button" className="play-button is-playing" onClick={pauseAudio}>
            <VolumePlayIcon active />
            <span>{t("pauseAudioBtn")}</span>
          </button>
        )}
        {isPausedThis && (
          <button type="button" className="play-button is-playing" onClick={resumeAudio}>
            <VolumePlayIcon active={false} />
            <span>{t("resumeAudioBtn")}</span>
          </button>
        )}
        {isThisMsg && (
          <button type="button" className="audio-stop-btn" onClick={stopAudio}>
            {t("stopAudioBtn")}
          </button>
        )}
      </div>
    );
  }

  function renderAudioStatusBar() {
    const isActive = audioState.status !== "idle";
    return (
      <div className={`audio-status-bar ${isActive ? "is-active" : ""}`}>
        <div className="audio-status-left">
          {isActive ? (
            <span className="audio-speaking-label">
              {audioState.status === "paused"
                ? t("pausedInLabel", { lang: audioState.languageLabel })
                : t("speakingInLabel", { lang: audioState.languageLabel })}
              {audioState.voiceName ? ` · ${audioState.voiceName}` : ""}
            </span>
          ) : (
            <label className="auto-speak-toggle">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
              />
              <span>{t("autoPlayConsentLabel")}</span>
            </label>
          )}
        </div>
        <div className="audio-status-actions">
          {audioState.status === "playing" && (
            <button type="button" className="audio-mini-btn" onClick={pauseAudio}>
              {t("pauseAudioBtn")}
            </button>
          )}
          {audioState.status === "paused" && (
            <button type="button" className="audio-mini-btn" onClick={resumeAudio}>
              {t("resumeAudioBtn")}
            </button>
          )}
          {isActive && (
            <button type="button" className="audio-mini-btn is-stop" onClick={stopAudio}>
              {t("stopAudioBtn")}
            </button>
          )}
          <button
            type="button"
            className={`audio-mini-btn is-mute-toggle ${isMuted ? "is-muted" : ""}`}
            onClick={toggleMute}
          >
            {isMuted ? t("unmuteAudioBtn") : t("muteAudioBtn")}
          </button>
        </div>
      </div>
    );
  }

  function renderSessionBadgePanel() {
    if (!sessionAuth?.code) return null;
    return (
      <div className="session-card">
        <div className="session-row">
          <div>
            <span className="session-label">{t("session")}</span>
            <div className="session-code">{sessionAuth.code}</div>
            {sessionAuth.accessKey && (
              <div className="session-access-key-line">
                {t("sessionAccessKeyLabel")}: <code>{sessionAuth.accessKey}</code>
              </div>
            )}
            {role === "customer" && handoffPin && (
              <div className="session-pin-line">
                {t("handoffPinCustomerLabel")}: <strong>{handoffPin}</strong>
              </div>
            )}
          </div>
          <div className="session-right-badges">
            <span className={`sync-status-pill is-${connectionStatus}`} role="status">
              <i />
              {syncLabel}
            </span>
            <button type="button" className="copy-code-btn" onClick={() => copySessionValue("code")}>
              {copiedType === "code" ? t("copiedCode") : t("copyCode")}
            </button>
            {sessionAuth.accessKey && (
              <button type="button" className="copy-code-btn" onClick={() => copySessionValue("invite")}>
                {copiedType === "invite" ? t("copiedInviteLink") : t("copyInviteLinkBtn")}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-bg">
      {/* Persistent Professional Top Navigation */}
      <header className="topbar-sticky">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-logo-wrap">
              <img
                src={deliverMateLogo}
                alt="DeliverMate — Understand Me. Coordinate for Me. Confirm for Me."
                className="brand-logo-img"
              />
            </div>
            <div>
              <div className="brand-name">
                DeliverMate<span className="brand-dot">.</span>
              </div>
              <div className="brand-tagline">{t("homeTagline")}</div>
            </div>
          </div>

          <nav className="nav-mode-tabs" aria-label="Workspace modes">
            <button
              type="button"
              className={`nav-tab-btn ${activeMode === "home" ? "is-active" : ""}`}
              onClick={() => setActiveMode("home")}
            >
              {t("navHome")}
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeMode === "simple" ? "is-active" : ""}`}
              onClick={() => handleEnterMode("simple")}
            >
              {t("navSimpleVoice")}
            </button>
            <button
              type="button"
              className={`nav-tab-btn ${activeMode === "advanced" ? "is-active" : ""}`}
              onClick={() => handleEnterMode("advanced")}
            >
              {t("navAdvanced")}
            </button>
          </nav>

          <div className="header-actions">
            <div className="quick-lang-pills" aria-label={t("interface")}>
              {UI_LANGUAGES.slice(0, 3).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`lang-pill-mini ${uiLanguage === lang.code ? "is-active" : ""}`}
                  onClick={() => setUiLanguage(lang.code)}
                >
                  {lang.native}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="lang-modal-trigger"
              onClick={() => setLangModalOpen(true)}
              aria-label={t("interface")}
            >
              <GlobeTranslateIcon />
              <span>{currentUiLang.native}</span>
              <span className="chevron">▾</span>
            </button>

            <span className="demo-pill">
              <span className="demo-status-dot" />
              {translationConfigured ? t("prototype") : t("setupRequiredLabel")}
            </span>
          </div>
        </div>
      </header>

      {/* Consistent Real-Time Status Strip */}
      <div className="status-strip-bar">
        <div className="status-strip-inner">
          <div className="status-chips-group">
            <span
              className={`sys-status-chip ${
                connectionStatus === "connected"
                  ? "is-good"
                  : connectionStatus === "disconnected"
                    ? "is-bad"
                    : "is-warn"
              }`}
            >
              <i />
              {syncLabel} · {activeSessionCode}
            </span>

            <span className={`sys-status-chip ${listening ? "is-warn" : ""}`}>
              <i />
              {listening ? t("statusListening") : t("statusNotListening")}
            </span>

            <span className={`sys-status-chip ${activeRoleHasGps ? "is-good" : ""}`}>
              <i />
              {activeRoleHasGps ? t("locSharingOn") : t("locSharingOff")}
            </span>

            <span className={`sys-status-chip ${translationConfigured ? "is-good" : "is-warn"}`}>
              <i />
              {t("translationServiceLabel")}: {translationConfigured ? translationProviderName : t("setupRequiredLabel")}
            </span>
          </div>

          <span className={`workflow-stage-badge ${workflowBadgeClass}`}>
            {workflowBadgeText}
          </span>
        </div>
      </div>

      <main className="app-shell">
        {/* HOME SCREEN */}
        {activeMode === "home" && (
          <section className="home-screen">
            <div className="home-hero-card">
              <div className="home-brand-lockup">
                <div className="home-logo-box">
                  <img src={deliverMateLogo} alt="DeliverMate logo" />
                </div>
                <div>
                  <h1>DeliverMate</h1>
                  <p>{t("homeTagline")}</p>
                </div>
              </div>

              <h2 className="home-lead-title">{t("homeWelcomeTitle")}</h2>
              <p className="home-lead-sub">{t("homeWelcomeSub")}</p>

              <div className="home-promises-grid">
                <div className="promise-tile">
                  <b>01</b>
                  <span>{t("promiseOne")}</span>
                </div>
                <div className="promise-tile">
                  <b>02</b>
                  <span>{t("promiseTwo")}</span>
                </div>
                <div className="promise-tile">
                  <b>03</b>
                  <span>{t("promiseThree")}</span>
                </div>
              </div>

              {/* Honest Backend & Browser Service Readiness */}
              <div className="service-health-box">
                <span className="home-section-label">{t("serviceStatusTitle")}</span>
                <div className="service-health-grid">
                  <div className="service-health-item">
                    <span>{t("translationServiceLabel")}</span>
                    <strong className={translationConfigured ? "is-ok" : "is-missing"}>
                      {translationConfigured
                        ? `${t("configuredLabel")} (${translationProviderName})`
                        : t("setupRequiredLabel")}
                    </strong>
                    {!translationConfigured && (
                      <small>Set GOOGLE_TRANSLATE_API_KEY, AZURE_TRANSLATOR_KEY, LIBRETRANSLATE_URL, or GEMINI_API_KEY</small>
                    )}
                  </div>
                  <div className="service-health-item">
                    <span>{t("ttsServiceLabel")}</span>
                    <strong className="is-ok">
                      {ttsConfiguredServer ? `Backend (${healthInfo?.integrations?.tts?.provider})` : "Browser SpeechSynthesis"}
                    </strong>
                    {!ttsConfiguredServer && (
                      <small>Optional server voices: set GOOGLE_TTS_API_KEY or AZURE_SPEECH_KEY</small>
                    )}
                  </div>
                  <div className="service-health-item">
                    <span>{t("syncStorageLabel")}</span>
                    <strong className="is-ok">
                      {healthInfo ? `${healthInfo.realtime} + ${healthInfo.storage}` : "WebSocket + SQLite"}
                    </strong>
                    <small>SpeechRecognition: {speechCaps.hasSTT ? "Supported" : "Unavailable"}</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="home-setup-card">
              <span className="home-section-label">{t("homeChooseRole")}</span>
              <div className="home-role-grid">
                <button
                  type="button"
                  className={`home-role-card ${role === "customer" ? "is-selected" : ""}`}
                  onClick={() => switchActiveRole("customer")}
                >
                  <strong>{t("customer")}</strong>
                  <span>{t("homeCustomerDesc")}</span>
                </button>
                <button
                  type="button"
                  className={`home-role-card ${role === "partner" ? "is-selected" : ""}`}
                  onClick={() => switchActiveRole("partner")}
                >
                  <strong>{t("partner")}</strong>
                  <span>{t("homePartnerDesc")}</span>
                </button>
              </div>

              <span className="home-section-label">{t("homeChooseLang")}</span>
              <div className="home-lang-row">
                {UI_LANGUAGES.slice(0, 3).map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    className={`home-lang-btn ${uiLanguage === lang.code ? "is-active" : ""}`}
                    onClick={() => setUiLanguage(lang.code)}
                  >
                    {lang.native}
                  </button>
                ))}
                <button
                  type="button"
                  className="home-lang-btn"
                  onClick={() => setLangModalOpen(true)}
                >
                  {t("homeMoreLangs")}
                </button>
              </div>

              <span className="home-section-label">{t("session")}</span>
              <div className="session-create-row">
                <button
                  type="button"
                  className="join-session-btn"
                  style={{ width: "100%", marginBottom: 10 }}
                  onClick={handleCreateSessionClick}
                >
                  {t("createSessionBtn")}
                </button>
              </div>

              <form className="session-join-grid" onSubmit={handleJoinSession}>
                <input
                  type="text"
                  aria-label={t("sessionCodePlaceholder")}
                  value={sessionCodeInput}
                  onChange={(e) => setSessionCodeInput(e.target.value.toUpperCase())}
                  placeholder={t("sessionCodePlaceholder")}
                />
                <input
                  type="text"
                  aria-label={t("accessKeyPlaceholder")}
                  value={accessKeyInput}
                  onChange={(e) => setAccessKeyInput(e.target.value.toUpperCase())}
                  placeholder={t("accessKeyPlaceholder")}
                />
                <button type="submit" className="join-session-btn">
                  {t("joinSessionBtn")}
                </button>
              </form>

              {renderSessionBadgePanel()}

              <div className="home-cta-stack">
                <button
                  type="button"
                  className="btn-primary-solid"
                  onClick={() => handleEnterMode("simple")}
                >
                  {t("homeEnterVoiceBtn")}
                </button>
                <button
                  type="button"
                  className="btn-secondary-outline"
                  onClick={() => handleEnterMode("advanced")}
                >
                  {t("homeEnterAdvancedBtn")}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* SIMPLE VOICE MODE */}
        {activeMode === "simple" && (
          <section className="simple-voice-shell">
            <div className="voice-card">
              <div className="voice-card-header">
                <h2>{t("simpleVoiceTitle")}</h2>
                <div className="role-switch" style={{ marginBottom: 0, minWidth: 240 }}>
                  <button
                    type="button"
                    className={role === "customer" ? "role active" : "role"}
                    onClick={() => switchActiveRole("customer")}
                  >
                    {t("customer")}
                  </button>
                  <button
                    type="button"
                    className={role === "partner" ? "role active" : "role"}
                    onClick={() => switchActiveRole("partner")}
                  >
                    {t("partner")}
                  </button>
                </div>
              </div>

              <div className="language-pair" style={{ marginBottom: 14 }}>
                <div className="language-chip">
                  <span className="language-dot emerald" />
                  <span>{t("customerTag")}: <strong>{customerLang.native}</strong></span>
                </div>
                <button
                  type="button"
                  className="exchange-icon"
                  onClick={swapLanguages}
                  aria-label={t("swap")}
                  title={t("swap")}
                >
                  <SwapIcon />
                </button>
                <div className="language-chip">
                  <span className="language-dot coral" />
                  <span>{t("partnerTag")}: <strong>{partnerLang.native}</strong></span>
                </div>
              </div>

              <p className="voice-guide-text">{t("simpleVoiceGuide")}</p>

              <div className="mic-hero-controls">
                <button
                  type="button"
                  className="mic-big-btn is-start"
                  disabled={listening}
                  onClick={() => startListening("simple")}
                >
                  <MicIcon />
                  <span>{t("startSpeakingBtn")}</span>
                </button>
                <button
                  type="button"
                  className="mic-big-btn is-stop"
                  disabled={!listening}
                  onClick={() => stopListening(false)}
                >
                  <span>{t("stopRecordingBtn")}</span>
                </button>
              </div>

              <div className={`recording-meta-bar ${listening ? "is-live" : ""}`}>
                <span>
                  {listening ? t("statusListening") : t("statusNotListening")} ({role === "customer" ? customerLang.native : partnerLang.native})
                </span>
                <span>
                  {t("recordingDurationLabel")}: {formatDuration(recordingSeconds)} / 01:00
                </span>
              </div>

              {renderAudioStatusBar()}

              <div className="speech-review-grid">
                <div className="speech-box">
                  <label htmlFor="simple-recognized-input">{t("recognizedSpeechLabel")}</label>
                  <textarea
                    id="simple-recognized-input"
                    value={draftSpeech}
                    onChange={(e) => {
                      setDraftSpeech(e.target.value);
                      if (draftTranslationStatus !== "idle") {
                        setDraftTranslationStatus("idle");
                      }
                    }}
                    placeholder={t("editSpeechPlaceholder")}
                  />
                </div>
                <div className="speech-box">
                  <span className="speech-box-title">
                    {t("translatedSpeechLabel")} ({getLangInfo(targetDraftCode).native})
                    {draftProvider ? ` · ${draftProvider}` : ""}
                  </span>
                  <div className="speech-translation-output">
                    {draftTranslationStatus === "loading"
                      ? t("translatingLabel")
                      : draftTranslationStatus === "unavailable" || draftTranslationStatus === "error"
                        ? draftTranslationError
                        : draftTranslation || "—"}
                  </div>
                </div>
              </div>

              <div className="review-actions-row">
                <button
                  type="button"
                  className="review-btn"
                  disabled={!draftSpeech.trim() || draftTranslationStatus === "loading"}
                  onClick={() => translateDraftPreview()}
                >
                  {draftTranslationStatus === "loading" ? t("translatingLabel") : t("translatePreviewBtn")}
                </button>

                {renderMessageAudioControls("draft-preview", draftTranslation, targetDraftCode)}

                <button
                  type="button"
                  className="review-btn"
                  onClick={() => {
                    setDraftSpeech("");
                    setDraftTranslation("");
                    setDraftTranslationStatus("idle");
                    setDraftTranslationError("");
                    startListening("simple");
                  }}
                >
                  {t("repeatSpeechBtn")}
                </button>

                <button
                  type="button"
                  className="review-btn is-confirm"
                  disabled={!draftSpeech.trim()}
                  onClick={handleConfirmDraftSend}
                >
                  {t("confirmSendBtn")}
                </button>
              </div>

              <div className="quick-replies-box" style={{ marginTop: 16 }}>
                <div className="quick-replies-head">
                  <span>{t("quickRepliesLabel", { role: role === "customer" ? t("customer") : t("partner") })}</span>
                </div>
                <div className="quick-replies-grid">
                  {quickReplies.map((item) => {
                    const activeLangCode = role === "customer" ? customerLanguage : partnerLanguage;
                    const preview = getPhrase(item.key, activeLangCode);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className="quick-reply-chip"
                        onClick={() => handleQuickReply(item)}
                      >
                        {preview}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="notice" role="status">
                {renderNoticeText()}
              </div>
            </div>

            {/* Latest Incoming Message + Simple Location & Confirmation */}
            <div className="voice-card">
              <div className="voice-card-header">
                <h2>{t("latestIncomingTitle")}</h2>
                <button
                  type="button"
                  className="negotiate-btn"
                  onClick={() => setActiveMode("advanced")}
                >
                  {t("navAdvanced")}
                </button>
              </div>

              {latestResolved ? (
                <div className="translation-box" style={{ marginBottom: 16 }}>
                  <div className="message-meta" style={{ marginBottom: 6 }}>
                    <span>
                      {latestMessage.speaker === "customer" ? t("customerTag") : t("partnerTag")} · {latestResolved.originalLang}
                    </span>
                    <span>{latestMessage.timestamp}</span>
                  </div>
                  <p style={{ fontWeight: 700, marginBottom: 4 }}>{latestResolved.original}</p>
                  {latestResolved.translated ? (
                    <>
                      <p style={{ color: "var(--teal-dark)", fontWeight: 700 }}>{latestResolved.translated}</p>
                      {renderMessageAudioControls(latestMessage.id, latestResolved.translated, latestResolved.targetCode)}
                    </>
                  ) : (
                    <span className="sim-pill">{t("translationUnavailableBadge")}</span>
                  )}
                </div>
              ) : (
                <p className="small-note" style={{ marginBottom: 16, fontSize: 13 }}>{t("noIncomingYet")}</p>
              )}

              <div className="review-actions-row">
                <button
                  type="button"
                  className="gps-role-btn"
                  disabled={Boolean(gpsLoading)}
                  onClick={() => handleUseCurrentLocation(role)}
                >
                  {gpsLoading === role ? t("detectingLocation") : t("useCurrentLocationBtn")}
                </button>
                {activeRoleHasGps && (
                  <button
                    type="button"
                    className="gps-stop-btn"
                    onClick={() => handleStopSharingLocation(role)}
                  >
                    {t("stopSharingBtn")}
                  </button>
                )}
                <button
                  type="button"
                  className={`${(role === "customer" ? customerConfirmed : partnerConfirmed) ? "confirm-button confirmed" : "confirm-button"}`}
                  onClick={() => handleConfirmToggle(role)}
                >
                  <span>
                    {role === "customer"
                      ? customerConfirmed
                        ? t("confirmedCustomer")
                        : t("confirmCustomer")
                      : partnerConfirmed
                        ? t("confirmedPartner")
                        : t("confirmPartner")}
                  </span>
                </button>
              </div>
              {gpsError && <div className="gps-error-alert" role="alert">{gpsError}</div>}
            </div>

            <div className="privacy-card">
              <div>
                <strong>{t("privacyTitle")} — {t("microphone")}</strong>
                <p>{t("privacyMicReason")}</p>
              </div>
              <div>
                <strong>{t("privacyTitle")} — GPS</strong>
                <p>{t("privacyLocReason")}</p>
              </div>
            </div>
          </section>
        )}

        {/* ADVANCED MODE */}
        {activeMode === "advanced" && (
          <>
            <section className="hero-grid">
              <div className="hero-banner">
                <div>
                  <div className="hero-badge">
                    <span className="hero-badge-dot" />
                    {t("heroEyebrow")}
                  </div>
                  <h1>
                    {t("welcome")}
                    <br />
                    <span>{t("highlight")}</span>
                  </h1>
                  <p className="hero-subtitle">{t("intro")}</p>

                  <div className="hero-steps-row">
                    <span><b>01</b> {t("promiseOne")}</span>
                    <span><b>02</b> {t("promiseTwo")}</span>
                    <span><b>03</b> {t("promiseThree")}</span>
                  </div>
                </div>

                {renderSessionBadgePanel()}
              </div>

              <LiveTrackerMap
                t={t}
                sessionCode={activeSessionCode}
                stage={trackerStage}
                onSelectStage={(nextStage) => {
                  setTrackerStage(nextStage);
                  postSessionPatch({ coordination: { trackerStage: nextStage } });
                }}
                customerLangLabel={customerLang.native}
                partnerLangLabel={partnerLang.native}
                bothConfirmed={bothConfirmed}
                location={locationSummary}
                orderType={orderType}
                orderNotes={orderNotes}
                onChangeOrderType={(nextType) => {
                  setOrderType(nextType);
                  locationRef.current.orderType = nextType;
                  postSessionPatch({ coordination: { orderType: nextType } });
                }}
                onChangeOrderNotes={(val) => updateLocationField("orderNotes", val)}
                callActive={callActive}
                onToggleCall={toggleVoiceBridge}
                customerGps={customerGps}
                partnerGps={partnerGps}
                role={role}
                gpsLoading={gpsLoading}
                liveWatchActive={liveWatchActive}
                onToggleLiveWatch={handleToggleLiveWatch}
                onUseCurrentLocation={handleUseCurrentLocation}
                onStopSharingLocation={handleStopSharingLocation}
                delivered={delivered}
                handoffPin={handoffPin}
                pinVerified={pinVerified}
              />
            </section>

            {/* Main Interactive Coordination Workspace */}
            <section className="workspace">
              <aside className="panel controls-panel">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow"><span className="eyebrow-line" />01 · {t("stepOne")}</div>
                    <h2>{t("roleTitle")}</h2>
                  </div>
                  <span className="step-number">01</span>
                </div>

                <div className="role-switch" role="tablist" aria-label={t("roleTitle")}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === "customer"}
                    className={role === "customer" ? "role active" : "role"}
                    onClick={() => switchActiveRole("customer")}
                  >
                    {t("customer")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === "partner"}
                    className={role === "partner" ? "role active" : "role"}
                    onClick={() => switchActiveRole("partner")}
                  >
                    {t("partner")}
                  </button>
                </div>

                <div className={`role-status-banner ${role === "partner" ? "is-partner" : "is-customer"}`}>
                  {role === "customer" ? t("roleBannerCustomer") : t("roleBannerPartner")}
                </div>

                <div className="lang-select-stack">
                  <div>
                    <label className="field-label" htmlFor="customer-language">
                      {t("customerLanguage")}
                    </label>
                    <select
                      id="customer-language"
                      value={customerLanguage}
                      onChange={(e) => handleLanguageSelect("customer", e.target.value)}
                    >
                      {SPOKEN_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.native} — {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="partner-language">
                      {t("partnerLanguage")}
                    </label>
                    <select
                      id="partner-language"
                      value={partnerLanguage}
                      onChange={(e) => handleLanguageSelect("partner", e.target.value)}
                    >
                      {SPOKEN_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.native} — {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  className={listening ? "secondary-button is-listening" : "secondary-button"}
                  disabled={listening}
                  onClick={() => startListening("advanced")}
                >
                  <MicIcon />
                  <span>{t("startSpeakingBtn")}</span>
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  style={{ marginTop: "8px" }}
                  disabled={!listening}
                  onClick={() => stopListening(false)}
                >
                  <span>{t("stopRecordingBtn")}</span>
                </button>

                <p className="small-note">{t("privacyMicReason")}</p>
                <div className="api-status-chip">
                  {translationConfigured
                    ? `${t("translationServiceLabel")}: ${translationProviderName}`
                    : t("setupRequiredLabel")}
                </div>
              </aside>

              {/* Right Panel: Live Multilingual Voice & Chat */}
              <div className="panel conversation-panel">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow"><span className="eyebrow-line" />{t("conversation")}</div>
                    <h2>{t("conversationTitle")}</h2>
                  </div>
                  <div className="chat-header-right">
                    {messages.length > 0 && (
                      <button
                        type="button"
                        className="clear-button"
                        onClick={() => {
                          pendingMessagesRef.current = [];
                          setMessages([]);
                          postSessionPatch({ clearMessages: true });
                          setNoticeState({ key: "ready", vars: {} });
                        }}
                      >
                        {t("clear")}
                      </button>
                    )}
                    <span className="live-dot"><i />{t("demo")}</span>
                  </div>
                </div>

                <div className="language-pair">
                  <div className="language-chip">
                    <span className="language-dot emerald" />
                    <span>{t("customerTag")}: <strong>{customerLang.native}</strong></span>
                  </div>
                  <button
                    type="button"
                    className="exchange-icon"
                    onClick={swapLanguages}
                    aria-label={t("swap")}
                    title={t("swap")}
                  >
                    <SwapIcon />
                  </button>
                  <div className="language-chip">
                    <span className="language-dot coral" />
                    <span>{t("partnerTag")}: <strong>{partnerLang.native}</strong></span>
                  </div>
                </div>

                {renderAudioStatusBar()}

                {callActive && (
                  <div className="voice-bridge-banner" role="region" aria-label={t("callActiveTitle")}>
                    <div className="voice-bridge-top">
                      <div className="voice-bridge-title">
                        <span className="eq-bars" aria-hidden="true"><i /><i /><i /></span>
                        <div>
                          <strong>{t("callActiveTitle")}</strong>
                          <small>{t("callActiveSub", { customer: customerLang.native, partner: partnerLang.native })}</small>
                        </div>
                      </div>
                      <button type="button" className="bridge-end-btn" onClick={toggleVoiceBridge}>
                        {t("endCall")}
                      </button>
                    </div>
                    <div className="voice-bridge-actions">
                      <button
                        type="button"
                        className="bridge-speak-btn"
                        disabled={listening}
                        onClick={() => startListening("advanced")}
                      >
                        <MicIcon />
                        <span>{t("startSpeakingBtn")}</span>
                      </button>
                      <button
                        type="button"
                        className="bridge-speak-btn is-customer"
                        disabled={!listening}
                        onClick={() => stopListening(false)}
                      >
                        <span>{t("stopRecordingBtn")}</span>
                      </button>
                      <button
                        type="button"
                        className="bridge-speak-btn"
                        disabled={!latestResolved?.translated}
                        onClick={() => {
                          if (latestMessage && latestResolved?.translated) {
                            speak(latestResolved.translated, latestResolved.targetCode, latestMessage.id);
                          }
                        }}
                      >
                        <PhoneConnectIcon />
                        <span>{t("playTranslationBtn")}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="chat-stream">
                  {messages.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-illustration" aria-hidden="true">
                        <span className="bubble bubble-one">{customerLang.greeting}</span>
                        <span className="bubble bubble-two">{partnerLang.greeting}</span>
                      </div>
                      <h3>{t("emptyTitle")}</h3>
                      <p>{t("emptyHint")}</p>
                    </div>
                  ) : (
                    <div className="messages">
                      {messages.map((message) => {
                        const resolved = resolveMessageContent(message);
                        return (
                          <article
                            key={message.id}
                            className={
                              message.speaker === "customer"
                                ? "message customer-message"
                                : "message partner-message"
                            }
                          >
                            <div className="message-meta">
                              <span>
                                {message.speaker === "customer" ? t("customerTag") : t("partnerTag")} ·{" "}
                                {resolved.originalLang}
                              </span>
                              <span>{message.timestamp}</span>
                            </div>
                            <p className="original-text">{resolved.original}</p>
                            <div className="translation-box">
                              <div className="translation-label-row">
                                <span className="translation-label">
                                  {t("translatedTo")} {resolved.translatedLang}
                                  {resolved.translationProvider ? ` · ${resolved.translationProvider}` : ""}
                                </span>
                                {!resolved.translated && (
                                  <span className="sim-pill">{t("translationUnavailableBadge")}</span>
                                )}
                              </div>
                              {resolved.translated ? (
                                <>
                                  <p>{resolved.translated}</p>
                                  {renderMessageAudioControls(message.id, resolved.translated, resolved.targetCode)}
                                </>
                              ) : (
                                <p className="translation-unavailable-text">
                                  {t("translationServiceNotConfigured")}
                                </p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* One-Tap Quick Phrases */}
                <div className="quick-replies-box">
                  <div className="quick-replies-head">
                    <span>
                      {t("quickRepliesLabel", {
                        role: role === "customer" ? t("customer") : t("partner")
                      })}
                    </span>
                    <small>{t("autoReplyNote")}</small>
                  </div>
                  <div className="quick-replies-grid">
                    {quickReplies.map((item) => {
                      const activeLangCode = role === "customer" ? customerLanguage : partnerLanguage;
                      const preview = getPhrase(item.key, activeLangCode);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          className="quick-reply-chip"
                          onClick={() => handleQuickReply(item)}
                          title={preview}
                        >
                          {preview}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Message Composer */}
                <form className="composer-form" onSubmit={handleSendCustom}>
                  <input
                    type="text"
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder={t("composerPlaceholder", {
                      otherRole: role === "customer" ? t("partner") : t("customer"),
                      lang: role === "customer" ? customerLang.native : partnerLang.native
                    })}
                  />
                  <button type="submit" className="send-btn" disabled={!composerText.trim()}>
                    <SendIcon />
                    <span>{t("send")}</span>
                  </button>
                </form>

                <div className="notice" role="status">
                  {renderNoticeText()}
                </div>
              </div>
            </section>

            {/* Step 2: Structured Location & Time Coordination */}
            <section className="panel coordination-panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" />02 · {t("stepTwo")}</div>
                  <h2>{t("detailsTitle")}</h2>
                </div>
                <span className="step-number">02</span>
              </div>

              <div className="instructions-section">
                <label className="field-label">{t("instructionsLabel")}</label>
                <div className="preference-grid">
                  {preferences.map((pref) => (
                    <button
                      key={pref.id}
                      type="button"
                      className={`pref-card ${preference === pref.id ? "is-selected" : ""}`}
                      onClick={() => updateLocationField("preference", pref.id)}
                    >
                      <span className="pref-icon"><InstructionIcon type={pref.id} /></span>
                      <span>{pref.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="details-grid">
                <div>
                  <div className="structured-location-grid">
                    <div>
                      <label className="field-label" htmlFor="loc-building">{t("buildingLabel")}</label>
                      <input
                        id="loc-building"
                        value={building}
                        placeholder={t("buildingPlaceholder")}
                        onChange={(e) => updateLocationField("building", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="loc-block">{t("blockLabel")}</label>
                      <input
                        id="loc-block"
                        value={block}
                        placeholder={t("blockPlaceholder")}
                        onChange={(e) => updateLocationField("block", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="loc-apartment">{t("apartmentLabel")}</label>
                      <input
                        id="loc-apartment"
                        value={apartment}
                        placeholder={t("apartmentPlaceholder")}
                        onChange={(e) => updateLocationField("apartment", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="loc-floor">{t("floorLabel")}</label>
                      <input
                        id="loc-floor"
                        value={floor}
                        placeholder={t("floorPlaceholder")}
                        onChange={(e) => updateLocationField("floor", e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <label className="field-label" htmlFor="loc-landmark">{t("landmarkLabel")}</label>
                    <input
                      id="loc-landmark"
                      value={landmark}
                      placeholder={t("landmarkPlaceholder")}
                      onChange={(e) => updateLocationField("landmark", e.target.value)}
                    />
                  </div>

                  <div className="landmark-actions-row">
                    <div className="landmark-chips">
                      {quickLandmarks.map((mark) => (
                        <button
                          key={mark}
                          type="button"
                          className={`landmark-chip ${landmark === mark ? "is-active" : ""}`}
                          onClick={() => updateLocationField("landmark", mark)}
                        >
                          {mark}
                        </button>
                      ))}
                    </div>
                    <div className="location-share-actions">
                      <button
                        type="button"
                        className="gps-role-btn"
                        disabled={Boolean(gpsLoading)}
                        onClick={() => handleUseCurrentLocation(role)}
                      >
                        {gpsLoading === role ? t("detectingLocation") : t("useCurrentLocationBtn")}
                      </button>
                      {activeRoleHasGps && (
                        <button
                          type="button"
                          className="gps-stop-btn"
                          onClick={() => handleStopSharingLocation(role)}
                        >
                          {t("stopSharingBtn")}
                        </button>
                      )}
                      <button
                        type="button"
                        className="share-location-btn"
                        onClick={handleShareManualAddress}
                      >
                        {t("shareManualAddressBtn")}
                      </button>
                      {role === "partner" && (
                        <button
                          type="button"
                          className="negotiate-btn"
                          onClick={handlePartnerMarkArrived}
                        >
                          {t("partnerArrivedBtn")}
                        </button>
                      )}
                    </div>
                  </div>
                  {gpsError && (
                    <div className="gps-error-alert" role="alert">
                      {gpsError}
                    </div>
                  )}
                  <p className="small-note">{t("privacyLocReason")}</p>
                </div>

                <div className="slot-columns">
                  <div>
                    <label className="field-label">{t("timeLabel")}</label>
                    <div className="pill-options">
                      {timeOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`pill-option ${time === opt.value ? "is-active" : ""}`}
                          onClick={() => {
                            setTime(opt.value);
                            resetLocalConfirmation();
                            postSessionPatch({
                              coordination: { time: opt.value, delivered: false }
                            });
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="field-label">{t("responseLabel")}</label>
                    <div className="pill-options">
                      {replyOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`pill-option ${partnerReply === opt.value ? "is-active" : ""}`}
                          onClick={() => {
                            setPartnerReply(opt.value);
                            setTrackerStage(opt.stage);
                            resetLocalConfirmation();
                            postSessionPatch({
                              coordination: { partnerReply: opt.value, trackerStage: opt.stage, delivered: false }
                            });
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="time-negotiation-bar">
                      <button
                        type="button"
                        className="negotiate-btn is-accept"
                        onClick={handlePartnerAcceptTime}
                      >
                        {t("acceptRequestedTime")}
                      </button>
                      <button
                        type="button"
                        className="negotiate-btn"
                        onClick={() =>
                          handlePartnerSuggestTime(time === "after-730" ? "after-7" : "after-730")
                        }
                      >
                        {t("suggestAnotherTime")}
                      </button>
                    </div>

                    {partnerReply === "suggest" && (
                      <div className="suggested-slot-card">
                        <div>
                          <span className="summary-label">{t("suggestedSlotLabel")}</span>
                          <div className="pill-options" style={{ marginTop: 6 }}>
                            {timeOptions.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                className={`pill-option ${suggestedTime === opt.value ? "is-active" : ""}`}
                                onClick={() => {
                                  setSuggestedTime(opt.value);
                                  resetLocalConfirmation();
                                  postSessionPatch({
                                    coordination: { suggestedTime: opt.value, delivered: false }
                                  });
                                }}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        {timeAgreementMismatch && (
                          <div className="mismatch-row">
                            <span>{t("timeMismatchHint", { slot: suggestedTimeLabel })}</span>
                            <div className="mismatch-actions">
                              <button
                                type="button"
                                className="negotiate-btn is-accept"
                                onClick={handleCustomerAcceptSuggestedTime}
                              >
                                {t("acceptSuggestedTime")}
                              </button>
                              <button
                                type="button"
                                className="negotiate-btn is-reject"
                                onClick={handleCustomerRejectSuggestedTime}
                              >
                                {t("rejectSuggestedTime")}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Step 3: Mutual Confirmation, Server PIN Verification & Delivery Completion */}
            <section className="panel confirm-panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" />03 · {t("stepThree")}</div>
                  <h2>{t("confirmTitle")}</h2>
                </div>
                <span className="step-number">03</span>
              </div>

              <div className="summary-card">
                <div>
                  <span className="summary-label">{t("location")}</span>
                  <strong>{locationSummary || t("locationMissing")}</strong>
                </div>
                <div>
                  <span className="summary-label">{t("response")}</span>
                  <strong>
                    {partnerReply === "suggest"
                      ? `${activeReplyLabel} (${suggestedTimeLabel})`
                      : activeReplyLabel}
                  </strong>
                </div>
                <div>
                  <span className="summary-label">{t("finalAgreedTimeLabel")}</span>
                  <strong>{agreedTimeDisplay} ({activePrefLabel})</strong>
                </div>
                <div>
                  <span className="summary-label">{t("customerStatusLabel")} / {t("partnerStatusLabel")}</span>
                  <strong>
                    {customerConfirmed ? t("confirmedWord") : t("pendingWord")} ·{" "}
                    {partnerConfirmed ? t("confirmedWord") : t("pendingWord")}
                  </strong>
                </div>
              </div>

              {role === "customer" && handoffPin && (
                <div className="customer-pin-callout">
                  <span>{t("handoffPinCustomerLabel")}:</span>
                  <strong>{handoffPin}</strong>
                </div>
              )}

              <form className="pin-verify-bar" onSubmit={handleVerifyPin}>
                <label className="pin-verify-label" htmlFor="handoff-pin-input">
                  {t("pinVerifyLabel")}
                </label>
                <input
                  id="handoff-pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinErrorText("");
                  }}
                  placeholder={t("pinPlaceholder")}
                />
                <button type="submit" className="negotiate-btn is-accept">
                  {t("pinVerifyBtn")}
                </button>
                {pinVerified && <span className="pin-verified-badge">{t("pinVerifiedBadge")}</span>}
                {pinErrorText && <span className="pin-error-badge">{pinErrorText}</span>}
              </form>

              <div className="confirm-actions">
                <button
                  type="button"
                  className={`${customerConfirmed ? "confirm-button confirmed" : "confirm-button"} ${role === "customer" ? "is-active-role" : ""}`}
                  onClick={() => handleConfirmToggle("customer")}
                >
                  {customerConfirmed && <CheckCircleIcon size={18} />}
                  <span>{customerConfirmed ? t("confirmedCustomer") : t("confirmCustomer")}</span>
                </button>
                <button
                  type="button"
                  className={`${partnerConfirmed ? "confirm-button confirmed" : "confirm-button"} ${role === "partner" ? "is-active-role" : ""}`}
                  onClick={() => handleConfirmToggle("partner")}
                >
                  {partnerConfirmed && <CheckCircleIcon size={18} />}
                  <span>{partnerConfirmed ? t("confirmedPartner") : t("confirmPartner")}</span>
                </button>
                <button
                  type="button"
                  className={`mark-delivered-btn ${delivered ? "is-delivered" : ""}`}
                  disabled={!bothConfirmed || !pinVerified || delivered}
                  onClick={handleMarkDelivered}
                >
                  {delivered ? t("deliveredStatus") : t("markDeliveredBtn")}
                </button>
              </div>

              <div className={bothConfirmed ? "final-status success-status" : "final-status pending-status"}>
                <span className="status-icon">{bothConfirmed ? "✓" : "!"}</span>
                <div>
                  <strong>
                    {delivered && bothConfirmed && pinVerified
                      ? t("deliveredStatus")
                      : bothConfirmed
                        ? t("both")
                        : t("waiting")}
                  </strong>
                  <p>
                    {delivered && bothConfirmed && pinVerified
                      ? t("deliveredSuccessBanner")
                      : bothConfirmed && !pinVerified
                        ? t("confirmBlockedPinRequired")
                        : bothConfirmed
                          ? t("bothHint")
                          : timeAgreementMismatch
                            ? t("confirmBlockedTimeMismatch")
                            : !hasValidLocation
                              ? t("confirmBlockedMissingLocation")
                              : t("waitingHint")}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          <strong>DeliverMate</strong>
          <span>{t("homeTagline")}</span>
          <span className="footer-disclaimer">{t("disclaimer")}</span>
        </footer>
      </main>

      <LanguageModal
        open={langModalOpen}
        currentLang={uiLanguage}
        onSelect={(code) => setUiLanguage(code)}
        onClose={() => setLangModalOpen(false)}
        t={t}
      />
    </div>
  );
}

export default App;
