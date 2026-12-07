import { serverEnv } from "./env.server.js";
import { normalizeEmail } from "@/lib/auth.server";

export function videoAdminStatus(user) {
  const configuredEmail = normalizeEmail(serverEnv.EYEMOVE_ADMIN_EMAIL);
  return {
    configured: !!configuredEmail,
    canManage: !!configuredEmail && normalizeEmail(user?.email) === configuredEmail,
  };
}
