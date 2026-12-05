// نغمات قصيرة تُسمع دائمًا حتى لو لم يكن على الجهاز صوت نطق عربي.
let ctx = null;

function audio() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!ctx) ctx = new Ctx();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function beep({ freq = 660, duration = 0.16, type = "sine", gain = 0.14, delay = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

// نغمة قصيرة عند إتمام خطوة معايرة.
export function stepChime() {
  beep({ freq: 780, duration: 0.12 });
}

// نغمة نجاح عند إتمام كل الاتجاهات.
export function successChime() {
  beep({ freq: 660, duration: 0.16 });
  beep({ freq: 880, duration: 0.16, delay: 0.16 });
  beep({ freq: 1100, duration: 0.22, delay: 0.32 });
}