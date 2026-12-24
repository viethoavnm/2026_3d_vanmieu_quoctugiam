// Hoạ tiết bề mặt sinh bằng mã: mỗi hàm trả về { map, normalMap } đã đặt sẵn tỷ lệ theo mét.
import * as THREE from 'three';
import { rng } from './kit.js';

// ---------------------------------------------------------------- nhiễu lặp biên
const NS = 512;
function noiseField(cells, seed, oct) {
  const out = new Float32Array(NS * NS), R = rng(seed);
  let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.5) {
    const g = new Float32Array(cells * cells).map(R), f = cells / NS;
    const ix = new Int32Array(NS), jx = new Int32Array(NS), tx = new Float32Array(NS);
    for (let i = 0; i < NS; i++) { const u = i * f, a = Math.floor(u), t = u - a; ix[i] = a % cells; jx[i] = (a + 1) % cells; tx[i] = t * t * (3 - 2 * t); }
    for (let y = 0; y < NS; y++) { const a = ix[y] * cells, b = jx[y] * cells, t = tx[y]; for (let x = 0; x < NS; x++) { const p = ix[x], q = jx[x], s = tx[x]; out[y * NS + x] += amp * ((g[a + p] * (1 - s) + g[a + q] * s) * (1 - t) + (g[b + p] * (1 - s) + g[b + q] * s) * t); } }
    sum += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
let NA, NB, NC;
const init = () => { if (!NA) { NA = noiseField(4, 11, 5); NB = noiseField(16, 12, 4); NC = noiseField(96, 13, 2); } };
const at = (F, x, y) => F[((y | 0) & (NS - 1)) * NS + ((x | 0) & (NS - 1))];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c, size, color) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (size) t.repeat.set(1 / size[0], 1 / size[1]);
  return t;
}
function normalFrom(H, w, h, strength) {
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) { const u = ((y + h - 1) % h) * w, v = ((y + 1) % h) * w, m = y * w; for (let x = 0; x < w; x++) {
    const l = (x + w - 1) % w, r = (x + 1) % w, dx = (H[m + l] - H[m + r]) * strength, dy = (H[v + x] - H[u + x]) * strength, k = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), i = (m + x) * 4;
    d[i] = 127.5 + dx * k; d[i + 1] = 127.5 + dy * k; d[i + 2] = 127.5 + k; d[i + 3] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
// fn(x, y, out) ghi r, g, b (0–255) và độ cao (0–1)
function paint(w, h, size, strength, fn) {
  init();
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, H = new Float32Array(w * h), o = [0, 0, 0, 0];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { fn(x, y, o); d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255; H[i] = o[3]; }
  g.putImageData(im, 0, 0);
  return { map: texture(c, size, true), normalMap: texture(normalFrom(H, w, h, strength), size, false) };
}

// bốn kênh nhiễu độc lập, 16 ô mỗi cạnh, dùng cho shader phong hoá
export function nhieu() {
  const f = [31, 32, 33, 34].map((s) => noiseField(16, s, 1)), n = NS / 2, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) d[(y * n + x) * 4 + c] = f[c][y * 2 * NS + x * 2] * 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- gạch xây, gạch lát
function bricks({ w = 512, h = 512, cols, rows, size, mortar, palette, seed, joint = 2.5, soft = 2.5, offset = 0.5, vary = 0.16, grain = 0.22, stain = 0.35, stainColor = '#3b3a30', strength = 3 }) {
  const R = rng(seed), n = cols * rows, pal = palette.map(rgb), M = rgb(mortar), D = rgb(stainColor);
  const pick = Array.from({ length: n }, () => { const c = pal[(R() * pal.length) | 0], v = 1 - vary + R() * vary * 2; return [c[0] * v, c[1] * v, c[2] * v, 0.6 + R() * 0.4]; });
  const bw = w / cols, bh = h / rows;
  return paint(w, h, size, strength, (x, y, o) => {
    const r = Math.floor(y / bh), xx = (x + (r & 1 ? offset * bw : 0)) % w, c = Math.floor(xx / bw), fx = xx - c * bw, fy = y - r * bh;
    const e = Math.min(fx, bw - fx, fy, bh - fy) + (at(NB, x * 3, y * 3) - 0.5) * 3, m = ss(joint * 0.5, joint * 0.5 + soft, e), b = pick[r * cols + c];
    const g1 = 1 + (at(NC, x, y) - 0.5) * grain * 2 + (at(NB, x + 77, y + 31) - 0.5) * grain, st = ss(0.52, 0.78, at(NA, x, y)) * stain;
    for (let i = 0; i < 3; i++) { const v = (M[i] * (1 - m) * (0.8 + 0.4 * at(NC, x, y)) + b[i] * m) * g1; o[i] = v * (1 - st) + D[i] * st; }
    o[3] = m * b[3] + at(NC, x, y) * 0.18 + at(NB, x, y) * 0.12;
  });
}
export const gachVo = () => bricks({ w: 1024, h: 512, cols: 8, rows: 12, size: [3.4, 1.7], mortar: '#8a8070', palette: ['#a65a3f', '#b86a4c', '#93503a', '#7c4a3a', '#c07c58', '#6a4a3e', '#a8654a', '#574640'], seed: 5, joint: 4, soft: 4, stain: 0.5, strength: 4 });
export const gachMoi = () => bricks({ w: 512, h: 512, cols: 8, rows: 20, size: [2.3, 1.75], mortar: '#cdbfa8', palette: ['#c08258', '#cb9168', '#b67449', '#d09d75', '#bd7f5c'], seed: 6, joint: 2.5, soft: 2, vary: 0.08, grain: 0.12, stain: 0.08, strength: 2 });
export const gachBatTrang = () => bricks({ w: 1024, h: 1024, cols: 5, rows: 10, size: [3.0, 3.0], mortar: '#6e6152', palette: ['#b87660', '#c1836c', '#a96c57', '#b58a79', '#9d7264', '#c4917b', '#a07f72'], seed: 7, joint: 4, soft: 4, vary: 0.1, grain: 0.14, stain: 0.3, stainColor: '#5a5648', strength: 2.4 });
export const datXam = () => bricks({ w: 512, h: 512, cols: 6, rows: 6, size: [2.7, 2.7], mortar: '#736d62', palette: ['#a59c8e', '#b0a798', '#978e81', '#aaa196', '#9c958c'], seed: 8, joint: 2.5, soft: 2.5, offset: 0, vary: 0.07, grain: 0.14, stain: 0.25, stainColor: '#66614f', strength: 2 });

// ---------------------------------------------------------------- vữa, đá, gỗ, cỏ, nhựa đường
export const vua = () => paint(512, 512, [3.6, 3.6], 1.6, (x, y, o) => { const a = at(NA, x, y), b = at(NB, x * 2, y * 2), c = at(NC, x, y), v = 226 + (a - 0.5) * 46 + (b - 0.5) * 26 + (c - 0.5) * 18, s = ss(0.6, 0.85, b) * 14; o[0] = v - s * 0.6; o[1] = v - 2 - s * 0.7; o[2] = v - 7 - s; o[3] = b * 0.5 + c * 0.35; });
export const da = () => paint(512, 512, [2.2, 2.2], 2.2, (x, y, o) => { const a = at(NA, x + 90, y), b = at(NB, x, y + 40), c = at(NC, x, y), v = 205 + (a - 0.5) * 60 + (b - 0.5) * 34 + (c - 0.5) * 60; o[0] = v; o[1] = v - 1; o[2] = v - 6; o[3] = b * 0.5 + c * 0.5; });
export const daDeo = () => paint(512, 512, [1.3, 1.3], 1.5, (x, y, o) => { const a = at(NA, x + 40, y + 9), b = at(NB, x + 70, y), c = at(NC, x, y), r = ss(0.66, 0.84, at(NC, x + 200, y * 0.5 + 31)) * 20, v = 214 + (a - 0.5) * 22 + (b - 0.5) * 26 + (c - 0.5) * 44 - r; o[0] = v; o[1] = v - 1; o[2] = v - 4; o[3] = b * 0.35 + c * 0.45 - r * 0.012; });
export const go = (len = 2.4) => paint(256, 512, [0.9, len], 1.6, (x, y, o) => { const w = at(NA, x * 2, y * 0.35) * 40, g = Math.sin((x + w) * 0.42) * 0.5 + 0.5, f = at(NC, x * 2, y * 0.12), b = at(NB, x, y * 0.3), v = 176 + g * 26 + (f - 0.5) * 70 + (b - 0.5) * 50; o[0] = v; o[1] = v * 0.97; o[2] = v * 0.93; o[3] = f * 0.6 + g * 0.3; });
export const co = () => paint(512, 512, [7, 7], 3.2, (x, y, o) => { const a = at(NA, x, y), b = at(NB, x * 2, y * 2), c = at(NC, x, y), d = at(NC, x * 2 + 9, y), v = 0.62 + (a - 0.5) * 0.5 + (b - 0.5) * 0.4 + (c - 0.5) * 0.7, y2 = ss(0.5, 0.8, b) * 0.35; o[0] = (112 + y2 * 80) * v; o[1] = (142 + y2 * 36) * v; o[2] = 62 * v; o[3] = c * 0.6 + d * 0.4; });
export const nhua = () => paint(512, 512, [4, 4], 1.8, (x, y, o) => { const a = at(NA, x, y), c = at(NC, x, y), s = c > 0.78 ? 34 : 0, v = 92 + (a - 0.5) * 26 + (c - 0.5) * 44 + s; o[0] = v; o[1] = v - 1; o[2] = v - 2; o[3] = c; });
// mái nhìn xa: 8 cột × 8 hàng ngói mũi hài
export const ngoi = () => {
  const R = rng(9), T = Array.from({ length: 64 }, () => 0.8 + R() * 0.4), q = 64;
  return paint(512, 512, null, 5, (x, y, o) => {
    const yy = 511 - y, r = Math.floor(yy / q), f = (yy % q) / q, off = r & 1 ? q / 2 : 0, xx = (x + off) % 512, c = Math.floor(xx / q), u = (xx % q) / q - 0.5;
    const tip = 0.12 + 0.2 * Math.pow(Math.abs(u) * 2, 2.4), edge = ss(tip - 0.06, tip + 0.04, f), gap = 1 - ss(0.44, 0.5, Math.abs(u)) * 0.35, v = T[r * 8 + c] * (0.42 + 0.58 * edge) * gap * (0.86 + 0.28 * at(NB, x, y)) * (1.04 - f * 0.12);
    o[0] = 176 * v; o[1] = 88 * v; o[2] = 56 * v; o[3] = edge * (1 - f * 0.55);
  });
};

// ---------------------------------------------------------------- chạm nổi hoa lá, vẽ nét rồi suy ra pháp tuyến
function relief(w, h, draw, strength) {
  const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  const stroke = (path, r) => { for (let i = 0; i < 7; i++) { const t = i / 6, v = Math.round(60 + 195 * Math.sqrt(t)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = r * 2 * (1 - t * 0.86); g.beginPath(); path(g); g.stroke(); } };
  draw(stroke, g);
  const d = g.getImageData(0, 0, w, h).data, H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
  const m = canvas(w, h), mg = m.getContext('2d'), im = mg.createImageData(w, h); init();
  for (let i = 0; i < H.length; i++) { const x = i % w, y = (i / w) | 0, v = 150 + H[i] * 78 + (at(NB, x, y) - 0.5) * 40; im.data[i * 4] = v; im.data[i * 4 + 1] = v - 2; im.data[i * 4 + 2] = v - 8; im.data[i * 4 + 3] = 255; }
  mg.putImageData(im, 0, 0);
  return { map: texture(m, null, true), normalMap: texture(normalFrom(H, w, h, strength), null, false) };
}
const spiral = (g, cx, cy, r, turns, dir, a0) => { for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + dir * t * turns * Math.PI * 2, q = r * (1 - t * 0.86); i ? g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) : g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } };
export const chamNoi = () => relief(256, 1024, (stroke) => {
  const W = 256, H = 1024;
  stroke((g) => { for (let y = 40; y <= H - 40; y += 8) { const x = W / 2 + Math.sin(y * 0.0195) * 46; y === 40 ? g.moveTo(x, y) : g.lineTo(x, y); } }, 9);
  for (let i = 0; i < 9; i++) { const y = 90 + i * 104, s = i & 1 ? 1 : -1, x = W / 2 + Math.sin(y * 0.0195) * 46; stroke((g) => spiral(g, W / 2 - s * 58, y + 8, 36, 1.5, s, s > 0 ? 0 : Math.PI), 7); stroke((g) => spiral(g, W / 2 + s * 70, y + 52, 24, 1.3, -s, 0.6), 5.5); for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; stroke((g) => { g.moveTo(x + Math.cos(a) * 5, y + 48 + Math.sin(a) * 5); g.lineTo(x + Math.cos(a) * 21, y + 48 + Math.sin(a) * 21); }, 6); } }
}, 3.2);
export const vanMay = () => relief(1024, 128, (stroke) => { for (let i = 0; i < 8; i++) { const x = 64 + i * 128, s = i & 1 ? 1 : -1; stroke((g) => spiral(g, x, 64, 34, 1.5, s, 0), 7); stroke((g) => { g.moveTo(x + 34, 64); g.bezierCurveTo(x + 60, 64 - s * 50, x + 70, 64 + s * 50, x + 98, 64); }, 7); stroke((g) => spiral(g, x + 66, 64 + s * 30, 15, 1.1, -s, 1), 5); } }, 3);

export function coNguSac() {
  const q = 256, c = canvas(q * 4, q), g = c.getContext('2d');
  [['#d3261f', '#f2c21b', '#1f8a4a', '#f4efe2', '#2b4fa8', '#d3261f'], ['#f2c21b', '#d3261f', '#f4efe2', '#2b4fa8', '#1f8a4a', '#d3261f'], ['#d94f8c', '#f2c21b', '#1f8a4a', '#d3261f', '#f2c21b', '#1f8a4a'], ['#d3261f', '#f2c21b', '#2b4fa8', '#f2c21b', '#1f8a4a', '#e06a1c']].forEach((col, v) => {
    const x0 = v * q; g.fillStyle = col[5]; g.beginPath(); g.moveTo(x0 + 2, 6); const n = 9;
    for (let i = 0; i <= n; i++) g.lineTo(x0 + 10 + ((q - 40) * i) / n, i & 1 ? 16 : 5);
    for (let i = 0; i <= n; i++) g.lineTo(x0 + (i & 1 ? q - 22 : q - 5), 14 + ((q - 40) * i) / n);
    for (let i = n; i >= 0; i--) g.lineTo(x0 + 10 + ((q - 40) * i) / n, i & 1 ? q - 20 : q - 4);
    g.lineTo(x0 + 2, q - 12); g.closePath(); g.fill();
    for (let i = 4; i >= 0; i--) { const m = 26 + (4 - i) * 20; g.fillStyle = col[i]; g.fillRect(x0 + m - 18, m, q - m * 2 + 10, q - m * 2); }
  });
  const t = texture(c, null, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// ---------------------------------------------------------------- lá cây: tấm 4 × 2 ô, nền trong suốt; màu xanh lấy từ màu đỉnh
export const LEAF = { broad: [0, 1], small: [1, 1], needle: [2, 1], rosette: [3, 1], flower: [0, 0], grass: [1, 0], palm: [2, 0], solid: [3, 0] };
export function laCay() {
  const q = 256, W = q * 4, H = q * 2, c = canvas(W, H), g = c.getContext('2d'), R = rng(21);
  const leaf = (x, y, a, L, w, v) => { // lá nhọn hai đầu, gân giữa sáng
    g.save(); g.translate(x, y); g.rotate(a);
    const s = Math.round(v), gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgb(${s * 0.72 | 0},${s * 0.72 | 0},${s * 0.72 | 0})`); gr.addColorStop(1, `rgb(${s},${s},${s})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.42, -w, L, 0); g.quadraticCurveTo(L * 0.42, w, 0, 0); g.fill();
    g.strokeStyle = `rgba(255,255,255,.35)`; g.lineWidth = Math.max(0.8, w * 0.12); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.9, 0); g.stroke(); g.restore();
  };
  const cell = (cx, cy, fn) => { g.save(); g.beginPath(); g.rect(cx * q, cy * q, q, q); g.clip(); g.translate(cx * q + q / 2, cy * q + q / 2); fn(); g.restore(); };
  cell(0, 0, () => { for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 74, L = 40 + R() * 22; leaf(Math.cos(a) * d, Math.sin(a) * d, a + (R() - 0.5) * 1.5, L, 11 + R() * 5, 150 + R() * 105); } });
  cell(1, 0, () => { for (let i = 0; i < 190; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 104, L = 17 + R() * 9; leaf(Math.cos(a) * d, Math.sin(a) * d, R() * 6.283, L, 6 + R() * 3, 145 + R() * 110); } });
  cell(2, 0, () => { g.strokeStyle = '#8a8a8a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-126, 0); g.lineTo(112, 0); g.stroke(); for (let i = 0; i < 210; i++) { const t = i / 210, x = -124 + t * 238, s = i & 1 ? 1 : -1, L = 54 * Math.sqrt(1 - t * 0.86) * (0.75 + R() * 0.4); leaf(x, 0, s * (0.85 + R() * 0.35), L, 3.2, 140 + R() * 110); } });
  cell(3, 0, () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) leaf(0, 0, (i / 10) * 6.283 + k * 0.33 + R() * 0.18, 118 - k * 34, 21 - k * 3, 165 + k * 45 + R() * 40); });
  cell(0, 1, () => { for (let i = 0; i < 34; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 98, x = Math.cos(a) * d, y = Math.sin(a) * d, r = 11 + R() * 7, b = R() * 6; for (let j = 0; j < 5; j++) { const v = 205 + R() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + Math.cos(b + j * 1.2566) * r * 0.55, y + Math.sin(b + j * 1.2566) * r * 0.55, r * 0.55, r * 0.36, b + j * 1.2566, 0, 7); g.fill(); } g.fillStyle = '#b8b8b8'; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); } });
  cell(1, 1, () => { for (let i = 0; i < 44; i++) { const x = (R() - 0.5) * 120, L = 120 + R() * 110; leaf(x, 126, -Math.PI / 2 + (R() - 0.5) * 0.9 + x * 0.004, L, 5 + R() * 3, 140 + R() * 115); } });
  cell(2, 1, () => { g.strokeStyle = '#a5a5a5'; g.lineWidth = 6; g.beginPath(); g.moveTo(-126, 0); g.lineTo(118, 0); g.stroke(); for (let i = 0; i < 74; i++) { const t = i / 74, x = -108 + t * 224, s = i & 1 ? 1 : -1; leaf(x, 0, s * (0.62 + (1 - t) * 0.35), 96 * Math.sin(0.5 + t * 2.3) + 18, 6.5, 150 + R() * 105); } });
  cell(3, 1, () => { g.fillStyle = '#3c3c3c'; g.fillRect(-q / 2, -q / 2, q, q); for (let i = 0; i < 620; i++) leaf((R() - 0.5) * q, (R() - 0.5) * q, R() * 6.283, 26 + R() * 12, 8 + R() * 3, 60 + (i / 620) * 130 + R() * 60); });
  // Đổ màu lá vào vùng trong suốt để mipmap không kéo viền đen; lật dọc cho khớp uv
  const src = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, a = src[i + 3]; for (let e = 0; e < 3; e++) out[j + e] = a > 40 ? src[i + e] : 190; out[j + 3] = a; }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
// thảm lá nhỏ khép kín cho hàng rào cắt tỉa
export const thamLa = () => {
  const n = 512, c = canvas(n, n), g = c.getContext('2d'), R = rng(22); g.fillStyle = '#262626'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) { const v = (50 + (i / 5200) * 150 + R() * 55) | 0, x = R() * n, y = R() * n, a = R() * 6.283, L = 13 + R() * 9; g.fillStyle = `rgb(${v},${v},${v})`; for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { if (x + dx < -24 || x + dx > n + 24 || y + dy < -24 || y + dy > n + 24) continue; g.beginPath(); g.ellipse(x + dx, y + dy, L * 0.5, L * 0.26, a, 0, 7); g.fill(); } }
  const d = g.getImageData(0, 0, n, n).data, H = new Float32Array(n * n); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
  return { map: texture(c, [1.5, 1.5], true), normalMap: texture(normalFrom(H, n, n, 2.2), [1.5, 1.5], false) };
};
export const voCay = () => paint(256, 512, [1.1, 2.2], 5, (x, y, o) => { const w = at(NA, x * 2, y * 0.7) * 46, f = Math.abs(Math.sin((x + w) * 0.098)), c = at(NC, x * 2, y * 0.35), b = at(NB, x, y), r = Math.pow(f, 0.6), v = 88 + r * 92 + (c - 0.5) * 70 + (b - 0.5) * 40; o[0] = v; o[1] = v * 0.95; o[2] = v * 0.88; o[3] = r * 0.7 + c * 0.4; });
