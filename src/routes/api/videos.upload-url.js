import { createFileRoute } from "@tanstack/react-router";
import { videoAdminStatus } from "@/lib/admin.server";
import { getDb, getSessionUser } from "@/lib/auth.server";
import { createUploadUrl, isStorageConfigured } from "@/lib/storage.server";

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function allowedAdmin(user) {
  const status = videoAdminStatus(user);
  if (!status.configured) return { error: "إدارة الفيديوهات غير مهيأة من مالك التطبيق", status: 503 };
  if (!status.canManage) return { error: "غير مصرح لك بإدارة الفيديوهات", status: 403 };
  return null;
}

export const Route = createFileRoute("/api/videos/upload-url")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const user = await getSessionUser(db, request);
        if (!user) return Response.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
        const denial = allowedAdmin(user);
        if (denial) return Response.json({ error: denial.error }, { status: denial.status });
        if (!isStorageConfigured()) {
          return Response.json({ error: "خدمة تخزين الفيديوهات غير مهيأة على الخادم." }, { status: 503 });
        }

        const body = await request.json().catch(() => null);
        const videoSize = Number(body?.videoSize);
        const videoType = body?.videoType;
        const thumbnailSize = Number(body?.thumbnailSize || 0);
        const thumbnailType = body?.thumbnailType || "";
        if (!Number.isInteger(videoSize) || videoSize < 1 || videoSize > MAX_VIDEO_BYTES || videoType !== "video/mp4") {
          return Response.json({ error: "اختر ملف MP4 صالحًا لا يتجاوز حجمه 50 ميغابايت." }, { status: 400 });
        }
        if (thumbnailSize && (!Number.isInteger(thumbnailSize) || thumbnailSize > MAX_THUMBNAIL_BYTES || !IMAGE_TYPES.has(thumbnailType))) {
          return Response.json({ error: "الصورة المصغرة يجب أن تكون JPG أو PNG أو WebP وأقل من 5 ميغابايت." }, { status: 400 });
        }

        const token = crypto.randomUUID();
        const videoKey = `videos/${user.id}/${token}.mp4`;
        const thumbnailExtension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[thumbnailType];
        const thumbnailKey = thumbnailSize ? `videos/${user.id}/${token}.${thumbnailExtension}` : null;
        try {
          const videoUrl = await createUploadUrl(videoKey, "video/mp4");
          const thumbnailUrl = thumbnailKey ? await createUploadUrl(thumbnailKey, thumbnailType) : null;
          return Response.json({
            video: { key: videoKey, url: videoUrl, contentType: "video/mp4" },
            thumbnail: thumbnailKey ? { key: thumbnailKey, url: thumbnailUrl, contentType: thumbnailType } : null,
          });
        } catch (error) {
          console.error("EyeMove video upload URL creation failed:", error);
          return Response.json({ error: "تعذّر تجهيز رفع الفيديو. تحقق من إعدادات التخزين." }, { status: 502 });
        }
      },
    },
  },
});
