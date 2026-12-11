import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Keyboard, Send, Volume2, VolumeX } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { LetterKeyboard } from "@/components/communicate/LetterKeyboard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/lib/useProfile";
import { say, stopSpeaking } from "@/lib/speak";

export const Route = createFileRoute("/_authed/ai-assistant")({
  head: () => ({ meta: [{ title: "EyeMove — المساعد الذكي" }] }),
  component: AiAssistantPage,
});

const STARTERS = [
  "ساعدني في كتابة رسالة لعائلتي",
  "اقترح لي نشاطًا هادئًا",
  "أخبرني بمعلومة لطيفة عن الحيوانات",
  "كيف أطلب المساعدة بطريقة واضحة؟",
];

function AiAssistantPage() {
  const { isAuthenticated } = useAuth();
  const { profile } = useProfile();
  const [messages, setMessages] = useState([
    { role: "assistant", content: "أهلًا بك. اختر سؤالًا جاهزًا أو اكتب ما تريد، وسأجيبك بالعربية." },
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [error, setError] = useState("");
  const [speechMessage, setSpeechMessage] = useState("");

  const speakAnswer = async (text) => {
    const result = await say(text, {
      rate: profile?.voice_rate ?? 0.9,
      volume: profile?.voice_volume ?? 1,
      voiceGender: profile?.voice_gender ?? "auto",
    });
    setSpeechMessage(result.message);
  };

  const send = async (value = draft) => {
    if (!isAuthenticated) {
      setError("المساعد الذكي غير متاح في وضع الاستخدام كضيف.");
      return;
    }
    const content = value.trim();
    if (!content || loading) return;
    if (content.length > 500) {
      setError("اختصر السؤال إلى 500 حرف أو أقل.");
      return;
    }

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "تعذّر الوصول إلى المساعد.");
      if (typeof data?.reply !== "string" || !data.reply.trim()) throw new Error("وصل رد فارغ من المساعد.");
      const updated = [...nextMessages, { role: "assistant", content: data.reply }];
      setMessages(updated);
      await speakAnswer(data.reply);
    } catch (requestError) {
      setError(requestError.message || "تعذّر الاتصال بالمساعد. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="تحدث مع الذكاء الاصطناعي" subtitle="اسأل أو كوّن سؤالًا بلوحة الحروف. الإجابات تُعرض وتُنطق بالعربية." />

      <section className="tile-surface flex items-start gap-3 p-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Bot className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">
          يستخدم المساعد خدمة الذكاء الاصطناعي الخاصة بالتطبيق، وتُستهلك أرصدة التطبيق عند إرسال السؤال. لا ترسل معلومات خاصة أو كلمات مرور.
        </p>
      </section>

      <section className="space-y-3" aria-label="المحادثة" aria-live="polite">
        {messages.map((message, index) => (
          <article
            key={`${message.role}-${index}`}
            className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "assistant" ? "me-auto border border-border bg-card" : "ms-auto bg-primary text-primary-foreground"}`}
          >
            <p className="mb-1 text-[0.68rem] font-semibold opacity-75">
              {message.role === "assistant" ? "مساعد EyeMove" : "أنت"}
            </p>
            <p>{message.content}</p>
            {message.role === "assistant" && (
              <div className="mt-3 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10"
                  onClick={() => void speakAnswer(message.content)}
                  aria-label="إعادة نطق الإجابة"
                >
                  <Volume2 className="me-2 h-4 w-4" aria-hidden="true" />
                  إعادة النطق
                </Button>
                <Button type="button" variant="outline" className="min-h-10" onClick={stopSpeaking} aria-label="إيقاف الصوت">
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </article>
        ))}
        {loading && (
          <p role="status" className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            يفكر المساعد الآن...
          </p>
        )}
      </section>

      {speechMessage && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{speechMessage}</p>}
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">أسئلة جاهزة للبدء</h2>
        <div className="grid gap-2">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              disabled={loading}
              onClick={() => void send(starter)}
              className="min-h-12 rounded-xl border border-border bg-card px-3 py-2 text-start text-sm font-medium disabled:opacity-60"
            >
              {starter}
            </button>
          ))}
        </div>
      </section>

      <section className="tile-surface space-y-3 p-3">
        <Textarea
          value={draft}
          maxLength={500}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="اكتب سؤالك أو استخدم لوحة الحروف..."
          aria-label="اكتب سؤالك للمساعد"
          rows={3}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            className="min-h-12"
            disabled={loading || !draft.trim()}
            onClick={() => void send()}
          >
            <Send className="me-2 h-4 w-4" aria-hidden="true" />
            إرسال السؤال
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-12"
            aria-pressed={keyboardOpen}
            onClick={() => setKeyboardOpen((open) => !open)}
          >
            <Keyboard className="me-2 h-4 w-4" aria-hidden="true" />
            {keyboardOpen ? "إخفاء الحروف" : "لوحة الحروف"}
          </Button>
        </div>
        <p className="text-end text-xs text-muted-foreground">{draft.length}/500</p>
        {keyboardOpen && (
          <LetterKeyboard
            onLetter={(letter) => setDraft((current) => current.length < 500 ? current + letter : current)}
            onBackspace={() => setDraft((current) => current.slice(0, -1))}
          />
        )}
      </section>
    </div>
  );
}
