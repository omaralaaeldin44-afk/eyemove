import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, CheckCircle2, CircleHelp, ScanFace, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TrackerStage } from "@/components/eye/TrackerStage";
import { useHeadTracker } from "@/components/eye/useHeadTracker";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/lib/useProfile";

export const Route = createFileRoute("/_authed/tracking-test")({
  head: () => ({ meta: [{ title: "EyeMove — اختبار التتبع" }] }),
  component: TrackingTestPage,
});

function formatPercent(value) {
  return `${Math.round(value * 100)}٪`;
}

function TrackingTestPage() {
  const { profile, update } = useProfile();
  const [snapshot, setSnapshot] = useState(null);
  const [cameras, setCameras] = useState([]);
  const [cameraError, setCameraError] = useState("");
  const lastReport = useRef(0);

  const onSample = useCallback((sample) => {
    const now = performance.now();
    if (now - lastReport.current < 180) return;
    lastReport.current = now;
    setSnapshot(sample);
  }, []);

  const tracker = useHeadTracker({
    enabled: true,
    gain: profile?.sensitivity ?? 1,
    cursorSpeed: profile?.cursor_speed ?? 1,
    smoothing: profile?.head_smoothing ?? 0.7,
    invertX: !!profile?.invert_x,
    deviceId: profile?.camera_device_id ?? "",
    onSample,
  });

  useEffect(() => {
    if (tracker.status !== "live" || !navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices()
      .then((devices) => setCameras(devices.filter((device) => device.kind === "videoinput")))
      .catch(() => setCameraError("تعذّر قراءة قائمة الكاميرات من المتصفح."));
  }, [tracker.status]);

  const point = tracker.pointRef.current;
  const detected = tracker.faceDetected;
  const tracking = tracker.status === "live" && detected && tracker.quality > 0.45;

  return (
    <div className="space-y-4">
      <PageHeader
        title="اختبار التتبع الحقيقي"
        subtitle="راقب اكتشاف الوجه وحركة نقاطه وإحداثيات المؤشر أثناء تحريك رأسك."
      />

      <TrackerStage
        videoRef={tracker.videoRef}
        pointRef={tracker.pointRef}
        active={tracker.status === "live"}
        fit="contain"
        className="aspect-[4/3] w-full"
      >
        <div className="absolute inset-x-3 top-3 flex items-center justify-between rounded-full bg-[#062a2a]/80 px-3 py-1.5 text-xs font-medium text-[#bff3e8]">
          <span>{tracker.status === "live" ? "الكاميرا ونموذج الوجه يعملان" : "جارٍ تشغيل الكاميرا والنموذج..."}</span>
          <span>{detected ? `${tracker.landmarksCount} نقطة وجه` : "لا يوجد وجه"}</span>
        </div>
      </TrackerStage>

      <section className="grid grid-cols-2 gap-3" aria-label="حالة التتبع">
        <DiagnosticCard
          icon={ScanFace}
          label="اكتشاف الوجه"
          value={detected ? "مكتشف" : "غير مكتشف"}
          good={detected}
        />
        <DiagnosticCard
          icon={CheckCircle2}
          label="نقاط الوجه"
          value={detected ? `${tracker.landmarksCount} نقطة` : "بانتظار الوجه"}
          good={detected && tracker.landmarksCount > 400}
        />
        <DiagnosticCard
          icon={CircleHelp}
          label="اتجاه الحركة"
          value={tracker.direction}
          good={tracker.direction !== "الوجه غير مكتشف"}
        />
        <DiagnosticCard
          icon={Camera}
          label="حالة الكاميرا"
          value={tracker.status === "live" ? "تعمل" : tracker.status === "error" ? "تحتاج مراجعة" : "جارٍ البدء"}
          good={tracker.status === "live"}
        />
      </section>

      <section className="tile-surface space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="font-semibold">الإحداثيات والإشارة</h2>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Readout label="المؤشر الأفقي" value={formatPercent(point.x)} />
          <Readout label="المؤشر الرأسي" value={formatPercent(point.y)} />
          <Readout label="مركز العينين" value={snapshot?.landmarks?.eyeCenter
            ? `${formatPercent(snapshot.landmarks.eyeCenter.x)}، ${formatPercent(snapshot.landmarks.eyeCenter.y)}`
            : "—"} />
          <Readout label="طرف الأنف" value={snapshot?.landmarks?.nose
            ? `${formatPercent(snapshot.landmarks.nose.x)}، ${formatPercent(snapshot.landmarks.nose.y)}`
            : "—"} />
          <Readout label="جودة اكتشاف الوجه" value={formatPercent(tracker.quality)} />
          <Readout label="حالة التتبع" value={tracking ? "جاهز للتحكم" : tracker.calibrated ? "بانتظار وجه واضح" : "أكمل المعايرة أولًا"} />
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">
          حرّك رأسك ببطء يمينًا ويسارًا ثم أعلى وأسفل. يجب أن تتغير الإحداثيات تبعًا لنقاط الوجه، وأن تثبت عندما تثبت رأسك.
        </p>
      </section>

      {cameras.length > 1 && (
        <section className="tile-surface space-y-2 p-4">
          <label htmlFor="tracking-camera" className="text-sm font-semibold">اختيار كاميرا الجهاز</label>
          <select
            id="tracking-camera"
            value={profile?.camera_device_id ?? ""}
            onChange={(event) => {
              setCameraError("");
              update({ camera_device_id: event.target.value })
                .catch(() => setCameraError("تعذّر حفظ اختيار الكاميرا."));
            }}
            className="min-h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
          >
            <option value="">الكاميرا الافتراضية</option>
            {cameras.map((camera, index) => (
              <option key={camera.deviceId} value={camera.deviceId}>
                {camera.label || `كاميرا ${index + 1}`}
              </option>
            ))}
          </select>
          {cameraError && <p role="alert" className="text-sm text-destructive">{cameraError}</p>}
        </section>
      )}

      {tracker.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm leading-relaxed text-destructive">
          {tracker.error}
        </p>
      )}
      {!tracker.error && cameraError && <p role="alert" className="text-sm text-destructive">{cameraError}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/calibration" className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">
          ابدأ معايرة النقاط الخمس
        </Link>
        <Link to="/settings" className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold">
          إعدادات الحساسية والتنعيم
        </Link>
      </div>
    </div>
  );
}

function DiagnosticCard({ icon: Icon, label, value, good }) {
  return (
    <div className="tile-surface flex min-h-24 items-center gap-3 p-3">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${good ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

function Readout({ label, value }) {
  return (
    <div className="rounded-xl bg-secondary/60 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-sm font-semibold">{value}</dd>
    </div>
  );
}
