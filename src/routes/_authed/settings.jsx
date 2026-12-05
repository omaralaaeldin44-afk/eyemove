import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, ScanFace, Volume2, VolumeX } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceRow, SettingCard, SliderRow, ToggleRow } from "@/components/settings/SettingRows";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/lib/useProfile";
import { primeVoices, say, speechStatus, stopSpeaking, subscribeSpeechStatus } from "@/lib/speak";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "EyeMove — الإعدادات" }] }),
  component: SettingsPage,
});

const MODES = [
  { value: "eye", label: "بالعين" },
  { value: "face", label: "بالوجه" },
  { value: "mixed", label: "مختلط" },
];

const SCALES = [
  { value: "normal", label: "عادي" },
  { value: "large", label: "كبير" },
  { value: "xlarge", label: "كبير جدًا" },
];

const VOICES = [
  { value: "auto", label: "تلقائي" },
  { value: "male", label: "رجل (إن توفر)" },
  { value: "female", label: "امرأة (إن توفر)" },
];

const PHRASE_BUTTON_SIZES = [
  { value: "normal", label: "عادي" },
  { value: "large", label: "كبير" },
  { value: "xlarge", label: "كبير جدًا" },
];

function SettingsPage() {
  const { profile, update } = useProfile();
  const { user, logout } = useAuth();
  const [contact, setContact] = useState({ name: "", phone: "", message: "" });
  const [saved, setSaved] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("loading");

  useEffect(() => {
    primeVoices();
    setVoiceStatus(speechStatus());
    const unsubscribe = subscribeSpeechStatus((state) => {
      setVoiceStatus(speechStatus());
      if (state.message) setSpeechMessage(state.message);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!profile) return;
    setContact({
      name: profile.emergency_contact_name || "",
      phone: profile.emergency_contact_phone || "",
      message: profile.emergency_message || "محتاج مساعدة حالًا",
    });
  }, [profile?.id]);

  const saveContact = async () => {
    await update({
      emergency_contact_name: contact.name,
      emergency_contact_phone: contact.phone,
      emergency_message: contact.message,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testSpeech = async () => {
    setSpeechMessage("جارٍ تجربة الصوت العربي...");
    const result = await say("هذا اختبار للصوت العربي في EyeMove.", {
      rate: profile?.voice_rate ?? 0.9,
      volume: profile?.voice_volume ?? 1,
      voiceGender: profile?.voice_gender ?? "auto",
    });
    setSpeechMessage(result.message);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="الإعدادات" subtitle="اضبط التحكم بما يناسب قدرتك — يُحفظ كل تغيير تلقائيًا." />

      <SettingCard title="وضع التحكم" hint="اختر ما تستطيع استخدامه بسهولة أكبر.">
        <ChoiceRow options={MODES} value={profile?.control_mode} onChange={(value) => update({ control_mode: value })} />
      </SettingCard>

      <SettingCard title="المؤشر وتثبيت النظر">
        <SliderRow
          label="سرعة المؤشر"
          value={profile?.sensitivity ?? 1}
          min={0.5}
          max={2.5}
          step={0.1}
          format={(v) => `${Number(v).toFixed(1)}×`}
          onCommit={(value) => update({ sensitivity: Number(value.toFixed(2)) })}
        />
        <SliderRow
          label="مدة تثبيت النظر"
          value={profile?.dwell_ms ?? 2000}
          min={800}
          max={4000}
          step={100}
          format={(v) => `${(v / 1000).toFixed(1)} ث`}
          onCommit={(value) => update({ dwell_ms: value })}
        />
        <ToggleRow
          label="عكس اتجاه المؤشر"
          hint="فعّله إذا كان المؤشر يتحرك في الاتجاه المعاكس لحركة رأسك."
          checked={profile?.invert_x}
          onChange={(value) => update({ invert_x: value })}
        />
        <ToggleRow
          label="الرمش للضغط (تجريبي)"
          hint="يُنفّذ الزر عند رمش العين. قد يتأثر بالإضاءة — اتركه مغلقًا إن لم يكن دقيقًا."
          checked={profile?.blink_click}
          onChange={(value) => update({ blink_click: value })}
        />
      </SettingCard>

      <SettingCard title="القراءة والصوت">
        <p className="text-sm font-medium">حجم الخط في بطاقات الجمل</p>
        <ChoiceRow options={SCALES} value={profile?.text_scale} onChange={(value) => update({ text_scale: value })} />
        <p className="text-sm font-medium">حجم أزرار الجمل</p>
        <ChoiceRow
          options={PHRASE_BUTTON_SIZES}
          value={profile?.phrase_button_size ?? "large"}
          onChange={(value) => update({ phrase_button_size: value })}
        />
        <p className="text-sm font-medium">نوع الصوت العربي</p>
        <ChoiceRow options={VOICES} value={profile?.voice_gender ?? "auto"} onChange={(value) => update({ voice_gender: value })} />
        <SliderRow
          label="سرعة النطق"
          value={profile?.voice_rate ?? 0.9}
          min={0.6}
          max={1.4}
          step={0.05}
          format={(v) => `${Number(v).toFixed(2)}×`}
          onCommit={(value) => update({ voice_rate: Number(value.toFixed(2)) })}
        />
        <SliderRow
          label="مستوى الصوت"
          value={profile?.voice_volume ?? 1}
          min={0.1}
          max={1}
          step={0.05}
          format={(v) => `${Math.round(Number(v) * 100)}٪`}
          onCommit={(value) => update({ voice_volume: Number(value.toFixed(2)) })}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button className="min-h-14" onClick={testSpeech}>
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            اختبار الصوت
          </Button>
          <Button variant="outline" className="min-h-14" onClick={() => stopSpeaking()}>
            <VolumeX className="h-5 w-5" aria-hidden="true" />
            إيقاف الصوت
          </Button>
        </div>
        {voiceStatus === "no-arabic-voice" && (
          <p className="text-sm leading-relaxed text-destructive" role="alert">
            لا يوجد صوت عربي مثبت على هذا الجهاز. لن يُستخدم صوت بلغة أخرى؛ ثبّت صوتًا عربيًا من إعدادات تحويل النص إلى كلام ثم حدّث الصفحة.
          </p>
        )}
        {voiceStatus === "unsupported" && (
          <p className="text-sm leading-relaxed text-destructive" role="alert">
            هذا المتصفح لا يدعم النطق الصوتي. جرّب Chrome أو Safari حديثًا.
          </p>
        )}
        {speechMessage && voiceStatus !== "unsupported" && voiceStatus !== "no-arabic-voice" && (
          <p className="text-sm leading-relaxed" role="status">{speechMessage}</p>
        )}
      </SettingCard>

      <SettingCard title="جهة اتصال الطوارئ" hint="تظهر في شاشة الطوارئ كزر اتصال سريع.">
        <div>
          <Label htmlFor="e-name">الاسم</Label>
          <Input id="e-name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="مثال: ابني محمد" />
        </div>
        <div>
          <Label htmlFor="e-phone">رقم الهاتف</Label>
          <Input id="e-phone" type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="01xxxxxxxxx" />
        </div>
        <div>
          <Label htmlFor="e-msg">نص رسالة الاستغاثة</Label>
          <Textarea id="e-msg" value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} rows={2} />
        </div>
        <Button className="w-full" onClick={saveContact}>
          {saved ? "تم الحفظ ✓" : "حفظ بيانات الطوارئ"}
        </Button>
      </SettingCard>

      <Link to="/calibration" className="tile-surface flex items-center gap-3 p-4">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-primary">
          <ScanFace className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold">إعادة المعايرة</span>
          <span className="block text-xs text-muted-foreground">
            {profile?.calibrated ? "مُعاير — أعد المعايرة إن تغيّر وضع الجلوس" : "لم تُجرِ المعايرة بعد"}
          </span>
        </span>
      </Link>

      <div className="pt-2">
        <p className="mb-2 px-1 text-xs text-muted-foreground">{user?.email}</p>
        <Button variant="outline" className="w-full" onClick={() => logout()}>
          <LogOut className="me-2 h-4 w-4" aria-hidden="true" />
          تسجيل الخروج
        </Button>
      </div>
    </div>
  );
}