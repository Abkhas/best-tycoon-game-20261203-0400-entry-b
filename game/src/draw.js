// Canvas primitives the renderers share: type, rounded panels, coins, and the number formats
// printed on screen ($3,214 · ×3 · 0:06). Pure drawing, no game state, no DOM beyond the ctx.

import { FONT } from './palette.js';

export const money = (n) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const signed = (n) => `${n < 0 ? '−' : '+'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const clock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function font(size, weight = '400', family = FONT.ui) {
  return `${weight} ${size}px ${family}`;
}

export function text(ctx, value, x, y, options = {}) {
  const { size = 16, weight = '400', family = FONT.ui, fill = '#0F2A3F', align = 'left', baseline = 'alphabetic', alpha = 1, shadowColor = null, shadowBlur = 0, shadowY = 0, letterSpacing = null } = options;
  ctx.save();
  ctx.font = font(size, weight, family);
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.globalAlpha *= alpha;
  if (letterSpacing !== null && 'letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing}px`;
  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowY;
  }
  ctx.fillText(value, x, y);
  ctx.restore();
  return ctx.measureText(value).width;
}

export function measure(ctx, value, size, weight = '400', family = FONT.ui) {
  ctx.save();
  ctx.font = font(size, weight, family);
  const width = ctx.measureText(value).width;
  ctx.restore();
  return width;
}

/** Text centred in a box, shrunk by 1px at a time until it fits — signs must not overflow. */
export function textFit(ctx, value, x, y, maxWidth, options = {}) {
  let size = options.size ?? 16;
  const floor = options.minSize ?? 9;
  while (size > floor && measure(ctx, value, size, options.weight ?? '400', options.family ?? FONT.ui) > maxWidth) size -= 1;
  return text(ctx, value, x, y, { ...options, size });
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function box(ctx, x, y, w, h, options = {}) {
  const { radius = 8, fill = null, stroke = null, lineWidth = 2, alpha = 1 } = options;
  ctx.save();
  ctx.globalAlpha *= alpha;
  roundRect(ctx, x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

/** A panel with a 3px ink frame and a warm drop shadow — the pier's signwriting look. */
export function panel(ctx, x, y, w, h, options = {}) {
  const { fill = '#FFF9EA', stroke = '#0F2A3F', radius = 10, lineWidth = 3, shadow = true } = options;
  if (shadow) {
    box(ctx, x + 3, y + 5, w, h, { radius, fill: 'rgba(15,42,63,0.16)' });
  }
  box(ctx, x, y, w, h, { radius, fill, stroke, lineWidth });
}

export function gradient(ctx, x, y, w, h, from, to) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** A spinning gold coin, used for money leaving a counter and arcing into the till. */
export function coin(ctx, x, y, radius, spin = 0) {
  const squash = 0.35 + Math.abs(Math.cos(spin)) * 0.65;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squash, 1);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFC63D';
  ctx.fill();
  ctx.lineWidth = Math.max(1, radius * 0.22);
  ctx.strokeStyle = '#D2911A';
  ctx.stroke();
  if (squash > 0.7) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  }
  ctx.restore();
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Mulberry32: the same seed always stages the same pier, in the browser and headless. */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
