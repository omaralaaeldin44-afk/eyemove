import { createFileRoute } from "@tanstack/react-router";
import { serverEnv } from "@/lib/env.server";

export const Route = createFileRoute("/api/auth/options")({
  server: {
    handlers: {
      GET: async () => Response.json({
        name: "EVEMOVE",
        auth_config: {
          enable_username_password: true,
          enable_google_login: !!serverEnv.GOOGLE_CLIENT_ID,
          enable_sms_mfa: !!(
            serverEnv.TWILIO_ACCOUNT_SID
            && serverEnv.TWILIO_AUTH_TOKEN
            && (serverEnv.TWILIO_FROM_NUMBER || serverEnv.TWILIO_MESSAGING_SERVICE_SID)
          ),
          enable_microsoft_login: false,
          enable_facebook_login: false,
          enable_apple_login: false,
          enable_sso_login: false,
        },
      }),
    },
  },
});
