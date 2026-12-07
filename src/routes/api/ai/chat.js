import { createFileRoute } from "@tanstack/react-router";
import { generateArabicReply } from "@/lib/ai.server";
import { getDb, getSessionUser } from "@/lib/auth.server";

function readMessages(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) return null;
  const messages = [];
  let totalLength = 0;
  for (const item of value) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") return null;
    const content = item.content.trim();
    if (!content || content.length > 500) return null;
    totalLength += content.length;
    if (totalLength > 4000) return null;
    messages.push({ role: item.role, content });
  }
  return messages.at(-1)?.role === "user" ? messages : null;
}

export const Route = createFileRoute("/api/ai/chat")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول لاستخدام المساعد" }, { status: 401 });

        const body = await request.json().catch(() => null);
        const messages = readMessages(body?.messages);
        if (!messages) return Response.json({ error: "المحادثة غير صالحة أو تجاوزت الحد المسموح" }, { status: 400 });

        let reply;
        try {
          reply = await generateArabicReply(messages);
        } catch (error) {
          if (error?.code === "AI_NOT_CONFIGURED") {
            return Response.json({ error: error.message }, { status: 503 });
          }
          console.error("EyeMove AI request failed:", error);
          return Response.json({ error: "تعذّر الاتصال بمساعد الذكاء الاصطناعي. حاول مرة أخرى لاحقًا." }, { status: 502 });
        }
        if (!reply) {
          return Response.json({ error: "لم يصل رد نصي من المساعد. حاول مرة أخرى." }, { status: 502 });
        }
        return Response.json({ reply });
      },
    },
  },
});
