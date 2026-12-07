import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Film, Pause, Play, Upload, Volume2, VolumeX } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authed/videos")({
  head: () => ({ meta: [{ title: "EVEMOVE — مركز الفيديوهات" }] }),
  component: VideosPage,
});

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

function VideosPage() {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [canManage, setCanManage] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [playback, setPlayback] = useState({ time: 0, duration: 0 });
  const videoRef = useRef(null);
  const formRef = useRef(null);

  const current = items.find((item) => item.id === selectedId) ?? items[0] ?? null;

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/videos", { credentials: "include" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "تعذّر تحميل مكتبة الفيديوهات.");
      const videos = Array.isArray(data?.items) ? data.items : [];
      setItems(videos);
      setSelectedId((id) => videos.some((item) => item.id === id) ? id : videos[0]?.id ?? "");
      setCanManage(!!data.canManage);
      setAdminConfigured(!!data.configured);
    } catch (loadError) {
      setError(loadError.message || "تعذّر تحميل مكتبة الفيديوهات.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);

  useEffect(() => {
    if (!videoRef.current) return;
    videoRef.current.volume = volume;
  }, [volume, current?.id]);

  const uploadVideo = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const video = data.get("video");
    const thumbnail = data.get("thumbnail");
    if (!(video instanceof File) || !video.size || !/\.mp4$/i.test(video.name) || video.size > MAX_VIDEO_BYTES) {
      setUploadMessage("اختر ملف MP4 صالحًا لا يتجاوز حجمه 50 ميغابايت.");
      return;
    }
    if (thumbnail instanceof File && thumbnail.size > 0 && (
      thumbnail.size > MAX_THUMBNAIL_BYTES
      || !["image/jpeg", "image/png", "image/webp"].includes(thumbnail.type)
    )) {
      setUploadMessage("الصورة المصغرة يجب أن تكون JPG أو PNG أو WebP وأقل من 5 ميغابايت.");
      return;
    }

    setUploading(true);
    setUploadMessage("");
    try {
      const requestUpload = await fetch("/api/videos/upload-url", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoSize: video.size,
          videoType: video.type || "video/mp4",
          thumbnailSize: thumbnail instanceof File ? thumbnail.size : 0,
          thumbnailType: thumbnail instanceof File ? thumbnail.type : "",
        }),
      });
      const upload = await requestUpload.json().catch(() => null);
      if (!requestUpload.ok) throw new Error(upload?.error || "تعذّر تجهيز رفع الفيديو.");

      const videoUpload = await fetch(upload.video.url, {
        method: "PUT",
        headers: { "Content-Type": upload.video.contentType },
        body: video,
      });
      if (!videoUpload.ok) throw new Error("تعذّر رفع ملف الفيديو إلى التخزين.");
      if (upload.thumbnail && thumbnail instanceof File && thumbnail.size) {
        const thumbnailUpload = await fetch(upload.thumbnail.url, {
          method: "PUT",
          headers: { "Content-Type": upload.thumbnail.contentType },
          body: thumbnail,
        });
        if (!thumbnailUpload.ok) throw new Error("تعذّر رفع الصورة المصغرة إلى التخزين.");
      }

      const response = await fetch("/api/videos", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.get("title"),
          description: data.get("description"),
          category: data.get("category"),
          videoKey: upload.video.key,
          thumbnailKey: upload.thumbnail?.key || null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "تم الرفع لكن تعذّر حفظ بيانات الفيديو.");
      form.reset();
      setUploadMessage("تم رفع الفيديو وإضافته إلى المكتبة.");
      await loadVideos();
      if (result?.item?.id) setSelectedId(result.item.id);
    } catch (uploadError) {
      setUploadMessage(uploadError.message || "تعذّر رفع الفيديو. حاول مرة أخرى.");
    } finally {
      setUploading(false);
    }
  };

  const togglePlayback = async () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      try {
        await videoRef.current.play();
        setPlaying(true);
      } catch {
        setError("تعذّر تشغيل هذا الفيديو على الجهاز.");
      }
    } else {
      videoRef.current.pause();
      setPlaying(false);
    }
  };

  const skip = (seconds) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(videoRef.current.duration || 0, videoRef.current.currentTime + seconds));
  };

  const moveVideo = (offset) => {
    if (!items.length) return;
    const index = Math.max(0, items.findIndex((item) => item.id === current?.id));
    const nextIndex = (index + offset + items.length) % items.length;
    setSelectedId(items[nextIndex].id);
    setPlaying(false);
    setPlayback({ time: 0, duration: 0 });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="مركز الفيديوهات" subtitle="شغّل الدروس والمقاطع المضافة، وتحكم بالتشغيل والصوت والأجزاء بحركة الرأس أو اللمس." />

      {current ? (
        <section className="tile-surface overflow-hidden">
          <div className="relative aspect-video bg-black">
            <video
              key={current.id}
              ref={videoRef}
              poster={current.thumbnail_url || undefined}
              preload="metadata"
              playsInline
              className="h-full w-full object-contain"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onTimeUpdate={(event) => setPlayback({
                time: event.currentTarget.currentTime,
                duration: Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0,
              })}
              onEnded={() => setPlaying(false)}
            >
              <source src={current.video_url} type="video/mp4" />
              المتصفح لا يدعم تشغيل MP4.
            </video>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <h2 className="text-lg font-semibold">{current.title}</h2>
              {current.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{current.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="min-w-12 text-xs tabular-nums text-muted-foreground">{formatTime(playback.time)}</span>
              <input
                type="range"
                min="0"
                max={Math.max(1, playback.duration)}
                step="1"
                value={Math.min(playback.time, playback.duration || 0)}
                aria-label="موضع الفيديو"
                onChange={(event) => {
                  if (videoRef.current) videoRef.current.currentTime = Number(event.target.value);
                }}
                className="h-3 flex-1 accent-primary"
              />
              <span className="min-w-12 text-end text-xs tabular-nums text-muted-foreground">{formatTime(playback.duration)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <ControlButton onClick={() => moveVideo(-1)} label="الفيديو السابق" icon={ArrowRight} />
              <ControlButton onClick={() => void togglePlayback()} label={playing ? "إيقاف مؤقت" : "استئناف"} icon={playing ? Pause : Play} />
              <ControlButton onClick={() => moveVideo(1)} label="الفيديو التالي" icon={ArrowLeft} />
              <ControlButton onClick={() => skip(-10)} label="رجوع عشر ثوان" icon={ArrowRight} />
              <ControlButton onClick={() => setVolume((value) => value === 0 ? 0.8 : 0)} label={volume === 0 ? "إلغاء الكتم" : "كتم الصوت"} icon={volume === 0 ? VolumeX : Volume2} />
              <ControlButton onClick={() => skip(10)} label="تقديم عشر ثوان" icon={ArrowLeft} />
            </div>
            <div className="flex items-center gap-3">
              <VolumeX className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                aria-label="مستوى الصوت"
                onChange={(event) => setVolume(Number(event.target.value))}
                className="h-3 flex-1 accent-primary"
              />
              <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </div>
        </section>
      ) : (
        <section className="tile-surface grid min-h-56 place-items-center p-6 text-center">
          <div>
            <Film className="mx-auto h-12 w-12 text-primary" aria-hidden="true" />
            <h2 className="mt-3 font-semibold">{loading ? "جارٍ تحميل الفيديوهات..." : "لا توجد فيديوهات بعد"}</h2>
            {!loading && <p className="mt-2 text-sm text-muted-foreground">ستظهر هنا المقاطع التعليمية والترفيهية التي يضيفها المسؤول.</p>}
          </div>
        </section>
      )}

      {items.length > 1 && (
        <section className="space-y-2">
          <h2 className="font-semibold">قائمة التشغيل</h2>
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === current?.id ? "true" : undefined}
              onClick={() => {
                setSelectedId(item.id);
                setPlaying(false);
                setPlayback({ time: 0, duration: 0 });
              }}
              className={`flex min-h-14 w-full items-center gap-3 rounded-xl border p-3 text-start ${item.id === current?.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary">{index + 1}</span>
              <span className="flex-1 font-medium">{item.title}</span>
              {item.id === current?.id && <Play className="h-4 w-4 text-primary" aria-hidden="true" />}
            </button>
          ))}
        </section>
      )}

      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      {canManage && (
        <section className="tile-surface space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-semibold">إضافة فيديو تعليمي</h2>
          </div>
          <form ref={formRef} onSubmit={uploadVideo} className="space-y-3">
            <div>
              <Label htmlFor="video-title">العنوان</Label>
              <Input id="video-title" name="title" required maxLength={120} />
            </div>
            <div>
              <Label htmlFor="video-description">الوصف</Label>
              <Textarea id="video-description" name="description" rows={3} maxLength={500} />
            </div>
            <div>
              <Label htmlFor="video-category">التصنيف</Label>
              <Input id="video-category" name="category" maxLength={80} />
            </div>
            <div>
              <Label htmlFor="video-file">ملف الفيديو MP4 (حتى 50 ميغابايت)</Label>
              <Input id="video-file" name="video" type="file" accept="video/mp4,.mp4" required />
            </div>
            <div>
              <Label htmlFor="video-thumbnail">صورة مصغرة اختيارية (JPG أو PNG أو WebP)</Label>
              <Input id="video-thumbnail" name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" />
            </div>
            <Button type="submit" className="min-h-12 w-full" disabled={uploading}>
              <Upload className="me-2 h-4 w-4" aria-hidden="true" />
              {uploading ? "جارٍ الرفع..." : "رفع وإضافة إلى المكتبة"}
            </Button>
          </form>
          {uploadMessage && <p role="status" aria-live="polite" className="text-sm">{uploadMessage}</p>}
        </section>
      )}

      {!canManage && !adminConfigured && (
        <p className="rounded-xl border border-border bg-secondary/60 p-4 text-sm leading-relaxed text-muted-foreground">
          الرفع الإداري مغلق حاليًا. على مالك التطبيق إعداد السر EYEMOVE_ADMIN_EMAIL لحساب واحد قبل تفعيل إدارة الفيديوهات.
        </p>
      )}

      {loading && <p role="status" className="text-center text-sm text-muted-foreground">جارٍ تحديث المكتبة...</p>}
      <Button type="button" variant="outline" className="min-h-12 w-full" onClick={() => void loadVideos()}>
        تحديث مكتبة الفيديوهات
      </Button>
    </div>
  );
}

function ControlButton({ onClick, label, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 items-center justify-center gap-1 rounded-xl border border-border bg-card px-2 text-xs font-semibold"
      aria-label={label}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}
