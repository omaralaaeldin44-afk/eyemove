// كل نص ثابت في التطبيق يجب أن يكون له ملف صوت عربي مسجّل مسبقًا في public/speech/ar.
// يقرأ هذا الملفَّ سكربتُ scripts/generate-speech-clips.js، لذلك يستخدم مسارات نسبية فقط.
import { PHRASE_LIBRARY } from "./phrase-library.js";
import { DEFAULT_PROFILE, MEDICAL_PHRASES, QUICK_PHRASES } from "./defaults.js";
import { allComposedSentences } from "./phrase-combinations.js";

// عبارات يستخدمها التطبيق نفسه (اختبار الصوت، لوحة التحكم، المعايرة).
export const SPEECH_PROMPTS = {
  test: "هذا اختبار للصوت العربي.",
  communicateTest: "أريد أن أشرب الماء.",
  iAmHere: "أنا هنا",
  calibrationDirections: [
    "حرّك رأسك إلى اليمين ببطء",
    "حرّك رأسك إلى اليسار ببطء",
    "حرّك رأسك إلى أعلى ببطء",
    "حرّك رأسك إلى أسفل ببطء",
  ],
  calibrationReturn: "اقترب برأسك من الوسط ببطء",
  calibrationComplete: "تمّت المعايرة بنجاح.",
};

export function normalizeSpeechText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

export function collectClipTexts() {
  const texts = [
    ...PHRASE_LIBRARY.map((phrase) => phrase.text),
    ...QUICK_PHRASES,
    ...MEDICAL_PHRASES,
    ...allComposedSentences(),
    DEFAULT_PROFILE.emergency_message,
    SPEECH_PROMPTS.test,
    SPEECH_PROMPTS.communicateTest,
    SPEECH_PROMPTS.iAmHere,
    ...SPEECH_PROMPTS.calibrationDirections,
    SPEECH_PROMPTS.calibrationReturn,
    SPEECH_PROMPTS.calibrationComplete,
  ];
  return [...new Set(texts.map(normalizeSpeechText).filter(Boolean))];
}
