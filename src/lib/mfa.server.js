import { serverEnv } from "./env.server.js";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function encryptionSecret() {
  const value = serverEnv.MFA_ENCRYPTION_KEY;
  if (typeof value !== "string" || value.length < 32) return null;
  return value;
}

export function isMfaEncryptionConfigured() {
  return !!encryptionSecret();
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function aesKey() {
  const secret = encryptionSecret();
  if (!secret) throw new Error("إعداد تشفير أسرار MFA غير موجود.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value) {
  return Uint8Array.from(value.match(/.{2}/g) || [], (byte) => parseInt(byte, 16));
}

async function encryptTotpSecret(secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), new TextEncoder().encode(secret));
  return `${bytesToHex(iv)}:${bytesToHex(new Uint8Array(encrypted))}`;
}

export async function decryptTotpSecret(value) {
  if (typeof value !== "string" || !value.includes(":")) throw new Error("سر تطبيق المصادقة غير صالح.");
  const [ivHex, encryptedHex] = value.split(":");
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: hexToBytes(ivHex) },
    await aesKey(),
    hexToBytes(encryptedHex),
  );
  return new TextDecoder().decode(decrypted);
}

function randomHex(bytes = 32) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function base32Encode(bytes) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(text) {
  let bits = 0;
  let value = 0;
  const output = [];
  for (const char of text.replace(/=+$/, "").toUpperCase()) {
    const index = BASE32.indexOf(char);
    if (index < 0) throw new Error("Invalid authenticator secret");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(output);
}

export async function createMfaToken(db, userId, purpose) {
  const token = randomHex();
  const now = new Date();
  await db.prepare("DELETE FROM mfa_tokens WHERE user_id = ? AND purpose = ?").bind(userId, purpose).run();
  await db.prepare(
    "INSERT INTO mfa_tokens (token_hash, user_id, purpose, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
  ).bind(
    await sha256(token),
    userId,
    purpose,
    new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
    now.toISOString(),
  ).run();
  return token;
}

export async function readMfaToken(db, token, purpose) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare(
    "SELECT user_id, purpose, expires_at FROM mfa_tokens WHERE token_hash = ?",
  ).bind(await sha256(token)).first();
  if (!row || row.purpose !== purpose || new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row.user_id;
}

export async function removeMfaToken(db, token) {
  await db.prepare("DELETE FROM mfa_tokens WHERE token_hash = ?").bind(await sha256(token)).run();
}

export async function createTotpSetup(db, userId) {
  const secret = base32Encode(crypto.getRandomValues(new Uint8Array(20)));
  const encryptedSecret = await encryptTotpSecret(secret);
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO mfa_factors (user_id, totp_pending_secret, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET totp_pending_secret = excluded.totp_pending_secret, updated_at = excluded.updated_at`,
  ).bind(userId, encryptedSecret, now).run();
  return secret;
}

export async function verifyTotp(secret, code) {
  if (!secret || !/^\d{6}$/.test(String(code))) return false;
  const key = await crypto.subtle.importKey("raw", base32Decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const nowStep = Math.floor(Date.now() / 30000);
  for (let offset = -1; offset <= 1; offset += 1) {
    const counter = nowStep + offset;
    const counterBytes = new Uint8Array(8);
    new DataView(counterBytes.buffer).setBigUint64(0, BigInt(counter), false);
    const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, counterBytes));
    const index = digest[digest.length - 1] & 15;
    const binary = ((digest[index] & 127) << 24)
      | ((digest[index + 1] & 255) << 16)
      | ((digest[index + 2] & 255) << 8)
      | (digest[index + 3] & 255);
    if (String(binary % 1000000).padStart(6, "0") === String(code)) return true;
  }
  return false;
}

export async function sendSmsCode(db, userId, purpose, phoneNumber) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, TWILIO_MESSAGING_SERVICE_SID } = serverEnv;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || (!TWILIO_FROM_NUMBER && !TWILIO_MESSAGING_SERVICE_SID)) {
    throw new Error("إرسال رسائل التحقق غير مهيأ. أضف إعدادات Twilio إلى الخادم.");
  }
  if (!/^\+[1-9]\d{6,14}$/.test(phoneNumber)) throw new Error("رقم الهاتف غير صالح.");

  const previous = await db.prepare(
    "SELECT created_at FROM mfa_sms_codes WHERE user_id = ? AND purpose = ?",
  ).bind(userId, purpose).first();
  const secondsSinceLast = previous ? (Date.now() - new Date(previous.created_at).getTime()) / 1000 : Infinity;
  if (secondsSinceLast < 30) {
    const error = new Error("انتظر قبل طلب رمز جديد.");
    error.retryAfter = Math.ceil(30 - secondsSinceLast);
    throw error;
  }

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const form = new URLSearchParams({ To: phoneNumber, Body: `EyeMove verification code: ${code}` });
  if (TWILIO_MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", TWILIO_MESSAGING_SERVICE_SID);
  else form.set("From", TWILIO_FROM_NUMBER);
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  if (!response.ok) {
    console.error("Twilio rejected an EyeMove verification message:", response.status);
    throw new Error("تعذّر إرسال رمز التحقق إلى الهاتف.");
  }
  await db.prepare(
    `INSERT INTO mfa_sms_codes (user_id, purpose, code_hash, phone_number, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, purpose) DO UPDATE SET code_hash = excluded.code_hash,
       phone_number = excluded.phone_number, expires_at = excluded.expires_at, created_at = excluded.created_at`,
  ).bind(userId, purpose, await sha256(`${userId}:${purpose}:${code}`), phoneNumber, expiresAt, createdAt).run();
}

export async function verifySmsCode(db, userId, purpose, code) {
  if (!/^\d{6}$/.test(String(code))) return null;
  const row = await db.prepare(
    "SELECT code_hash, phone_number, expires_at, attempts FROM mfa_sms_codes WHERE user_id = ? AND purpose = ?",
  ).bind(userId, purpose).first();
  if (!row || new Date(row.expires_at).getTime() <= Date.now()) return null;
  if (row.code_hash !== await sha256(`${userId}:${purpose}:${code}`)) {
    if (row.attempts >= 4) {
      await db.prepare("DELETE FROM mfa_sms_codes WHERE user_id = ? AND purpose = ?").bind(userId, purpose).run();
    } else {
      await db.prepare("UPDATE mfa_sms_codes SET attempts = attempts + 1 WHERE user_id = ? AND purpose = ?")
        .bind(userId, purpose).run();
    }
    return null;
  }
  await db.prepare("DELETE FROM mfa_sms_codes WHERE user_id = ? AND purpose = ?").bind(userId, purpose).run();
  return row.phone_number;
}

export async function recordMfaFailure(db, token) {
  const tokenHash = await sha256(token);
  const result = await db.prepare("UPDATE mfa_tokens SET attempts = attempts + 1 WHERE token_hash = ?").bind(tokenHash).run();
  const row = result.meta.changes
    ? await db.prepare("SELECT attempts FROM mfa_tokens WHERE token_hash = ?").bind(tokenHash).first()
    : null;
  if (!row || row.attempts < 5) return false;
  await db.prepare("DELETE FROM mfa_tokens WHERE token_hash = ?").bind(tokenHash).run();
  return true;
}

export function getMfaMethods(factor) {
  return [
    ...(factor?.totp_enabled ? ["totp"] : []),
    ...(factor?.sms_enabled ? ["sms"] : []),
  ];
}

export function phoneHint(phone) {
  if (!phone) return "";
  return `${phone.slice(0, 3)}••••${phone.slice(-2)}`;
}

export function secretFormatted(secret) {
  return secret.match(/.{1,4}/g)?.join(" ") || secret;
}

export async function hashTrustedToken(token) {
  return sha256(token);
}
