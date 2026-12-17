import { useCallback, useEffect, useRef, useState } from "react";
import { OneEuro } from "@/components/eye/motion";
import { extractHeadFeatures, mapHeadToScreen, smoothCursorPoint } from "@/lib/headTracking";
import { loadCalibration } from "@/lib/eyeCalibration";

const MODEL_URL = `${import.meta.env.BASE_URL}models/face_landmarker.task`;
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const FRAME_INTERVAL = 45;
const REPORT_INTERVAL = 180;
const BLINK_THRESHOLD = 0.72;
const STARTUP_TIMEOUT_MS = 60_000;

function filterOptions(level) {
  const smoothing = Math.min(1, Math.max(0, Number(level) || 0));
  return { minCutoff: 4 - smoothing * 3.2, beta: 1.1 - smoothing * 0.9 };
}

function cameraError(err) {
  if (err?.name === "NotAllowedError" || err?.name === "SecurityError") {
    return "لم يتم السماح باستخدام الكاميرا. افتح إعدادات المتصفح وامنح الإذن ثم أعد المحاولة.";
  }
  if (err?.name === "NotFoundError" || err?.name === "OverconstrainedError") {
    return "لم نجد الكاميرا المختارة. اختر كاميرا أخرى من شاشة اختبار التتبع.";
  }
  if (err?.name === "NotReadableError") {
    return "الكاميرا مستخدمة في تطبيق آخر. أغلقه ثم أعد المحاولة.";
  }
  return "تعذّر تشغيل الكاميرا. تأكد من إذن المتصفح وأن الكاميرا غير مستخدمة في تطبيق آخر.";
}

function modelError() {
  return "تعذّر تحميل نموذج الوجه. تحقق من اتصال الإنترنت ثم أعد المحاولة.";
}

export function useHeadTracker({
  enabled,
  gain = 1,
  cursorSpeed = 1,
  smoothing = 0.7,
  invertX = false,
  deviceId = "",
  onBlink,
  onSample,
}) {
  const videoRef = useRef(null);
  const pointRef = useRef({ x: 0.5, y: 0.5 });
  const landmarksRef = useRef(null);
  const statsRef = useRef({ frames: 0, faceFrames: 0 });
  const calibrationRef = useRef(null);
  const resetFilterRef = useRef(null);
  const gainRef = useRef(gain);
  const cursorSpeedRef = useRef(cursorSpeed);
  const smoothingRef = useRef(smoothing);
  const invertRef = useRef(invertX);
  const blinkRef = useRef(onBlink);
  const sampleRef = useRef(onSample);

  gainRef.current = gain;
  cursorSpeedRef.current = cursorSpeed;
  smoothingRef.current = smoothing;
  invertRef.current = invertX;
  blinkRef.current = onBlink;
  sampleRef.current = onSample;

  const [status, setStatus] = useState("idle");
  const [startupStage, setStartupStage] = useState("camera");
  const [cameraReady, setCameraReady] = useState(false);
  const [error, setError] = useState(null);
  const [quality, setQuality] = useState(0);
  const [faceDetected, setFaceDetected] = useState(false);
  const [landmarksCount, setLandmarksCount] = useState(0);
  const [direction, setDirection] = useState("ثابت");
  const [headPosition, setHeadPosition] = useState({ x: 0.5, y: 0.5 });
  const [signalLost, setSignalLost] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [startAttempt, setStartAttempt] = useState(0);

  const recenter = useCallback(() => {
    resetFilterRef.current?.();
    pointRef.current = { x: 0.5, y: 0.5 };
  }, []);

  const resetStats = useCallback(() => {
    statsRef.current = { frames: 0, faceFrames: 0 };
  }, []);
  const retry = useCallback(() => setStartAttempt((attempt) => attempt + 1), []);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setStartupStage("camera");
      setCameraReady(false);
      setError(null);
      setQuality(0);
      setFaceDetected(false);
      setLandmarksCount(0);
      setDirection("ثابت");
      setSignalLost(false);
      return undefined;
    }

    calibrationRef.current = loadCalibration();
    setCalibrated(calibrationRef.current.at > 0);

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setCameraReady(false);
      setError("هذا المتصفح لا يدعم الكاميرا. افتح التطبيق عبر اتصال آمن (https) في متصفح حديث.");
      return undefined;
    }

    let cancelled = false;
    let raf = 0;
    let stream = null;
    let landmarker = null;
    let startupTimer = null;
    let currentStartupStage = "camera";
    const state = {
      lastFrameAt: 0,
      lastVideoTime: -1,
      lastReport: 0,
      lastCalibrationRead: 0,
      lastFeature: null,
      lastDirectionAt: 0,
      lastBlinkAt: 0,
      blinkFrames: 0,
      faceQuality: 0,
      frames: 0,
      faceFrames: 0,
      lastSmoothing: smoothingRef.current,
      filterX: new OneEuro(filterOptions(smoothingRef.current)),
      filterY: new OneEuro(filterOptions(smoothingRef.current)),
      lastFilterAt: 0,
    };

    resetFilterRef.current = () => {
      state.filterX = new OneEuro(filterOptions(smoothingRef.current));
      state.filterY = new OneEuro(filterOptions(smoothingRef.current));
      state.lastFilterAt = 0;
      state.lastFeature = null;
    };

    const report = (now, features, sample, count) => {
      if (now - state.lastReport < REPORT_INTERVAL) return;
      state.lastReport = now;
      setFaceDetected(!!features);
      setLandmarksCount(count);
      setQuality(Math.round(state.faceQuality * 100) / 100);
      setSignalLost(!features || state.faceQuality < 0.35);
      if (features) {
        setHeadPosition({ x: features.x, y: features.y });
        setDirection(sample.direction);
      } else {
        setDirection("الوجه غير مكتشف");
      }
    };

    const stopMedia = () => {
      if (landmarker) {
        landmarker.close();
        landmarker = null;
      }
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const beginStartupStage = (stage) => {
      currentStartupStage = stage;
      setStartupStage(stage);
      clearTimeout(startupTimer);
      startupTimer = setTimeout(() => {
        if (cancelled) return;
        cancelled = true;
        setCameraReady(false);
        setStatus("error");
        setError(stage === "camera"
          ? "لم يكتمل تشغيل الكاميرا خلال دقيقة. اسمح باستخدامها ثم أعد المحاولة."
          : "استغرق تحميل نموذج الوجه أكثر من دقيقة. تحقق من اتصال الإنترنت ثم أعد المحاولة.");
        stopMedia();
      }, STARTUP_TIMEOUT_MS);
    };

    const loop = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden) {
        state.lastVideoTime = -1;
        state.lastFeature = null;
        return;
      }
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || now - state.lastFrameAt < FRAME_INTERVAL) return;
      if (video.currentTime === state.lastVideoTime) return;
      state.lastFrameAt = now;
      state.lastVideoTime = video.currentTime;

      const result = landmarker.detectForVideo(video, now);
      state.frames += 1;
      statsRef.current = { frames: state.frames, faceFrames: state.faceFrames };
      const landmarks = result.faceLandmarks?.[0];
      const features = extractHeadFeatures(landmarks);
      let sample = { faceDetected: false, landmarksCount: landmarks?.length ?? 0, frames: state.frames };

      if (features) {
        state.faceFrames += 1;
        state.faceQuality = Math.min(1, state.faceQuality + 0.18);
        if (state.lastSmoothing !== smoothingRef.current) {
          state.lastSmoothing = smoothingRef.current;
          resetFilterRef.current?.();
        }
        const dt = state.lastFilterAt ? Math.min(0.2, (now - state.lastFilterAt) / 1000) : FRAME_INTERVAL / 1000;
        state.lastFilterAt = now;
        const filtered = {
          ...features,
          x: state.filterX.filter(features.x, dt),
          y: state.filterY.filter(features.y, dt),
        };
        const movementX = state.lastFeature ? filtered.x - state.lastFeature.x : 0;
        const movementY = state.lastFeature ? filtered.y - state.lastFeature.y : 0;
        const movement = Math.hypot(movementX, movementY);
        const previous = state.lastFeature;
        state.lastFeature = filtered;

        const calibration = calibrationRef.current;
        const targetPoint = mapHeadToScreen(filtered, calibration, gainRef.current || 1, invertRef.current);
        const nextPoint = smoothCursorPoint(pointRef.current, targetPoint, dt, cursorSpeedRef.current);
        pointRef.current = nextPoint;
        landmarksRef.current = {
          nose: features.nose,
          leftEye: features.leftEye,
          rightEye: features.rightEye,
          eyeCenter: features.eyeCenter,
        };

        let currentDirection = "ثابت";
        if (movement > 0.0015) {
          currentDirection = Math.abs(movementX) >= Math.abs(movementY)
            ? movementX > 0 ? "يمين" : "يسار"
            : movementY > 0 ? "أسفل" : "أعلى";
          state.lastDirectionAt = now;
        } else if (now - state.lastDirectionAt < 450 && previous) {
          currentDirection = "جارٍ التحرك";
        }

        const blinkScores = result.faceBlendshapes?.[0]?.categories ?? [];
        const leftBlink = blinkScores.find((item) => item.categoryName === "eyeBlinkLeft")?.score ?? 0;
        const rightBlink = blinkScores.find((item) => item.categoryName === "eyeBlinkRight")?.score ?? 0;
        if (leftBlink > BLINK_THRESHOLD && rightBlink > BLINK_THRESHOLD) {
          state.blinkFrames += 1;
          if (state.blinkFrames >= 2 && now - state.lastBlinkAt > 1200) {
            state.lastBlinkAt = now;
            blinkRef.current?.();
          }
        } else {
          state.blinkFrames = 0;
        }

        sample = {
          faceDetected: true,
          landmarksCount: landmarks.length,
          features: { x: filtered.x, y: filtered.y },
          landmarks: {
            nose: features.nose,
            eyeCenter: features.eyeCenter,
            leftEye: features.leftEye,
            rightEye: features.rightEye,
          },
          dx: movementX,
          dy: movementY,
          mag: movement,
          frames: state.frames,
          confidence: state.faceQuality,
          direction: currentDirection,
          cursor: nextPoint,
        };
        sampleRef.current?.(sample);
        report(now, features, sample, landmarks.length);
      } else {
        state.faceQuality = Math.max(0, state.faceQuality - 0.16);
        state.lastFeature = null;
        state.blinkFrames = 0;
        landmarksRef.current = null;
        sampleRef.current?.(sample);
        report(now, null, sample, sample.landmarksCount);
      }

      if (now - state.lastCalibrationRead > 600) {
        state.lastCalibrationRead = now;
        const latest = loadCalibration();
        if (latest.at !== calibrationRef.current.at) {
          calibrationRef.current = latest;
          setCalibrated(latest.at > 0);
          resetFilterRef.current?.();
        }
      }
    };

    const start = async () => {
      setStatus("starting");
      setCameraReady(false);
      setError(null);
      setFaceDetected(false);
      setQuality(0);
      beginStartupStage("camera");
      try {
        const videoConstraints = {
          ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "user" } }),
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 },
        };
        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
        if (cancelled) {
          stopMedia();
          return;
        }
        const video = videoRef.current;
        if (!video) throw new Error("تعذّر العثور على عنصر الكاميرا.");
        video.srcObject = stream;
        await video.play();
        if (cancelled) {
          stopMedia();
          return;
        }
        setCameraReady(true);
        beginStartupStage("model");

        const { FilesetResolver, FaceLandmarker } = await import("@mediapipe/tasks-vision");
        if (cancelled) return;
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        if (cancelled) return;
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
          outputFaceBlendshapes: true,
        });
        if (cancelled) {
          stopMedia();
          return;
        }
        clearTimeout(startupTimer);
        setStartupStage("ready");
        setStatus("live");
        raf = requestAnimationFrame(loop);
      } catch (err) {
        if (cancelled) return;
        clearTimeout(startupTimer);
        setCameraReady(false);
        setStatus("error");
        setError(currentStartupStage === "model" ? modelError() : (
          err?.message?.includes("تعذّر العثور") ? err.message : cameraError(err)
        ));
        stopMedia();
      }
    };

    start();

    return () => {
      cancelled = true;
      clearTimeout(startupTimer);
      cancelAnimationFrame(raf);
      stopMedia();
    };
  }, [deviceId, enabled, startAttempt]);

  return {
    videoRef,
    pointRef,
    landmarksRef,
    statsRef,
    status,
    startupStage,
    cameraReady,
    error,
    quality,
    faceDetected,
    landmarksCount,
    direction,
    headPosition,
    signalLost,
    calibrated,
    recenter,
    resetStats,
    retry,
  };
}
