import nodemailer from "nodemailer";
import { serverEnv } from "@/lib/env.server";

export function createMailTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = serverEnv;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || !Number.isInteger(port) || port <= 0 || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) {
    return null;
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: serverEnv.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
}

export async function notifyAdminOfNewRegistration({ email, fullName = "" }) {
  const recipient = serverEnv.EYEMOVE_ADMIN_EMAIL?.trim().toLowerCase();
  const transport = createMailTransport();
  if (!transport || !recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    console.error("EyeMove new registration notification skipped: configure SMTP_* and EYEMOVE_ADMIN_EMAIL.");
    return false;
  }

  try {
    await transport.sendMail({
      from: serverEnv.SMTP_FROM,
      to: recipient,
      subject: "تسجيل مستخدم جديد في EVEMOVE",
      text: [
        "تم إنشاء حساب جديد في EVEMOVE.",
        `البريد الإلكتروني: ${email}`,
        fullName ? `الاسم: ${fullName}` : "",
        `التاريخ: ${new Date().toISOString()}`,
      ].filter(Boolean).join("\n"),
    });
    return true;
  } catch (error) {
    console.error("EyeMove new registration email failed:", error);
    return false;
  }
}
