import { toast } from "sonner";

// النطق العربي في EyeMove له مصدران، ويُجرَّب الثاني تلقائيًا إذا فشل الأول:
// 1) تسجيلات عربية جاهزة (public/speech/ar) لكل جملة ثابتة في التطبيق: تعمل على أي هاتف أو كمبيوتر
//    حتى لو لم يكن عليه صوت عربي مثبت. صوت امرأة (ar-EG).
// 2) صوت النظام العربي عبر speechSynthesis: لأي نص يُكتب بحرية، ولصوت الرجل إذا كان مثبتًا على الجهاز.
// لا يُرسل نص الجمل إلى أي خدمة خارجية، ولا يُستخدم صوت بلغة غير العربية.

const CLIP_BASE = "/speech/ar/";
const CLIP_START_TIMEOUT_MS = 12000;
const CLIP_PLAY_TIMEOUT_MS = 30000;

let voices = [];
let observedSynthesis = null;
let voiceLoadTimer = null;
let activeJob = null;
let nextJobId = 0;
let lastRequest = null;
const subscribers = new Set();
let speechState = { state: "idle", text: "", message: "" };

let clipMap = null;
let clipTexts = [];
let clipMapPromise = null;
let audioEl = null;
let silentUrl = null;
let unlockInstalled = false;
let audioUnlocked = false;
let unlockInFlight = false;
let synthUnlocked = false;

function synthesis() {
  return typeof window !== "undefined" && window.speechSynthesis ? window.speechSynthesis : null;
}

function normalize(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function notify(nextState) {
  speechState = nextState;
  subscribers.forEach((subscriber) => subscriber(speechState));
}

function fail(error, message) {
  return { ok: false, error, message };
}

// ---------- التسجيلات العربية الجاهزة ----------

function loadClipMap() {
  if (clipMap) return Promise.resolve(clipMap);
  if (!clipMapPromise) {
    clipMapPromise = import("./speech-clips.json")
      .then((mod) => {
        const data = mod.default || mod;
        clipMap = new Map(Object.entries(data.clips || {}));
        clipTexts = [...clipMap.keys()].sort((a, b) => b.length - a.length);
        notify({ ...speechState });
        return clipMap;
      })
      .catch((error) => {
        clipMapPromise = null;
        throw error;
      });
  }
  return clipMapPromise;
}

// يعيد روابط ملفات الصوت للنص: ملف واحد لجملة محفوظة، أو عدة ملفات متتالية لجملة
// مركّبة من جمل محفوظة (مثل شريط الجملة). يعيد null إذا كان في النص جزء غير مسجّل.
function clipUrlsFor(text) {
  if (!clipMap) return null;
  const exact = clipMap.get(text);
  if (exact) return [CLIP_BASE + exact];
  const urls = [];
  let rest = text;
  while (rest) {
    const match = clipTexts.find((candidate) => rest.startsWith(candidate) && (rest.length === candidate.length || rest[candidate.length] === " "));
    if (!match) return null;
    urls.push(CLIP_BASE + clipMap.get(match));
    rest = rest.slice(match.length).trimStart();
  }
  return urls.length ? urls : null;
}

export function hasRecordedClip(text) {
  return Boolean(clipUrlsFor(normalize(text)));
}

function audioElement() {
  if (typeof window === "undefined" || typeof window.Audio === "undefined") return null;
  if (!audioEl) {
    audioEl = new window.Audio();
    audioEl.preload = "auto";
    audioEl.setAttribute("playsinline", "");
  }
  return audioEl;
}

// ملف WAV صامت قصير جدًا لفتح الصوت على الهواتف عند أول لمسة.
function silentWav() {
  if (silentUrl) return silentUrl;
  const samples = 800;
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);
  const write = (offset, text) => [...text].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, "data");
  view.setUint32(40, samples, true);
  for (let index = 0; index < samples; index += 1) view.setUint8(44 + index, 128);
  silentUrl = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  return silentUrl;
}

// الهواتف (خصوصًا iPhone) لا تسمح بالصوت قبل أول لمسة من المستخدم. بعد فتح الصوت مرة واحدة
// يستطيع الاختيار بحركة الرأس أو بتثبيت النظر نطق الجمل تلقائيًا.
// تُعتبر الأصوات مفتوحة فقط بعد نجاح التشغيل فعلًا، وتبقى المحاولة عند كل لمسة حتى تنجح.
export function unlockAudio() {
  const el = audioElement();
  if (el && !audioUnlocked && !unlockInFlight && !activeJob) {
    unlockInFlight = true;
    el.src = silentWav();
    const played = el.play();
    if (played?.then) {
      played
        .then(() => {
          audioUnlocked = true;
        })
        .catch(() => {})
        .finally(() => {
          unlockInFlight = false;
        });
    } else {
      unlockInFlight = false;
    }
  }
  const currentSynthesis = synthesis();
  if (!synthUnlocked && currentSynthesis && !currentSynthesis.speaking && typeof SpeechSynthesisUtterance !== "undefined") {
    try {
      const utterance = new SpeechSynthesisUtterance(" ");
      utterance.volume = 0;
      currentSynthesis.speak(utterance);
      synthUnlocked = true;
    } catch {
      // فتح الصوت محاولة فقط؛ النطق الحقيقي يعرض الخطأ إن حدث.
    }
  }
}

// touchend و click و keydown أحداث يعتبرها iPhone وAndroid لمسة حقيقية تسمح بالصوت؛
// pointerdown بالإصبع لا يكفي.
const UNLOCK_EVENTS = ["touchend", "click", "keydown", "mousedown"];

function installUnlock() {
  if (unlockInstalled || typeof document === "undefined") return;
  unlockInstalled = true;
  const handler = () => {
    if (audioUnlocked && synthUnlocked) {
      UNLOCK_EVENTS.forEach((type) => document.removeEventListener(type, handler, true));
      return;
    }
    unlockAudio();
  };
  UNLOCK_EVENTS.forEach((type) => document.addEventListener(type, handler, { capture: true, passive: true }));
}

function playClips(urls, { rate, volume }, job) {
  const el = audioElement();
  if (!el) return Promise.resolve(fail("audio_unsupported", "هذا المتصفح لا يستطيع تشغيل ملفات الصوت."));
  return new Promise((resolve) => {
    let index = 0;
    let settled = false;
    let timer;
    const detach = () => {
      clearTimeout(timer);
      el.onended = null;
      el.onerror = null;
      el.onplaying = null;
    };
    const done = (result) => {
      if (settled) return;
      settled = true;
      detach();
      resolve(result);
    };
    job.cancelEngine = (result) => {
      el.pause();
      done(result);
    };
    const playNext = () => {
      if (settled) return;
      if (index >= urls.length) {
        done({ ok: true });
        return;
      }
      el.src = urls[index];
      index += 1;
      el.defaultPlaybackRate = rate;
      el.playbackRate = rate;
      el.volume = volume;
      clearTimeout(timer);
      timer = setTimeout(() => {
        el.pause();
        done(fail("clip_timeout", "تأخر تحميل ملف الصوت. تحقّق من الاتصال بالإنترنت."));
      }, CLIP_START_TIMEOUT_MS);
      el.onplaying = () => {
        audioUnlocked = true;
        clearTimeout(timer);
        job.onStart();
        timer = setTimeout(() => {
          el.pause();
          done(fail("clip_timeout", "توقف تشغيل ملف الصوت قبل انتهاء الجملة."));
        }, CLIP_PLAY_TIMEOUT_MS);
      };
      el.onended = playNext;
      el.onerror = () => done(fail("clip_failed", "تعذّر تحميل ملف الصوت. تحقّق من الاتصال بالإنترنت."));
      const played = el.play();
      played?.catch?.((error) => {
        if (error?.name === "AbortError") return;
        if (error?.name === "NotAllowedError") {
          audioUnlocked = false;
          done(fail("not-allowed", "المتصفح يمنع الصوت حتى تلمس الشاشة مرة واحدة. المس الشاشة أو اضغط «تفعيل واختبار الصوت»، وبعدها يعمل النطق تلقائيًا مع حركة الرأس."));
          return;
        }
        done(fail("clip_failed", "تعذّر تشغيل ملف الصوت على هذا الجهاز."));
      });
    };
    playNext();
  });
}

// ---------- صوت النظام العربي ----------

function isArabicVoice(voice) {
  return /^ar(?:[-_]|$)/i.test(voice.lang || "") || /arabic|العربية/i.test(voice.name || "");
}

// المتصفحات لا تذكر جنس الصوت غالبًا، فيُستدل عليه من اسم الصوت (بالعربية أو اللاتينية).
const FEMALE_NAMES = /female|woman|hoda|salma|zariyah|laila|layla|amina|mariam|maryam|hala|sana|noura|fatima|rana|iman|mouna|aysha|amal|amany|reem|هدى|سلمى|زارية|ليلى|أمينة|مريم|سناء|نورا|فاطمة|رنا|إيمان|منى|عائشة|أمل|أماني|ريم/i;
const MALE_NAMES = /(?:^|[^e])male|\bman\b|maged|majed|naayf|tarik|hamed|shakir|hamdan|\bali\b|ismael|bassel|taim|fahed|rami|ahmad|ahmed|jamal|abdullah|moaz|laith|hedi|saleh|omar|ماجد|نايف|طارق|حامد|شاكر|حمدان|علي|إسماعيل|باسل|تيم|فهد|رامي|أحمد|جمال|عبدالله|معاذ|ليث|هادي|صالح|عمر/i;

function genderMatches(voice, gender) {
  const declaredGender = String(voice.gender || "").toLowerCase();
  const name = `${voice.name || ""} ${voice.voiceURI || ""}`;
  if (gender === "female") return declaredGender === "female" || FEMALE_NAMES.test(name);
  if (gender === "male") return declaredGender === "male" || (MALE_NAMES.test(name) && !FEMALE_NAMES.test(name));
  return false;
}

// الأصوات المثبتة على الجهاز أولًا؛ الأصوات عبر الإنترنت (مثل أصوات Edge الطبيعية) تُستخدم فقط
// إذا لم يوجد صوت محلي بالجنس المطلوب.
function arabicVoices() {
  loadVoices();
  const arabic = voices.filter(isArabicVoice);
  return [...arabic.filter((voice) => voice.localService !== false), ...arabic.filter((voice) => voice.localService === false)];
}

function chooseVoice(gender = "auto") {
  const arabic = arabicVoices();
  const preferred = arabic.find((voice) => /^ar[-_]eg$/i.test(voice.lang || ""))
    || arabic.find((voice) => /^ar[-_]sa$/i.test(voice.lang || ""))
    || arabic[0]
    || null;
  if (gender !== "auto") {
    return arabic.find((voice) => genderMatches(voice, gender)) || preferred;
  }
  return preferred;
}

function speakWithDevice(text, voice, { rate, pitch, volume }, job) {
  const currentSynthesis = synthesis();
  if (!currentSynthesis || typeof SpeechSynthesisUtterance === "undefined" || !voice) {
    return Promise.resolve(fail("arabic_voice_missing", "لا يوجد صوت عربي مثبت على هذا الجهاز."));
  }
  let utterance;
  try {
    utterance = new SpeechSynthesisUtterance(text);
  } catch {
    return Promise.resolve(fail("utterance_failed", "تعذّر تجهيز الجملة للنطق على هذا الجهاز."));
  }
  utterance.voice = voice;
  utterance.lang = voice.lang || "ar-EG";
  utterance.rate = rate;
  utterance.pitch = pitch;
  utterance.volume = volume;

  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    let startTimer;
    let endTimer;
    const done = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimer);
      clearTimeout(endTimer);
      resolve(result);
    };
    job.cancelEngine = (result) => {
      currentSynthesis.cancel();
      done(result);
    };
    utterance.onstart = () => {
      if (settled) return;
      started = true;
      clearTimeout(startTimer);
      job.onStart();
      const expectedMs = Math.max(15000, (text.length / (8 * rate)) * 1000 + 15000);
      endTimer = setTimeout(() => {
        currentSynthesis.cancel();
        done(fail("timeout", "توقف محرك النطق قبل تأكيد انتهاء الجملة."));
      }, expectedMs);
    };
    utterance.onend = () => {
      done(started ? { ok: true } : fail("start_timeout", "لم يبدأ محرك النطق في الجهاز."));
    };
    utterance.onerror = (event) => {
      const error = event.error || "speech_error";
      const message = error === "not-allowed"
        ? "المتصفح منع الصوت حتى تلمس الشاشة مرة واحدة. المس الشاشة أو اضغط «تفعيل واختبار الصوت»، وبعدها يعمل النطق تلقائيًا مع حركة الرأس."
        : error === "language-unavailable" || error === "voice-unavailable"
          ? "الصوت العربي في الجهاز غير متاح الآن."
          : error === "interrupted" || error === "canceled"
            ? "تم إيقاف النطق."
            : "تعذّر تشغيل صوت الجهاز.";
      done(fail(error, message));
    };
    startTimer = setTimeout(() => {
      if (!started) {
        currentSynthesis.cancel();
        done(fail("start_timeout", "لم يبدأ محرك النطق في الجهاز."));
      }
    }, 8000);
    try {
      currentSynthesis.cancel();
      currentSynthesis.speak(utterance);
    } catch {
      done(fail("speak_failed", "تعذّر بدء صوت الجهاز."));
    }
  });
}

// ---------- الواجهة العامة ----------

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
  installUnlock();
  loadClipMap().catch(() => {});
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

// "ready": صوت عربي في الجهاز + التسجيلات (كل النصوص تُنطق).
// "recorded-only": لا صوت عربي في الجهاز؛ الجمل الجاهزة تُنطق بالتسجيلات، والنص الحر لا يُنطق.
// "loading": ما زالت أصوات الجهاز تُحمَّل.
export function speechStatus() {
  if (typeof window === "undefined") return "loading";
  const currentSynthesis = synthesis();
  if (!currentSynthesis || typeof SpeechSynthesisUtterance === "undefined") return "recorded-only";
  const available = voices.length ? voices : loadVoices();
  if (!available.length && voiceLoadTimer) return "loading";
  return available.some(isArabicVoice) ? "ready" : "recorded-only";
}

export function availableVoiceGenders() {
  const arabic = typeof window === "undefined" ? [] : arabicVoices();
  return {
    female: true,
    male: arabic.some((voice) => genderMatches(voice, "male")),
  };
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
  if (activeJob) {
    const job = activeJob;
    activeJob = null;
    job.cancel(fail("stopped", "تم إيقاف الصوت."));
  }
  synthesis()?.cancel();
  audioEl?.pause();
  notify({ state: "stopped", text: "", message: "تم إيقاف الصوت." });
}

export function canReplay() {
  return Boolean(lastRequest);
}

export function replayLastSpeech() {
  if (!lastRequest) return Promise.resolve(fail("empty", "لا توجد جملة سابقة لإعادة نطقها."));
  return speak(lastRequest.text, lastRequest.options);
}

export function speak(text, options = {}) {
  const clean = normalize(text);
  if (!clean) {
    const message = "لا توجد جملة لنطقها.";
    notify({ state: "error", text: clean, message });
    if (!subscribers.size) toast.error(message);
    return Promise.resolve(fail("empty", message));
  }
  const settings = {
    rate: Math.min(1.4, Math.max(0.6, Number(options.rate) || 0.95)),
    pitch: Math.min(2, Math.max(0, Number(options.pitch) || 1)),
    volume: Math.min(1, Math.max(0.05, Number(options.volume ?? 1) || 1)),
    voiceGender: ["male", "female"].includes(options.voiceGender) ? options.voiceGender : "auto",
  };
  lastRequest = { text: clean, options };

  if (activeJob) {
    const previous = activeJob;
    activeJob = null;
    previous.cancel(fail("interrupted", "استُبدل النطق بجملة أخرى."));
  }
  synthesis()?.cancel();
  audioEl?.pause();

  const id = ++nextJobId;
  const isCurrent = () => id === nextJobId;
  const job = {
    id,
    cancelEngine: null,
    cancelled: null,
    onStart: () => {
      if (isCurrent()) notify({ state: "speaking", text: clean, message: "جارٍ نطق الجملة..." });
    },
    cancel(result) {
      job.cancelled = result;
      job.cancelEngine?.(result);
    },
  };
  activeJob = job;
  notify({ state: "preparing", text: clean, message: "جارٍ تجهيز النطق..." });

  const run = async () => {
    if (!clipMap) {
      try {
        await loadClipMap();
      } catch {
        // بدون خريطة التسجيلات يبقى صوت الجهاز متاحًا.
      }
    }
    if (job.cancelled) return job.cancelled;

    const clips = clipUrlsFor(clean);
    const deviceVoice = chooseVoice(settings.voiceGender);
    const deviceHasGender = deviceVoice && settings.voiceGender !== "auto" && genderMatches(deviceVoice, settings.voiceGender);

    const attempts = [];
    const recorded = clips && { name: "recorded", voice: "recorded ar-EG female", gender: "female", run: () => playClips(clips, settings, job) };
    const device = deviceVoice && { name: "device", voice: deviceVoice.name, gender: deviceHasGender ? settings.voiceGender : null, run: () => speakWithDevice(clean, deviceVoice, settings, job) };
    if (settings.voiceGender === "male" && deviceHasGender) attempts.push(device, recorded);
    else attempts.push(recorded, device);
    const plan = attempts.filter(Boolean);

    if (!plan.length) {
      return fail(
        "not_recorded",
        "هذا النص ليس من الجمل الجاهزة، ولا يوجد صوت عربي مثبت على هذا الجهاز لنطقه. اختر جملة جاهزة (كلها مسجّلة بصوت عربي)، أو ثبّت صوتًا عربيًا من إعدادات تحويل النص إلى كلام ثم حدّث الصفحة.",
      );
    }

    let lastFailure = null;
    for (const attempt of plan) {
      if (job.cancelled) return job.cancelled;
      job.cancelEngine = null;
      const result = await attempt.run();
      if (job.cancelled) return job.cancelled;
      if (result.ok) {
        const wanted = settings.voiceGender;
        const gotWanted = wanted === "auto" || attempt.gender === wanted;
        const message = gotWanted
          ? "انتهى نطق الجملة."
          : wanted === "male"
            ? "انتهى النطق بصوت امرأة؛ لا يوجد صوت رجل عربي مثبت على هذا الجهاز."
            : "انتهى النطق بالصوت العربي المتاح.";
        return { ok: true, engine: attempt.name, voice: attempt.voice, message };
      }
      lastFailure = result;
      if (result.error === "not-allowed") break;
    }
    return lastFailure;
  };

  return run().then((result) => {
    if (activeJob === job) activeJob = null;
    if (isCurrent()) {
      const state = result.ok ? "finished" : result.error === "stopped" ? "stopped" : result.error === "interrupted" ? speechState.state : "error";
      notify({ state, text: clean, message: result.message });
      if (!result.ok && !["stopped", "interrupted"].includes(result.error) && subscribers.size === 0) toast.error(result.message);
    }
    return result;
  });
}

export const say = speak;

export function isSpeechSupported() {
  return true;
}
