import { createFileRoute } from "@tanstack/react-router";
import { getDb, getSessionUser } from "@/lib/auth.server";
import { createUserRecords, isUserRecordType, listUserRecords } from "@/lib/user-records.server";

function compareRecords(left, right, sort) {
  const descending = sort.startsWith("-");
  const key = descending ? sort.slice(1) : sort;
  const a = left[key];
  const b = right[key];
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const result = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
  return descending ? -result : result;
}

export const Route = createFileRoute("/api/data/$entity")({
  server: {
    handlers: {
      GET: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        if (!isUserRecordType(params.entity)) return Response.json({ error: "نوع البيانات غير مدعوم" }, { status: 404 });

        const search = new URL(request.url).searchParams;
        const sort = search.get("sort") || "created_date";
        const requestedLimit = Number(search.get("limit")) || 100;
        const limit = Math.min(Math.max(requestedLimit, 1), 100);
        const items = await listUserRecords(db, user.id, params.entity);
        items.sort((a, b) => compareRecords(a, b, sort));
        return Response.json({ items: items.slice(0, limit) });
      },
      POST: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        if (!isUserRecordType(params.entity)) return Response.json({ error: "نوع البيانات غير مدعوم" }, { status: 404 });

        const body = await request.json().catch(() => null);
        const values = Array.isArray(body) ? body : [body];
        if (!values.length || values.length > 100 || values.some((value) => !value || typeof value !== "object" || Array.isArray(value))) {
          return Response.json({ error: "بيانات السجل غير صالحة" }, { status: 400 });
        }
        try {
          const items = await createUserRecords(db, user.id, params.entity, values);
          return Response.json({ items }, { status: 201 });
        } catch (error) {
          if (error.message.includes("UNIQUE constraint failed")) {
            return Response.json({ error: "يوجد سجل من هذا النوع بالفعل" }, { status: 409 });
          }
          if (error.message === "بيانات السجل غير صالحة" || error.message === "حجم البيانات أكبر من المسموح") {
            return Response.json({ error: error.message }, { status: 400 });
          }
          throw error;
        }
      },
    },
  },
});
