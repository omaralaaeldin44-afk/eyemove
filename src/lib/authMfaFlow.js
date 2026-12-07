const CHALLENGE_KEY = "eyemove_mfa_challenge";

export class MfaError extends Error {
  constructor(message, status, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
  get mustSignInAgain() {
    return this.status === 401;
  }
}

async function request(action, { body = {}, token } = {}) {
  const response = await fetch("/api/auth/mfa", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action, ...body }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new MfaError(
      typeof result.error === "string" ? result.error : "تعذّر إكمال التحقق. حاول مرة أخرى.",
      response.status,
      Number(response.headers.get("Retry-After")) || null,
    );
  }
  return result;
}

export function mfaSession(challenge) {
  let credential = challenge.mfa_management_token || challenge.mfa_session_token;
  const call = async (action, body) => {
    const result = await request(action, { body, token: credential });
    if (result.mfa_management_token) credential = result.mfa_management_token;
    return result;
  };
  return {
    verify: (code, method, rememberDevice) => call("verify", { code, method, remember_device: rememberDevice }),
    sendSignInCode: () => call("resend"),
    setupAuthenticator: () => call("totp/setup"),
    confirmAuthenticator: (code) => call("totp/verify", { code }),
    sendPhoneCode: (phone_number) => call("sms/send-code", { phone_number }),
    confirmPhone: (code) => call("sms/verify", { code }),
    status: () => call("status"),
    sendProofCode: () => call("sms/send-code"),
    removeMethod: (method, code, proofMethod) => call("disable", { method, code, verification_method: proofMethod }),
    forgetDevices: (code, method) => call("trusted-devices/clear", { code, method }),
  };
}

export async function signInToManageMfa(email, password) {
  const response = await fetch("/api/auth/mfa", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "manageLogin", email, password }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new MfaError(result.error || "تعذّر التحقق من الحساب.", response.status);
  return result;
}

export async function resumeMfa() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("mfa") !== "1") return null;
  params.delete("mfa");
  window.history.replaceState(null, "", `${window.location.pathname}${params.toString() ? `?${params}` : ""}`);

  const cached = sessionStorage.getItem(CHALLENGE_KEY);
  if (cached) {
    sessionStorage.removeItem(CHALLENGE_KEY);
    return JSON.parse(cached);
  }
  return request("resumeOauth");
}

export async function loadSignInOptions() {
  const response = await fetch("/api/auth/options");
  if (!response.ok) throw new Error("تعذّر تحميل خيارات تسجيل الدخول.");
  return response.json();
}

export async function signInWithProvider(provider, returnTo) {
  if (provider !== "google") throw new Error("طريقة تسجيل الدخول هذه غير مهيأة.");
  const params = new URLSearchParams({ returnTo });
  window.location.assign(`/api/auth/google/start?${params}`);
}

export function finishSignIn(_accessToken, returnTo) {
  window.location.href = returnTo;
}

export function continueWithMfa(challenge, returnTo) {
  sessionStorage.setItem(CHALLENGE_KEY, JSON.stringify(challenge));
  window.location.href = `/mfa?mfa=1&returnTo=${encodeURIComponent(returnTo)}`;
}
