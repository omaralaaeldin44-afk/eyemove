import { createFileRoute } from "@tanstack/react-router";
import { videoAdminStatus } from "@/lib/admin.server";
import { getDb, getSessionUser } from "@/lib/auth.server";
import { deleteStoredMedia, mediaKeyFromPublicUrl } from "@/lib/storage.server";

function validateDetails(body) {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const category = typeof body?.category === "string" ? body.category.trim() : "";
  if (!title || title.length > 120 || description.length > 500 || category.length > 80) return null;
  return { title, description, category };
}

function checkAdmin(user) {
  const admin = videoAdminStatus(user);
  if (!admin.configured) return Response.json({ error: "إدارة الفيديوهات غير مهيأة من مالك التطبيق" }, { status: 503 });
  if (!admin.canManage) return Response.json({ error: "غير مصرح لك بإدارة الفيديوهات" }, { status: 403 });
  return null;
}

export const Route = createFileRoute("/api/videos/$id")({
  server: {
    handlers: {
      PUT: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        const denied = checkAdmin(user);
        if (denied) return denied;
        const body = await request.json().catch(() => null);
        const details = validateDetails(body);
        if (!details) return Response.json({ error: "العنوان مطلوب، ويجب ألا يتجاوز 120 حرفًا؛ الوصف حدّه 500 حرف والتصنيف 80 حرفًا." }, { status: 400 });
        const updatedAt = new Date().toISOString();
        const result = await db.prepare(
          "UPDATE videos SET title = ?, description = ?, category = ?, updated_at = ? WHERE id = ?",
        ).bind(details.title, details.description, details.category, updatedAt, params.id).run();
        if (!result.meta.changes) return Response.json({ error: "الفيديو غير موجود" }, { status: 404 });
        return Response.json({ success: true, updated_at: updatedAt });
      },
      DELETE: async ({ request, context, params }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        const denied = checkAdmin(user);
        if (denied) return denied;
        const item = await db.prepare(
          "SELECT id, video_url, thumbnail_url FROM videos WHERE id = ?",
        ).bind(params.id).first();
        if (!item) return Response.json({ error: "الفيديو غير موجود" }, { status: 404 });

        const keys = [item.thumbnail_url, item.video_url].map(mediaKeyFromPublicUrl).filter(Boolean);
        try {
          for (const key of keys) await deleteStoredMedia(key);
        } catch (error) {
          console.error("EyeMove video deletion failed:", error);
          return Response.json({ error: "تعذّر حذف ملفات الفيديو من التخزين. لم يتم حذف سجل الفيديو." }, { status: 502 });
        }
        await db.prepare("DELETE FROM videos WHERE id = ?").bind(params.id).run();
        return Response.json({ success: true });
      },
    },
  },
});
