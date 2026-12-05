// تقدير إزاحة الصورة بين إطارين متتاليين من الكاميرا.
// الطريقة: إسقاطات الصفوف والأعمدة داخل منطقة الوجه + ارتباط معياري (NCC) مع تحسين تحت البكسل.
// النتيجة إزاحة حقيقية بالبكسل (لا تعتمد على سطوع الإضاءة) ودرجة ثقة لكل محور.

export const FRAME_W = 160;
export const FRAME_H = 120;

const X0 = 0.1;
const X1 = 0.9;
const Y0 = 0.08;
const Y1 = 0.92;
const MAX_SHIFT_X = 12;
const MAX_SHIFT_Y = 10;

export function buildProfiles(gray) {
  const cols = new Float32Array(FRAME_W);
  const rows = new Float32Array(FRAME_H);
  const x0 = Math.round(FRAME_W * X0);
  const x1 = Math.round(FRAME_W * X1);
  const y0 = Math.round(FRAME_H * Y0);
  const y1 = Math.round(FRAME_H * Y1);

  for (let y = y0; y < y1; y++) {
    const base = y * FRAME_W;
    let rowSum = 0;
    for (let x = x0; x < x1; x++) {
      const v = gray[base + x];
      cols[x] += v;
      rowSum += v;
    }
    rows[y] = rowSum;
  }
  return { cols, rows };
}

function correlation(a, b, shift, lo, hi) {
  const start = Math.max(lo, lo - shift);
  const end = Math.min(hi, hi - shift);
  const n = end - start;
  if (n < 12) return 0;

  let sa = 0;
  let sb = 0;
  let saa = 0;
  let sbb = 0;
  let sab = 0;
  for (let i = start; i < end; i++) {
    const va = a[i];
    const vb = b[i + shift];
    sa += va;
    sb += vb;
    saa += va * va;
    sbb += vb * vb;
    sab += va * vb;
  }
  const cov = sab / n - (sa / n) * (sb / n);
  const varA = saa / n - (sa / n) ** 2;
  const varB = sbb / n - (sb / n) ** 2;
  if (varA < 1 || varB < 1) return 0;
  return cov / Math.sqrt(varA * varB);
}

function bestShift(a, b, lo, hi, maxShift) {
  const scores = [];
  let best = -maxShift;
  let bestScore = -1;
  for (let s = -maxShift; s <= maxShift; s++) {
    const v = correlation(a, b, s, lo, hi);
    scores[s + maxShift] = v;
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  // تحسين تحت البكسل عبر قطع مكافئ حول القمة
  const at = best + maxShift;
  const left = scores[at - 1];
  const right = scores[at + 1];
  let shift = best;
  if (left !== undefined && right !== undefined) {
    const denom = left - 2 * bestScore + right;
    if (Math.abs(denom) > 1e-6) shift = best + (0.5 * (left - right)) / denom;
  }
  return { shift, score: bestScore };
}

export function estimateShift(prev, curr) {
  const loX = Math.round(FRAME_W * X0);
  const hiX = Math.round(FRAME_W * X1);
  const loY = Math.round(FRAME_H * Y0);
  const hiY = Math.round(FRAME_H * Y1);

  const x = bestShift(prev.cols, curr.cols, loX, hiX, MAX_SHIFT_X);
  const y = bestShift(prev.rows, curr.rows, loY, hiY, MAX_SHIFT_Y);

  return {
    dx: x.shift / (hiX - loX),
    dy: y.shift / (hiY - loY),
    scoreX: x.score,
    scoreY: y.score,
  };
}

function alphaFor(dt, cutoff) {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
}

class LowPass {
  constructor() {
    this.value = null;
  }
  filter(x, alpha) {
    this.value = this.value === null ? x : this.value + alpha * (x - this.value);
    return this.value;
  }
}

/**
 * مرشّح One Euro: تنعيم قوي عند السكون (يمنع الاهتزاز)
 * واستجابة سريعة عند الحركة (يمنع التأخر عن النظر).
 */
export class OneEuro {
  constructor({ minCutoff = 1.2, beta = 0.6, dCutoff = 1 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.low = new LowPass();
    this.derivative = new LowPass();
    this.prev = null;
  }
  filter(x, dt) {
    const step = dt > 0 ? dt : 1 / 30;
    const raw = this.prev === null ? 0 : (x - this.prev) / step;
    this.prev = x;
    const edx = this.derivative.filter(raw, alphaFor(step, this.dCutoff));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.low.filter(x, alphaFor(step, cutoff));
  }
}