import { createFileRoute } from "@tanstack/react-router";
import { getDb, getSessionUser } from "@/lib/auth.server";
import { deleteUserRecord, isUserRecordType, updateUserRecord } from "@/lib/user-records.server";

export const Route = createFileRoute("/api/data/$entity/$id")({
  server: {
    handlers: {
      PUT: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        if (!isUserRecordType(params.entity)) return Response.json({ error: "نوع البيانات غير مدعوم" }, { status: 404 });
        const patch = await request.json().catch(() => null);
        try {
          const item = await updateUserRecord(db, user.id, params.entity, params.id, patch);
          if (!item) return Response.json({ error: "السجل غير موجود" }, { status: 404 });
          return Response.json({ item });
        } catch (error) {
          if (error.message === "بيانات السجل غير صالحة" || error.message === "حجم البيانات أكبر من المسموح") {
            return Response.json({ error: error.message }, { status: 400 });
          }
          throw error;
        }
      },
      DELETE: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        if (!isUserRecordType(params.entity)) return Response.json({ error: "نوع البيانات غير مدعوم" }, { status: 404 });
        const deleted = await deleteUserRecord(db, user.id, params.entity, params.id);
        if (!deleted) return Response.json({ error: "السجل غير موجود" }, { status: 404 });
        return Response.json({ success: true });
      },
    },
  },
});
