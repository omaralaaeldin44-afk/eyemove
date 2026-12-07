import { createFileRoute } from "@tanstack/react-router";
import { videoAdminStatus } from "@/lib/admin.server";
import { getDb, getSessionUser } from "@/lib/auth.server";
import { publicMediaUrl } from "@/lib/storage.server";

function isOwnedUploadKey(key, userId, extension) {
  if (typeof key !== "string") return false;
  const prefix = `videos/${userId}/`;
  return key.startsWith(prefix) && new RegExp(`^[a-f0-9-]{36}\\.(?:${extension})$`).test(key.slice(prefix.length));
}

function validateVideoDetails(body) {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const category = typeof body?.category === "string" ? body.category.trim() : "";
  if (!title || title.length > 120 || description.length > 500 || category.length > 80) return null;
  return { title, description, category };
}

function adminError(user) {
  const admin = videoAdminStatus(user);
  if (!admin.configured) return Response.json({ error: "إدارة الفيديوهات غير مهيأة من مالك التطبيق" }, { status: 503 });
  if (!admin.canManage) return Response.json({ error: "غير مصرح لك بإدارة الفيديوهات" }, { status: 403 });
  return null;
}

export const Route = createFileRoute("/api/videos")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });

        const result = await db.prepare(
          "SELECT id, title, description, video_url, thumbnail_url, category, created_at, updated_at FROM videos ORDER BY created_at DESC LIMIT 100",
        ).all();
        return Response.json({
          items: result.results ?? [],
          ...videoAdminStatus(user),
        });
      },
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        const denied = adminError(user);
        if (denied) return denied;

        const body = await request.json().catch(() => null);
        const details = validateVideoDetails(body);
        if (!details) {
          return Response.json({ error: "العنوان مطلوب، ويجب ألا يتجاوز 120 حرفًا؛ الوصف حدّه 500 حرف والتصنيف 80 حرفًا." }, { status: 400 });
        }
        if (!isOwnedUploadKey(body?.videoKey, user.id, "mp4")) {
          return Response.json({ error: "ملف الفيديو غير صالح أو لم يكتمل رفعه." }, { status: 400 });
        }
        const thumbnailKey = body?.thumbnailKey || null;
        if (thumbnailKey && !isOwnedUploadKey(thumbnailKey, user.id, "jpg|png|webp")) {
          return Response.json({ error: "الصورة المصغرة غير صالحة." }, { status: 400 });
        }

        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const videoUrl = publicMediaUrl(body.videoKey);
        const thumbnailUrl = thumbnailKey ? publicMediaUrl(thumbnailKey) : null;
        await db.prepare(
          "INSERT INTO videos (id, title, description, video_url, thumbnail_url, category, created_by_user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).bind(id, details.title, details.description, videoUrl, thumbnailUrl, details.category, user.id, createdAt, createdAt).run();
        return Response.json({
          item: {
            id,
            ...details,
            video_url: videoUrl,
            thumbnail_url: thumbnailUrl,
            created_at: createdAt,
            updated_at: createdAt,
          },
        }, { status: 201 });
      },
    },
  },
});
