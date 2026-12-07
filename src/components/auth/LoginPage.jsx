import { Lock, LogIn, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";
import { continueMfa } from "@/lib/authMfa";

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  // بعد الدخول بالبريد نفتح لوحة التحكم نفسها، لا صفحة رئيسية أخرى.
  const resolved = safeReturnTo();
  const returnTo = resolved === "/" ? "/app" : resolved;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("authError");
    const messages = {
      google_not_configured: "تسجيل Google غير مُعدّ بعد. يحتاج إعداد بيانات OAuth الخاصة بالتطبيق.",
      google_client_id_missing: "لم يتم تحميل Google Client ID في إعدادات السيرفر.",
      google_client_secret_missing: "لم يتم تحميل Google Client Secret في إعدادات السيرفر. راجع ملف .env وأعد تشغيل السيرفر.",
      google_cancelled: "تم إلغاء تسجيل الدخول عبر Google.",
      google_state_invalid: "تعذّر التحقق من محاولة تسجيل الدخول. حاول مرة أخرى.",
      google_credentials_invalid: "رفض Google بيانات العميل. تحقّق من Client ID وClient Secret للعميل نفسه.",
      google_grant_invalid: "رمز التفويض غير صالح أو انتهت صلاحيته. ابدأ تسجيل الدخول من جديد وتحقّق من عنوان الرجوع.",
      google_exchange_failed: "تعذّر إكمال التحقق مع Google. تحقّق من إعدادات OAuth ثم حاول مجددًا.",
      google_profile_failed: "تعذّر قراءة حساب Google.",
      google_email_unverified: "يجب استخدام حساب Google ببريد إلكتروني موثّق.",
      database_unavailable: "قاعدة البيانات غير متاحة حاليًا.",
    };
    if (!code) return;
    setError(messages[code] || "تعذّر تسجيل الدخول عبر Google.");
    url.searchParams.delete("authError");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "البريد الإلكتروني أو كلمة المرور غير صحيحة");
        setBusy(false);
        return;
      }
      if (result.mfa_required) {
        continueMfa(result, returnTo);
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة");
      setBusy(false);
    }
  }

  return (
    <AuthLayout icon={LogIn} title="أهلًا بعودتك" subtitle="سجّل الدخول إلى حسابك">
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">البريد الإلكتروني</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">كلمة المرور</Label>
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              نسيت كلمة المرور؟
            </AuthLink>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="جارٍ تسجيل الدخول...">
          تسجيل الدخول
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ليس لديك حساب؟{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          أنشئ حسابًا
        </AuthLink>
      </p>
    </AuthLayout>
  );
}