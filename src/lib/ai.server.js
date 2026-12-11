import { GoogleGenAI } from "@google/genai";
import { serverEnv } from "./env.server.js";

const SYSTEM_PROMPT = [
  "أنت مساعد EyeMove للتواصل مع أشخاص لديهم صعوبات حركية.",
  "أجب بالعربية الواضحة وبجمل قصيرة ولطيفة، ولا تفترض أن المستخدم يستطيع الكتابة أو الحركة.",
  "لا تشخّص الأمراض ولا تستبدل الطبيب. عند ذكر ألم شديد أو خطر عاجل، اطلب منه إبلاغ مقدم الرعاية أو خدمات الطوارئ المحلية فورًا.",
  "لا تدّعِ تنفيذ اتصال أو إجراء خارج المحادثة.",
].join(" ");

export async function generateArabicReply(messages) {
  const apiKey = serverEnv.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error("محادثة الذكاء الاصطناعي غير مهيأة. أضف GEMINI_API_KEY إلى إعدادات الخادم.");
    error.code = "AI_NOT_CONFIGURED";
    throw error;
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: serverEnv.GEMINI_MODEL || "gemini-2.5-flash",
    contents: messages.map(({ role, content }) => ({
      role: role === "assistant" ? "model" : "user",
      parts: [{ text: content }],
    })),
    config: {
      systemInstruction: SYSTEM_PROMPT,
      maxOutputTokens: 700,
      temperature: 0.6,
    },
  });
  return response.text?.trim() || "";
}
