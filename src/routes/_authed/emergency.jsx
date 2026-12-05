import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, LifeBuoy, MessageSquare, Phone, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { useProfile } from "@/lib/useProfile";
import { useOwned } from "@/lib/useOwned";
import { speak } from "@/lib/speak";

export const Route = createFileRoute("/_authed/emergency")({
  head: () => ({ meta: [{ title: "EyeMove — الطوارئ" }] }),
  component: EmergencyPage,
});

const HOLD_SECONDS = 3;

function formatTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("ar-EG", {
    timeZone: "Africa/Cairo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EmergencyPage() {
  const { profile } = useProfile();
  const { items, create, update } = useOwned("EmergencyAlert", { sort: "-created_date" });
  const [stage, setStage] = useState("idle");
  const [left, setLeft] = useState(HOLD_SECONDS);
  const [current, setCurrent] = useState(null);
  const firedRef = useRef(false);

  const message = profile?.emergency_message || "محتاج مساعدة حالًا";
  const phone = profile?.emergency_contact_phone || "";
  const rate = profile?.voice_rate ?? 0.9;
  const volume = profile?.voice_volume ?? 1;
  const voiceGender = profile?.voice_gender ?? "auto";

  useEffect(() => {
    if (stage !== "arming") return;
    setLeft(HOLD_SECONDS);
    const timer = setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "arming" || left > 0 || firedRef.current) return;
    firedRef.current = true;
    setStage("fired");
    speak(message, { rate, volume, voiceGender });
    create({
      message,
      contact_name: profile?.emergency_contact_name || "",
      contact_phone: phone,
      triggered_at: new Date().toISOString(),
      status: "triggered",
    })
      .then((record) => {
        setCurrent(record);
      })
      .catch(() => {});
  }, [create, left, message, phone, profile?.emergency_contact_name, rate, stage, volume, voiceGender]);

  const cancel = async () => {
    if (current?.id) {
      await update(current.id, { status: "cancelled" });
    }
    firedRef.current = false;
    setCurrent(null);
    setStage("idle");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="الطوارئ"
        subtitle="ثبّت نظرك على الزر أو المسه — يبدأ عدّ تنازلي ثلاث ثوانٍ، ثم يُطلق التنبيه."
      />

      {stage === "idle" && (
        <button
          type="button"
          onClick={() => setStage("arming")}
          className="flex w-full flex-col items-center gap-4 rounded-[1.6rem] bg-destructive px-6 py-10 text-center text-destructive-foreground shadow-[0_30px_60px_-35px_rgba(190,40,30,0.9)] transition-transform active:scale-[0.99]"
        >
          <span className="grid h-20 w-20 place-items-center rounded-full bg-white/15">
            <LifeBuoy className="h-10 w-10" aria-hidden="true" />
          </span>
          <span className="text-2xl font-semibold">أحتاج مساعدة</span>
          <span className="text-sm opacity-85">ثبّت نظرك هنا لثلاث ثوانٍ لإطلاق التنبيه</span>
        </button>
      )}

      {stage === "arming" && (
        <div className="rounded-[1.6rem] border-2 border-destructive/40 bg-destructive/[0.06] px-6 py-10 text-center">
          <p className="text-sm font-medium text-destructive">سيُطلق التنبيه بعد</p>
          <p className="mt-2 font-heading text-6xl font-semibold text-destructive">{left}</p>
          <p className="mt-3 text-sm text-muted-foreground">«{message}»</p>
          <button
            type="button"
            onClick={() => setStage("idle")}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            إلغاء
          </button>
        </div>
      )}

      {stage === "fired" && (
        <div className="rounded-[1.6rem] bg-[#0c2b2b] px-6 py-8 text-center text-[#eafaf7]">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#5eead4] text-[#062a2a]">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-semibold">تمّ إطلاق التنبيه</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#a9cfc9]">
            سُجّل التنبيه في السجل ونُطقت رسالتك بصوت عالٍ. اتصل بجهة الطوارئ الآن بلمسة واحدة.
          </p>
          <div className="mt-5 grid gap-2.5">
            {phone ? (
              <>
                <a
                  href={`tel:${phone}`}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[#5eead4] px-5 py-4 text-sm font-semibold text-[#062a2a]"
                >
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  اتصل بـ {profile?.emergency_contact_name || phone}
                </a>
                <a
                  href={`sms:${phone}?body=${encodeURIComponent(message)}`}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-white/25 px-5 py-3.5 text-sm font-medium"
                >
                  <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />
                  افتح رسالة جاهزة
                </a>
              </>
            ) : (
              <p className="rounded-2xl bg-white/10 px-4 py-3 text-xs leading-relaxed">
                أضف رقم جهة اتصال الطوارئ في الإعدادات ليظهر زر الاتصال هنا.
              </p>
            )}
            <button type="button" onClick={cancel} className="rounded-2xl px-5 py-3 text-xs font-medium text-[#a9cfc9]">
              إلغاء التنبيه والعودة
            </button>
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold">سجل التنبيهات</h2>
        {items.length === 0 ? (
          <p className="rounded-2xl border border-border/60 bg-card/60 px-4 py-4 text-xs text-muted-foreground">
            لا توجد تنبيهات سابقة.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.slice(0, 6).map((alert) => (
              <li key={alert.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3">
                <span className="text-sm font-medium">{alert.message}</span>
                <span className="shrink-0 text-[0.68rem] text-muted-foreground">
                  {alert.status === "cancelled" ? "أُلغي · " : ""}
                  {formatTime(alert.triggered_at || alert.created_date)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}