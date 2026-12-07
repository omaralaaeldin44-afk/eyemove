import { createFileRoute } from "@tanstack/react-router";
import QRCode from "qrcode";
import {
  createSession,
  getDb,
  getSessionUser,
  hashPassword,
  normalizeEmail,
  parseCookies,
  sessionCookie,
} from "@/lib/auth.server";
import {
  createMfaToken,
  createTotpSetup,
  decryptTotpSecret,
  getMfaMethods,
  hashTrustedToken,
  isMfaEncryptionConfigured,
  phoneHint,
  recordMfaFailure,
  readMfaToken,
  removeMfaToken,
  secretFormatted,
  sendSmsCode,
  verifySmsCode,
  verifyTotp,
} from "@/lib/mfa.server";

const MFA_COOKIE = "eyemove_mfa";

function responseError(message, status = 400, retryAfter) {
  const headers = retryAfter ? { "Retry-After": String(retryAfter) } : undefined;
  return Response.json({ error: message }, { status, headers });
}

function tokenFromRequest(request) {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
}

async function factorFor(db, userId) {
  return db.prepare(
    "SELECT totp_secret, totp_enabled, phone_number, sms_enabled FROM mfa_factors WHERE user_id = ?",
  ).bind(userId).first();
}

async function loginChallenge(db, userId, token, purpose = "login") {
  const factor = await factorFor(db, userId);
  return {
    mfa_required: true,
    mfa_session_token: token,
    next_step: "verify",
    mfa_methods: getMfaMethods(factor),
    phone_hint: phoneHint(factor?.phone_number),
    purpose,
  };
}

async function principalFor(db, request) {
  const token = tokenFromRequest(request);
  if (token) {
    const userId = await readMfaToken(db, token, "manage");
    if (userId) return { userId, token };
    return null;
  }
  const user = await getSessionUser(db, request);
  return user ? { userId: user.id, token: null } : null;
}

async function verifyMethod(db, userId, method, code, purpose) {
  const factor = await factorFor(db, userId);
  if (method === "totp" && factor?.totp_enabled) {
    if (!isMfaEncryptionConfigured()) throw new Error("إعداد تشفير أسرار MFA غير موجود على الخادم.");
    return verifyTotp(await decryptTotpSecret(factor.totp_secret), code);
  }
  if (method === "sms" && factor?.sms_enabled) return !!(await verifySmsCode(db, userId, purpose, code));
  return false;
}

async function postAction({ request, context }) {
  const db = getDb(context);
  if (!db) return responseError("قاعدة البيانات غير مهيأة.", 503);
  const body = await request.json().catch(() => null);
  const action = body?.action;
  const secure = new URL(request.url).protocol === "https:";

  if (action === "manageLogin") {
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password || password.length > 1024) return responseError("بيانات تسجيل الدخول غير صالحة.", 400);
    const user = await db.prepare(
      "SELECT id, password_salt, password_hash FROM users WHERE email = ?",
    ).bind(email).first();
    if (!user || (await hashPassword(password, user.password_salt)).hash !== user.password_hash) {
      return responseError("البريد الإلكتروني أو كلمة المرور غير صحيحة.", 401);
    }
    const factor = await factorFor(db, user.id);
    if (!getMfaMethods(factor).length) {
      return Response.json({ mfa_management_token: await createMfaToken(db, user.id, "manage"), next_step: "enroll" });
    }
    const challenge = await createMfaToken(db, user.id, "manage_verify");
    return Response.json(await loginChallenge(db, user.id, challenge, "manage"));
  }

  if (action === "resumeOauth") {
    const token = parseCookies(request.headers.get("cookie"))[MFA_COOKIE];
    const userId = await readMfaToken(db, token, "login");
    const headers = { "Set-Cookie": `${MFA_COOKIE}=; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}; Max-Age=0` };
    if (!userId) return Response.json({ error: "انتهت صلاحية التحقق. سجّل الدخول مرة أخرى." }, { status: 401, headers });
    return Response.json(await loginChallenge(db, userId, token), { headers });
  }

  const token = tokenFromRequest(request);
  if (action === "verify") {
    const loginUserId = await readMfaToken(db, token, "login");
    const manageUserId = loginUserId ? null : await readMfaToken(db, token, "manage_verify");
    const userId = loginUserId || manageUserId;
    if (!userId) return responseError("انتهت صلاحية التحقق. سجّل الدخول مرة أخرى.", 401);
    const method = body?.method;
    const purpose = loginUserId ? "login" : "manage";
    let valid = false;
    try {
      valid = ["totp", "sms"].includes(method) && await verifyMethod(db, userId, method, body?.code, purpose);
    } catch (error) {
      if (error.message === "إعداد تشفير أسرار MFA غير موجود على الخادم.") return responseError(error.message, 503);
      throw error;
    }
    if (!valid) {
      const locked = await recordMfaFailure(db, token);
      return responseError(
        locked ? "تم إيقاف رمز التحقق مؤقتًا بعد محاولات غير صحيحة. ابدأ تسجيل الدخول من جديد." : "رمز التحقق غير صحيح أو منتهي الصلاحية.",
        locked ? 429 : 400,
      );
    }
    await removeMfaToken(db, token);
    if (manageUserId) {
      return Response.json({ mfa_management_token: await createMfaToken(db, userId, "manage") });
    }
    const sessionToken = await createSession(db, userId);
    const headers = new Headers();
    headers.append("Set-Cookie", sessionCookie(sessionToken, undefined, secure));
    if (body?.remember_device === true) {
      const trustedToken = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      await db.prepare("INSERT INTO trusted_devices (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
        .bind(await hashTrustedToken(trustedToken), userId, expiresAt).run();
      headers.append("Set-Cookie", `eyemove_trusted=${trustedToken}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}; Max-Age=2592000`);
    }
    return Response.json({ success: true }, { headers });
  }

  if (action === "resend") {
    const loginUserId = await readMfaToken(db, token, "login");
    const manageUserId = loginUserId ? null : await readMfaToken(db, token, "manage_verify");
    const userId = loginUserId || manageUserId;
    if (!userId) return responseError("انتهت صلاحية التحقق. سجّل الدخول مرة أخرى.", 401);
    const factor = await factorFor(db, userId);
    if (!factor?.sms_enabled || !factor.phone_number) return responseError("لا يوجد رقم هاتف مُسجل لإرسال الرمز إليه.", 400);
    try {
      await sendSmsCode(db, userId, loginUserId ? "login" : "manage", factor.phone_number);
      return Response.json({ success: true, phone_hint: phoneHint(factor.phone_number) });
    } catch (error) {
      return responseError(error.message || "تعذّر إرسال رمز التحقق.", error.retryAfter ? 429 : 503, error.retryAfter);
    }
  }

  const principal = await principalFor(db, request);
  if (!principal) return responseError("انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.", 401);
  const { userId } = principal;

  if (action === "totp/setup") {
    if (!isMfaEncryptionConfigured()) return responseError("إعداد تشفير أسرار MFA غير موجود على الخادم.", 503);
    const user = await db.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first();
    const secret = await createTotpSetup(db, userId);
    const label = encodeURIComponent(`EyeMove:${user?.email || userId}`);
    const uri = `otpauth://totp/${label}?secret=${secret}&issuer=EyeMove&algorithm=SHA1&digits=6&period=30`;
    return Response.json({
      secret_formatted: secretFormatted(secret),
      qr_code: await QRCode.toDataURL(uri),
    });
  }

  if (action === "totp/verify") {
    if (!isMfaEncryptionConfigured()) return responseError("إعداد تشفير أسرار MFA غير موجود على الخادم.", 503);
    const factor = await factorFor(db, userId);
    if (!factor?.totp_pending_secret || !(await verifyTotp(await decryptTotpSecret(factor.totp_pending_secret), body?.code))) {
      const locked = principal.token ? await recordMfaFailure(db, principal.token) : false;
      if (locked) return responseError("تم إيقاف رمز التحقق مؤقتًا بعد محاولات غير صحيحة.", 429);
      return responseError("رمز تطبيق المصادقة غير صحيح.", 400);
    }
    await db.prepare(
      "UPDATE mfa_factors SET totp_secret = totp_pending_secret, totp_pending_secret = NULL, totp_enabled = 1, updated_at = ? WHERE user_id = ?",
    ).bind(new Date().toISOString(), userId).run();
    return Response.json({ success: true, ...(principal.token ? { mfa_management_token: principal.token } : {}) });
  }

  if (action === "sms/send-code") {
    const factor = await factorFor(db, userId);
    const setup = action === "sms/send-code" && typeof body?.phone_number === "string" && body.phone_number.trim();
    const purpose = setup ? "setup" : "manage";
    const phone = setup ? body.phone_number.trim() : factor?.phone_number;
    if (!phone) return responseError("لا يوجد رقم هاتف مُسجل لإرسال الرمز إليه.", 400);
    try {
      await sendSmsCode(db, userId, purpose, phone);
      return Response.json({ success: true, phone_hint: phoneHint(phone) });
    } catch (error) {
      return responseError(error.message || "تعذّر إرسال رمز التحقق.", error.retryAfter ? 429 : 503, error.retryAfter);
    }
  }

  if (action === "sms/verify") {
    const phone = await verifySmsCode(db, userId, "setup", body?.code);
    if (!phone) return responseError("رمز التحقق غير صحيح أو منتهي الصلاحية.", 400);
    await db.prepare(
      `INSERT INTO mfa_factors (user_id, phone_number, sms_enabled, updated_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(user_id) DO UPDATE SET phone_number = excluded.phone_number, sms_enabled = 1, updated_at = excluded.updated_at`,
    ).bind(userId, phone, new Date().toISOString()).run();
    return Response.json({ success: true, ...(principal.token ? { mfa_management_token: principal.token } : {}) });
  }

  if (action === "status") {
    const factor = await factorFor(db, userId);
    return Response.json({ methods: getMfaMethods(factor), phone_hint: phoneHint(factor?.phone_number) });
  }

  if (action === "disable") {
    const { method, code, verification_method: proofMethod } = body || {};
    let valid = false;
    try {
      valid = method === proofMethod && await verifyMethod(db, userId, proofMethod, code, "manage");
    } catch (error) {
      if (error.message === "إعداد تشفير أسرار MFA غير موجود على الخادم.") return responseError(error.message, 503);
      throw error;
    }
    if (!valid) {
      const locked = principal.token ? await recordMfaFailure(db, principal.token) : false;
      if (locked) return responseError("تم إيقاف رمز التحقق مؤقتًا بعد محاولات غير صحيحة.", 429);
      return responseError("رمز التحقق غير صحيح.", 400);
    }
    const column = method === "totp"
      ? "totp_enabled = 0, totp_secret = NULL, totp_pending_secret = NULL"
      : "sms_enabled = 0, phone_number = NULL";
    if (!["totp", "sms"].includes(method)) return responseError("طريقة تحقق غير مدعومة.", 400);
    await db.prepare(`UPDATE mfa_factors SET ${column}, updated_at = ? WHERE user_id = ?`)
      .bind(new Date().toISOString(), userId).run();
    return Response.json({ success: true });
  }

  if (action === "trusted-devices/clear") {
    let valid;
    try {
      valid = await verifyMethod(db, userId, body?.method, body?.code, "manage");
    } catch (error) {
      if (error.message === "إعداد تشفير أسرار MFA غير موجود على الخادم.") return responseError(error.message, 503);
      throw error;
    }
    if (!valid) return responseError("رمز التحقق غير صحيح.", 400);
    await db.prepare("DELETE FROM trusted_devices WHERE user_id = ?").bind(userId).run();
    return Response.json({ success: true });
  }

  return responseError("طلب MFA غير معروف.", 404);
}

export const Route = createFileRoute("/api/auth/mfa")({
  server: {
    handlers: {
      POST: postAction,
    },
  },
});
