import { createFileRoute } from "@tanstack/react-router";
import { getDb, getSessionUser } from "@/lib/auth.server";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        return Response.json({ user });
      },
    },
  },
});
