import { toast } from "sonner";

let voices = [];
let observedSynthesis = null;
let voiceLoadTimer = null;
let activeJob = null;
let nextJobId = 0;
const subscribers = new Set();
let speechState = { state: "idle", text: "", message: "" };

function synthesis() {
  return typeof window !== "undefined" && window.speechSynthesis ? window.speechSynthesis : null;
}

function notify(nextState) {
  speechState = nextState;
  subscribers.forEach((subscriber) => subscriber(speechState));
}

function reportFailure(error, text, message) {
  const result = { ok: false, error, message };
  notify({ state: "error", text, message });
  if (!subscribers.size) toast.error(message);
  return Promise.resolve(result);
}

function isArabicVoice(voice) {
  return /^ar(?:[-_]|$)/i.test(voice.lang || "") || /arabic|العربية/i.test(voice.name || "");
}

function genderMatches(voice, gender) {
  const declaredGender = String(voice.gender || "").toLowerCase();
  const name = `${voice.name || ""} ${voice.voiceURI || ""}`.toLowerCase();
  if (gender === "female") {
    return declaredGender === "female" || /female|woman|zira|hazel|samantha|heera|hoda/i.test(name);
  }
  if (gender === "male") {
    return declaredGender === "male" || /male|man|david|mark|james|maged|naayf|tarik/i.test(name);
  }
  return false;
}

function chooseVoice(gender = "auto") {
  const arabic = voices.filter(isArabicVoice);
  const preferred = arabic.find((voice) => /^ar[-_]eg$/i.test(voice.lang || ""))
    || arabic.find((voice) => /^ar[-_]sa$/i.test(voice.lang || ""))
    || arabic[0]
    || null;
  if (gender !== "auto") {
    return arabic.find((voice) => genderMatches(voice, gender)) || preferred;
  }
  return preferred;
}

export function loadVoices() {
  const currentSynthesis = synthesis();
  if (!currentSynthesis) return [];
  const available = currentSynthesis.getVoices() || [];
  if (available.length) {
    voices = available;
    clearTimeout(voiceLoadTimer);
    voiceLoadTimer = null;
  }
  return voices;
}

export function primeVoices() {
  const currentSynthesis = synthesis();
  if (!currentSynthesis) return;
  loadVoices();
  if (!voices.length && !voiceLoadTimer) {
    voiceLoadTimer = setTimeout(() => {
      voiceLoadTimer = null;
      loadVoices();
      notify({ ...speechState, state: speechState.state === "idle" ? "voices-ready" : speechState.state });
    }, 1500);
  }
  if (observedSynthesis === currentSynthesis) return;
  observedSynthesis = currentSynthesis;
  currentSynthesis.addEventListener?.("voiceschanged", () => {
    loadVoices();
    notify({ ...speechState, state: speechState.state === "idle" ? "voices-ready" : speechState.state });
  });
}

export function speechStatus() {
  const currentSynthesis = synthesis();
  if (!currentSynthesis || typeof SpeechSynthesisUtterance === "undefined") return "unsupported";
  const available = voices.length ? voices : loadVoices();
  if (!available.length) return voiceLoadTimer ? "loading" : "no-arabic-voice";
  return available.some(isArabicVoice) ? "ready" : "no-arabic-voice";
}

export function subscribeSpeechStatus(subscriber) {
  subscribers.add(subscriber);
  subscriber(speechState);
  return () => subscribers.delete(subscriber);
}

export function getSpeechState() {
  return speechState;
}

export function stopSpeaking() {
  const currentSynthesis = synthesis();
  if (activeJob) {
    const job = activeJob;
    activeJob = null;
    job.finish({ ok: false, error: "stopped", message: "تم إيقاف الصوت." }, false);
  }
  currentSynthesis?.cancel();
  notify({ state: "stopped", text: "", message: "تم إيقاف الصوت." });
}

export function speak(text, { rate = 0.95, pitch = 1, volume = 1, voiceGender = "auto" } = {}) {
  const clean = String(text || "").trim();
  const currentSynthesis = synthesis();
  if (!clean) return reportFailure("empty", clean, "لا توجد جملة لنطقها.");
  if (!currentSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
    return reportFailure("unsupported", clean, "هذا المتصفح لا يدعم النطق الصوتي. جرّب Chrome أو Safari حديثًا.");
  }

  if (activeJob) {
    const previous = activeJob;
    activeJob = null;
    previous.finish({ ok: false, error: "interrupted", message: "استُبدل النطق بجملة أخرى." }, false);
  }
  currentSynthesis.cancel();
  const id = ++nextJobId;
  loadVoices();
  const voice = chooseVoice(voiceGender);
  if (!voice) {
    return reportFailure(
      "arabic_voice_missing",
      clean,
      "لا يوجد صوت عربي مثبت على هذا الجهاز. لم يُشغّل صوتًا غير عربي؛ ثبّت صوتًا عربيًا من إعدادات تحويل النص إلى كلام ثم حدّث الصفحة.",
    );
  }
  const requestedGenderAvailable = voiceGender === "auto" || voices.some((item) => isArabicVoice(item) && genderMatches(item, voiceGender));
  let utterance;
  try {
    utterance = new SpeechSynthesisUtterance(clean);
  } catch {
    return reportFailure("utterance_failed", clean, "تعذّر تجهيز الجملة للنطق على هذا الجهاز.");
  }

  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang || "ar-EG";
  utterance.rate = Math.min(1.4, Math.max(0.6, Number(rate) || 0.95));
  utterance.pitch = Math.min(2, Math.max(0, Number(pitch) || 1));
  utterance.volume = Math.min(1, Math.max(0, Number(volume) || 0));

  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    let startTimer;
    let endTimer;
    const finish = (result, updateState = true) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
      if (activeJob?.id === id) activeJob = null;
      if (updateState && id === nextJobId) {
        notify({
          state: result.ok ? "finished" : result.error === "stopped" ? "stopped" : "error",
          text: clean,
          message: result.message,
        });
        if (!result.ok && result.error !== "stopped" && subscribers.size === 0) toast.error(result.message);
      }
      resolve(result);
    };
    activeJob = { id, finish };

    utterance.onstart = () => {
      if (settled || id !== nextJobId) return;
      started = true;
      clearTimeout(startTimer);
      notify({ state: "speaking", text: clean, message: "جارٍ نطق الجملة..." });
      const expectedMs = Math.max(15000, (clean.length / (8 * utterance.rate)) * 1000 + 15000);
      endTimer = setTimeout(() => {
        finish({ ok: false, error: "timeout", message: "توقف محرك النطق قبل تأكيد انتهاء الجملة." });
        currentSynthesis.cancel();
      }, expectedMs);
    };
    utterance.onend = () => {
      if (!started) return;
      const message = !requestedGenderAvailable
          ? "انتهى النطق بالصوت العربي المتاح؛ الصوت المحدد غير متوفر على هذا الجهاز."
          : "انتهى نطق الجملة.";
      finish({ ok: true, message });
    };
    utterance.onerror = (event) => {
      const error = event.error || "speech_error";
      const message = error === "not-allowed"
        ? "المتصفح منع الصوت. تحقّق من إعدادات المتصفح ثم حاول مرة أخرى."
        : error === "language-unavailable" || error === "voice-unavailable"
          ? "لا يوجد صوت عربي متاح على هذا الجهاز. ثبّت صوتًا عربيًا من إعدادات النظام."
          : error === "interrupted" || error === "canceled"
            ? "تم إيقاف النطق."
            : "تعذّر تشغيل الصوت. تحقّق من إعدادات الصوت في الجهاز.";
      finish({ ok: false, error, message });
    };

    startTimer = setTimeout(() => {
      if (!started) finish({ ok: false, error: "start_timeout", message: "لم يبدأ محرك النطق. تحقّق من إعدادات الصوت في الجهاز والمتصفح ثم حاول مرة أخرى." });
    }, 10000);

    try {
      currentSynthesis.speak(utterance);
    } catch {
      finish({ ok: false, error: "speak_failed", message: "تعذّر بدء النطق. تحقّق من إعدادات الصوت ثم حاول مرة أخرى." });
    }
  });
}

export const say = speak;

export function isSpeechSupported() {
  return speechStatus() !== "unsupported";
}
