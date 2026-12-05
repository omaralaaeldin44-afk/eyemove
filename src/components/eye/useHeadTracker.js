import { useCallback, useEffect, useRef, useState } from "react";
import { FRAME_H, FRAME_W, OneEuro, buildProfiles, estimateShift } from "@/components/eye/motion";
import { loadCalibration } from "@/lib/eyeCalibration";

const FRAME_MS = 34;
// أقل إزاحة تُعد حركة حقيقية (وما دونها ضجيج كاميرا) — يمنع اهتزاز المؤشر.
const NOISE_FLOOR = 0.0016;
// أقل ارتباط مقبول بين الإطارين لاعتبار القياس موثوقًا.
const MIN_SCORE = 0.4;
const MAX_HEAD = 2.5;
const SMOOTH = { minCutoff: 1.2, beta: 0.6 };

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const softDeadzone = (v, dz) => (Math.abs(v) <= dz ? 0 : Math.sign(v) * (Math.abs(v) - dz));

/**
 * تتبع حركة الرأس عبر الكاميرا الأمامية داخل الجهاز فقط.
 * يقيس إزاحة الصورة الحقيقية بين الإطارات، ثم يراكمها كموضع رأس،
 * ويحوّلها إلى موضع على الشاشة وفق معايرة الجهاز. لا تُحفظ أي صورة ولا تُرسل إلى أي خادم.
 */
export function useHeadTracker({ enabled, gain = 1, invertX = false, onBlink, onSample }) {
  const videoRef = useRef(null);
  const pointRef = useRef({ x: 0.5, y: 0.5 });
  const headRef = useRef({ x: 0, y: 0 });
  const statsRef = useRef({ maxDelta: 0, frames: 0 });
  const calibRef = useRef(loadCalibration());
  const resetFilterRef = useRef(null);

  const gainRef = useRef(gain);
  const invertRef = useRef(invertX);
  const blinkRef = useRef(onBlink);
  const sampleRef = useRef(onSample);
  gainRef.current = gain;
  invertRef.current = invertX;
  blinkRef.current = onBlink;
  sampleRef.current = onSample;

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const [quality, setQuality] = useState(0);
  const [signalLost, setSignalLost] = useState(false);

  const recenter = useCallback(() => {
    headRef.current = { x: 0, y: 0 };
    pointRef.current = { x: 0.5, y: 0.5 };
    resetFilterRef.current?.();
  }, []);

  const resetStats = useCallback(() => {
    statsRef.current = { maxDelta: 0, frames: 0 };
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setError(null);
      setQuality(0);
      setSignalLost(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setError("هذا المتصفح لا يدعم الكاميرا. افتح التطبيق في متصفح حديث عبر اتصال آمن (https).");
      return;
    }

    let cancelled = false;
    let raf = 0;
    let stream = null;
    const canvas = document.createElement("canvas");
    canvas.width = FRAME_W;
    canvas.height = FRAME_H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const gray = new Float32Array(FRAME_W * FRAME_H);

    const s = {
      prev: null,
      lastTs: 0,
      frames: 0,
      maxDelta: 0,
      q: 0,
      lastReport: 0,
      lastCalibCheck: 0,
      eyeBase: 0,
      blinkFrames: 0,
      lastBlink: 0,
      filterX: new OneEuro(SMOOTH),
      filterY: new OneEuro(SMOOTH),
      lastFilter: 0,
    };

    resetFilterRef.current = () => {
      s.filterX = new OneEuro(SMOOTH);
      s.filterY = new OneEuro(SMOOTH);
      s.lastFilter = 0;
      s.prev = null;
    };

    const loop = (ts) => {
      if (cancelled) return;
      raf = requestAnimationFrame(loop);
      // عند خفاء التطبيق (مكالمة أو تبديل تطبيق) نتوقف عن المعالجة تمامًا.
      if (document.hidden) {
        s.prev = null;
        s.lastTs = 0;
        return;
      }
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      if (ts - s.lastTs < FRAME_MS) return;
      const dt = s.lastTs ? Math.min(0.15, (ts - s.lastTs) / 1000) : 0.034;
      s.lastTs = ts;

      // صورة معكوسة كالمرآة: تحريك الرأس يمينًا يحرّك المؤشر يمينًا
      ctx.save();
      ctx.translate(FRAME_W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, FRAME_W, FRAME_H);
      ctx.restore();

      const data = ctx.getImageData(0, 0, FRAME_W, FRAME_H).data;
      let eyeSum = 0;
      let eyeCount = 0;
      for (let y = 0; y < FRAME_H; y++) {
        const row = y * FRAME_W;
        for (let x = 0; x < FRAME_W; x++) {
          const p = (row + x) * 4;
          const v = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
          gray[row + x] = v;
          if (y > FRAME_H * 0.24 && y < FRAME_H * 0.54 && x > FRAME_W * 0.3 && x < FRAME_W * 0.7) {
            eyeSum += v;
            eyeCount += 1;
          }
        }
      }

      const profile = buildProfiles(gray);
      if (!s.prev) {
        s.prev = profile;
        return;
      }

      const { dx, dy, scoreX, scoreY } = estimateShift(s.prev, profile);
      s.prev = profile;
      s.frames += 1;

      // جودة التتبع: هل الصورة تحتوي تفاصيل كافية لقياس موثوق؟ (وجه موجود وإضاءة كافية)
      const conf = Math.min(scoreX, scoreY);
      s.q = s.q * 0.92 + Math.max(0, conf) * 0.08;

      const ax = scoreX > MIN_SCORE && Math.abs(dx) > NOISE_FLOOR ? dx : 0;
      const ay = scoreY > MIN_SCORE && Math.abs(dy) > NOISE_FLOOR ? dy : 0;
      const shiftMag = Math.hypot(ax, ay);
      if (shiftMag > s.maxDelta) s.maxDelta = shiftMag;
      statsRef.current = { maxDelta: s.maxDelta, frames: s.frames };

      if (s.q > 0.3) {
        headRef.current = {
          x: clamp(headRef.current.x + (invertRef.current ? -ax : ax), -MAX_HEAD, MAX_HEAD),
          y: clamp(headRef.current.y + ay, -MAX_HEAD, MAX_HEAD),
        };
        const cal = calibRef.current;
        const sens = gainRef.current || 1;
        const targetX = 0.5 + ((softDeadzone(headRef.current.x, cal.rangeX * 0.05) * sens) / cal.rangeX) * 0.5;
        const targetY = 0.5 + ((softDeadzone(headRef.current.y, cal.rangeY * 0.05) * sens) / cal.rangeY) * 0.5;
        const fdt = s.lastFilter ? Math.min(0.2, (ts - s.lastFilter) / 1000) : 0.034;
        s.lastFilter = ts;
        pointRef.current = {
          x: clamp(s.filterX.filter(targetX, fdt), 0.01, 0.99),
          y: clamp(s.filterY.filter(targetY, fdt), 0.01, 0.99),
        };
      }

      sampleRef.current?.({
        dx: ax,
        dy: ay,
        hx: headRef.current.x,
        hy: headRef.current.y,
        mag: shiftMag,
        frames: s.frames,
        confidence: s.q,
      });

      // رمش: انخفاض مفاجئ في سطوع العينين أثناء سكون الرأس
      const eyeMean = eyeCount ? eyeSum / eyeCount : 0;
      s.eyeBase = s.eyeBase ? s.eyeBase * 0.97 + eyeMean * 0.03 : eyeMean;
      if (s.eyeBase && eyeMean < s.eyeBase * 0.9 && shiftMag < 0.004) {
        s.blinkFrames += 1;
        if (s.blinkFrames === 3 && ts - s.lastBlink > 1200) {
          s.lastBlink = ts;
          blinkRef.current?.();
        }
      } else if (eyeMean > s.eyeBase * 0.95) {
        s.blinkFrames = 0;
      }

      // إعادة قراءة المعايرة عند إتمامها في صفحة المعايرة
      if (ts - s.lastCalibCheck > 700) {
        s.lastCalibCheck = ts;
        const cal = loadCalibration();
        if (cal.at !== calibRef.current.at) calibRef.current = cal;
      }

      if (ts - s.lastReport > 220) {
        s.lastReport = ts;
        setQuality(Math.round(s.q * 100) / 100);
        // إشارة ضعيفة: الوجه خارج الإطار أو الإضاءة غير كافية
        setSignalLost(s.q < 0.2);
      }
    };

    const start = async () => {
      setStatus("starting");
      setError(null);
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});
        setStatus("live");
        raf = requestAnimationFrame(loop);
      } catch (err) {
        setStatus("error");
        setError(
          err?.name === "NotAllowedError" || err?.name === "SecurityError"
            ? "لم يتم السماح باستخدام الكاميرا. افتح إعدادات المتصفح وامنح الإذن ثم أعد المحاولة."
            : err?.name === "NotFoundError"
              ? "لم نجد كاميرا على هذا الجهاز."
              : "تعذّر تشغيل الكاميرا على هذا الجهاز.",
        );
      }
    };

    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      const video = videoRef.current;
      if (video) video.srcObject = null;
    };
  }, [enabled]);

  return { videoRef, pointRef, statsRef, status, error, quality, signalLost, recenter, resetStats };
}