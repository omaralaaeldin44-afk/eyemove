import { continueWithMfa } from "@/lib/authMfaFlow";

export async function loginWithMfa(email, password) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  return result;
}

export function continueMfa(result, returnTo) {
  continueWithMfa(result, returnTo);
}

export function loginWithGoogle(returnTo) {
  window.location.assign(`/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`);
}
