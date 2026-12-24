// Từng công trình, dựng quanh gốc riêng với mặt trước quay về +z (hướng Nam).
import * as THREE from 'three';
import { Kit, xf, shape, archPts } from './kit.js';
import { Roof, PALETTE } from './roof.js';
import { plinth, steps, column, frame, brackets, gableWall, doorBay, fretWindow, panelFrame, cornice, archedWall, archTrim, woodRail } from './parts.js';

import { label } from './labels.js';
import { corners, kimNoc, matTroi, rongChau, rongCuon, caChep, hoLo, dauDao, curl, bupPhuong, nghe } from './ornaments.js';
import { chuong, trong, denLong, denLau, hacRua, huongAn, cuaVong } from './props.js';
import { datBia } from './bia.js';

const PI = Math.PI;
const top = (r, h) => r.at(0, 0, r.B).y + h; // đỉnh bờ nóc
const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const both = (fn) => { fn(1); fn(-1); };

// lợp mái trọn gói
const FAR = { moi: '#e9dcd4', vua: '#d8c8bd', cu: '#95897c' };
function cover(k, roof, { age = 'vua', seed = 1, under = 'woodRed', tint = FAR[age], tubes = false, rafter = true, ...ridge } = {}) {
  roof.surface(k, { under, fascia: under, rafter, tint });
  tubes ? roof.tubes(k, { palette: PALETTE[age], seed }) : roof.tiles(k, { palette: PALETTE[age], seed });
  roof.ridges(k, { gable: under, ...ridge });
  return roof;
}

// ------------------------------------------------------------------ Văn Miếu Môn
export function vanMieuMon(mats) {
  const k = new Kit('vanMieuMon'), S = 'stuccoOld', W = 7.3, D = 6.2, H = 4.1;
  k.box('stone', 9.2, 0.16, 7.6, 0, 0, 0, { bevel: 0.03 });
  archedWall(k, S, W, H, D, [{ w: 2.2, h: 3.25 }], xf());
  both((s) => k.in(xf(0, 0, 0, s > 0 ? 0 : PI), () => {
    archTrim(k, S, 2.2, 3.25, 0.2, 0.14, xf(0, 0, D / 2 + 0.04));
    for (const x of [-1.72, 1.72]) k.box(S, 0.44, 3.9, 0.16, x, 0, D / 2 + 0.06, { bevel: 0.02 });
    for (const x of [-2.7, 2.7]) {
      if (s > 0) fretWindow(k, x, 1.25, D / 2, 0.98, 1.4, { key: S });
      else { k.slab('woodRed', shape(archPts(0.8, 2.1)), 0.06, xf(x, 0.15, D / 2 + 0.02)); archTrim(k, S, 0.8, 2.1, 0.12, 0.1, xf(x, 0.15, D / 2 + 0.03)); }
      panelFrame(k, x, 2.98, D / 2, 1.3, 0.62, { key: S });
    }
  }));
  // cánh cửa gỗ mở sang hai bên lòng vòm
  both((s) => k.box('woodRed', 0.08, 2.7, 1.0, s * 1.02, 0.16, D / 2 - 0.7));
  cornice(k, W, D, 3.78, [[0.05, 0, 0.09], [0.13, 0.09, 0.1], [0.22, 0.19, 0.12]], S);
  k.box('stone', W - 0.2, 0.04, D - 0.2, 0, 4.1, 0);
  // bốn trụ góc
  both((sx) => both((sz) => {
    const x = sx * (W / 2 + 0.22), z = sz * (D / 2 - 0.05);
    k.square(S, [[0.56, 0], [0.56, 0.3], [0.48, 0.4], [0.48, 0.55], [0.38, 0.66], [0.38, 4.08], [0.44, 4.14], [0.5, 4.24], [0.5, 4.34], [0.41, 4.42], [0.41, 5.2], [0.46, 5.26], [0.58, 5.36], [0.58, 5.46], [0.44, 5.54], [0.36, 5.62], [0.5, 5.8], [0.46, 5.98], [0.3, 6.08], [0, 6.08]], x, 0, z);
    for (const r of [0, 1, 2, 3]) k.in(xf(x, 0, z, (r * PI) / 2), () => panelFrame(k, 0, 4.48, 0.41, 0.68, 0.64, { key: S, t: 0.06, d: 0.04 }));
  }));
  // lan can sân thượng
  both((s) => {
    k.in(xf(0, 4.1, 0, s > 0 ? 0 : PI), () => {
      const z = D / 2 - 0.02;
      for (const x of [-1.72, 1.72]) k.box(S, 0.32, 1.02, 0.34, x, 0, z, { bevel: 0.02 });
      k.box(S, 3.1, 0.62, 0.16, 0, 0.1, z); panelFrame(k, 0, 0.14, z + 0.08, 2.3, 0.54, { key: S, d: 0.05 }); k.add('carvedOld', new THREE.PlaneGeometry(2.2, 0.44), xf(0, 0.41, z + 0.09), { uv: 'own' });
      k.box(S, W, 0.1, 0.26, 0, 0, z); k.box(S, W, 0.13, 0.3, 0, 0.74, z, { bevel: 0.02 });
      for (const sx of [-1, 1]) lattice(k, S, sx * 2.62, 0.1, z, 1.44, 0.64);
    });
    k.in(xf(s * (W / 2 - 0.02), 4.1, 0, s * PI / 2), () => {
      k.box(S, D - 0.8, 0.1, 0.26, 0, 0, 0); k.box(S, D - 0.8, 0.13, 0.3, 0, 0.74, 0, { bevel: 0.02 });
      for (const x of [-1.75, 0, 1.75]) lattice(k, S, x, 0.1, 0, 1.6, 0.64);
      for (const x of [-0.88, 0.88]) k.box(S, 0.2, 0.84, 0.3, x, 0, 0);
    });
  });
  // lầu trên
  const W2 = 5.3, D2 = 4.1, y = 4.14, H2 = 2.85;
  both((s) => {
    archedWall(k, S, W2, H2, 0.42, [{ w: 1.16, h: 2.08 }, { w: 0.72, h: 1.82, x: -1.72 }, { w: 0.72, h: 1.82, x: 1.72 }], xf(0, y, s * (D2 / 2 - 0.21)));
    archedWall(k, S, D2 - 0.84, H2, 0.42, [{ w: 1.0, h: 1.95 }], xf(s * (W2 / 2 - 0.21), y, 0, PI / 2));
    k.in(xf(0, y, 0, s > 0 ? 0 : PI), () => {
      archTrim(k, S, 1.16, 2.08, 0.13, 0.08, xf(0, 0, D2 / 2 + 0.03));
      for (const x of [-1.72, 1.72]) archTrim(k, S, 0.72, 1.82, 0.1, 0.08, xf(x, 0, D2 / 2 + 0.03));
      for (const x of [-2.5, -1.12, -0.88, 0.88, 1.12, 2.5]) k.box(S, 0.2, 2.62, 0.1, x, 0, D2 / 2 + 0.04, { bevel: 0.015 });
    });
  });
  k.box('dark', W2 - 0.3, 0.1, D2 - 0.3, 0, y + H2 - 0.08, 0);
  cornice(k, W2, D2, y + H2 - 0.2, [[0.05, 0, 0.08], [0.12, 0.08, 0.09]], S);
  const r1 = new Roof({ type: 'skirt', A: 3.35, B: 2.75, c: 0.95, rise: 0.42, y: 7.02, lift: 0.6, flare: 0.22, liftD: 2.6, thick: 0.14 });
  cover(k, r1, { age: 'vua', seed: 11, under: S, rafter: false, key: S, hw: 0.2, hh: 0.2, tip: 0.35, tipRise: 0.4 });
  k.box(S, 4.8, 0.95, 3.6, 0, 7.28, 0);
  both((s) => k.in(xf(0, 0, 0, s > 0 ? 0 : PI), () => { panelFrame(k, 0, 7.5, 1.8, 2.3, 0.6, { key: S }); for (const x of [-1.78, 1.78]) panelFrame(k, x, 7.5, 1.8, 1.05, 0.6, { key: S }); }));
  cornice(k, 4.8, 3.6, 8.1, [[0.06, 0, 0.08], [0.14, 0.08, 0.08]], S);
  const r2 = new Roof({ type: 'xieshan', A: 3.05, B: 2.45, c: 0.8, rise: 1.0, y: 8.24, lift: 0.55, flare: 0.2, liftD: 2.2, go: 0.2, ridgeLift: 0.25, thick: 0.14 });
  cover(k, r2, { age: 'vua', seed: 12, under: S, rafter: false, key: S, w: 0.26, h: 0.3, hw: 0.2, hh: 0.2, tip: 0.35, tipRise: 0.4, board: S });
  corners(k, r1, S, 0.62, { tip: 0.35, tipRise: 0.4 }); corners(k, r2, S, 0.58, { tip: 0.35, tipRise: 0.4 });
  const yr = top(r2, 0.26);
  matTroi(k, S, 0, yr, 0.8, S); both((s) => rongCuon(k, S, xf(s * 1.75, yr - 0.02, 0, s > 0 ? PI : 0), 0.92));
  both((sx) => both((sz) => bupPhuong(k, S, sx * (W / 2 + 0.22), 6.04, sz * (D / 2 - 0.05), 0.95)));
  chuong(k, 0, 4.5, 0, 1.25); k.box('woodDark', 0.16, 0.18, 3.4, 0, 6.2, 0);
  label(k, 'vmm', 0.5, 0, 7.8, 1.83);
  both((s) => { panelFrame(k, s * 3.87, 0.95, D / 2 + 0.33, 0.44, 2.9, { key: S, t: 0.045, d: 0.035 }); label(k, s > 0 ? 'vmL' : 'vmR', 2.9, s * 1.72, 2.1, D / 2 + 0.15); denLong(k, s * 3.0, 3.9, D / 2 + 0.75, 1.05); });
  return k;
}

// lưới mắt cáo chéo
export function lattice(k, key, x, y, z, w, h, d = 0.07) {
  k.box(key, w, 0.05, d, x, y, z); k.box(key, w, 0.05, d, x, y + h - 0.05, z);
  const step = 0.2, n = Math.ceil((w + h) / step), L = h * Math.SQRT2;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const c = -w / 2 - h / 2 + (i + 0.5) * step;
    if (c - h / 2 < -w / 2 - 0.02 || c + h / 2 > w / 2 + 0.02) continue;
    k.add(`${key}~`, new THREE.BoxGeometry(0.045, L, d * 0.7), xf(x + c, y + h / 2, z, 0, 0, s * PI / 4));
  }
}

// ------------------------------------------------------------------ cổng phụ
export function sideGate(mats) { // Tả Môn, Hữu Môn
  const k = new Kit('sideGate'), S = 'stuccoOld';
  archedWall(k, S, 2.1, 2.75, 1.5, [{ w: 0.95, h: 2.05 }], xf());
  k.box('woodRed', 0.96, 2.06, 0.08, 0, 0, 0.1);
  both((s) => { archTrim(k, S, 0.95, 2.05, 0.1, 0.08, xf(0, 0, s * 0.77)); for (const x of [-0.93, 0.93]) k.box(S, 0.24, 2.6, 0.1, x, 0, s * 0.78, { bevel: 0.015 }); });
  cornice(k, 2.1, 1.5, 2.6, [[0.05, 0, 0.07], [0.12, 0.07, 0.08]], S);
  cover(k, new Roof({ type: 'skirt', A: 1.42, B: 1.08, c: 0.42, rise: 0.2, y: 2.78, lift: 0.3, flare: 0.1, liftD: 1.1, thick: 0.1 }), { seed: 21, under: S, rafter: false, key: S, hw: 0.13, hh: 0.13, tip: 0.18, tipRise: 0.22 });
  k.box(S, 1.95, 0.52, 1.26, 0, 2.9, 0);
  both((s) => k.in(xf(0, 0, 0, s > 0 ? 0 : PI), () => panelFrame(k, 0, 3.0, 0.63, 1.2, 0.34, { key: S, t: 0.05, d: 0.04 })));
  cover(k, new Roof({ type: 'xieshan', A: 1.28, B: 0.94, c: 0.32, rise: 0.42, y: 3.42, lift: 0.28, flare: 0.1, liftD: 0.95, go: 0.12, ridgeLift: 0.12, thick: 0.1 }), { seed: 22, under: S, rafter: false, key: S, w: 0.16, h: 0.18, hw: 0.13, hh: 0.13, tip: 0.18, tipRise: 0.22, board: S });
  both((s) => dauDao(k, S, xf(s * 1.05, 4.02, 0, s > 0 ? 0 : PI), 0.36));
  return k;
}

export function archGate(mats, { w = 3.1, h = 3.1, d = 1.1, aw = 1.35, ah = 2.5, top = 'cuon', door = true, key = 'stucco', text = null } = {}) {
  const k = new Kit('archGate');
  archedWall(k, key, w, h, d, [{ w: aw, h: ah }], xf());
  both((s) => {
    archTrim(k, key, aw, ah, 0.13, 0.08, xf(0, 0, s * (d / 2 + 0.02)));
    for (const x of [-1, 1]) k.box(key, 0.32, h, 0.12, x * (w / 2 - 0.16), 0, s * (d / 2 + 0.05), { bevel: 0.02 });
  });
  if (door) both((s) => k.box('woodRed', 0.06, ah - 0.35, aw * 0.46, s * (aw / 2 - 0.05), 0, -d / 2 + 0.05));
  cornice(k, w, d, h - 0.08, [[0.06, 0, 0.08], [0.15, 0.08, 0.1]], key);
  if (top === 'cuon') {
    const a = w * 0.4, pts = [[-a, 0], [a, 0], [a, 0.32], [a * 0.86, 0.42], [a * 0.74, 0.72]];
    for (let i = 0; i <= 10; i++) { const t = (i / 10) * PI; pts.push([Math.cos(t) * a * 0.62, 0.76 + Math.sin(t) * 0.42]); }
    pts.push([-a * 0.74, 0.72], [-a * 0.86, 0.42], [-a, 0.32]);
    k.slab(key, shape(pts), 0.55, xf(0, h + 0.1, 0), { bevel: 0.03 });
    both((s) => k.in(xf(0, 0, 0, s > 0 ? 0 : PI), () => panelFrame(k, 0, h + 0.2, 0.3, a * 1.1, 0.42, { key, t: 0.05, d: 0.03 })));
  } else if (top === 'mai') {
    const r = new Roof({ type: 'gable', A: w / 2 + 0.28, B: d / 2 + 0.38, rise: 0.62, y: h + 0.1, sag: 0.5, ridgeLift: 0.3, thick: 0.12 });
    cover(k, r, { age: 'cu', seed: 31, under: key, rafter: false, key, w: 0.24, h: 0.26 });
  } else if (top === 'cuonThu') {
    k.box(key, w + 0.1, 0.72, d * 0.7, 0, h + 0.1, 0); cornice(k, w + 0.1, d * 0.7, h + 0.78, [[0.05, 0, 0.07], [0.14, 0.07, 0.09]], key);
    both((s) => k.in(xf(0, 0, 0, s > 0 ? 0 : PI), () => panelFrame(k, 0, h + 0.2, d * 0.35, 1.3, 0.5, { key, t: 0.06, d: 0.05 })));
    const y = h + 0.94;
    for (const s of [-1, 1]) { k.box(key, 0.34, 0.75, 0.34, s * (w / 2 - 0.12), y, 0, { bevel: 0.02 }); k.square(key, [[0.17, 0], [0.24, 0.06], [0.24, 0.12], [0.12, 0.2], [0, 0.2]], s * (w / 2 - 0.12), y + 0.75, 0); }
    const c = []; for (let i = 0; i <= 18; i++) { const t = (i / 18) * PI; c.push([Math.cos(t) * 0.72, 0.18 + Math.sin(t) * 0.78]); }
    k.slab(key, shape([[-0.72, 0], [0.72, 0], ...c]), 0.24, xf(0, y, 0), { bevel: 0.04 });
    // hai cánh hồi văn giật cấp xuống tường lan can
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(key, 0.34, h - 1.5 - i * 0.52 + 0.45, 0.26, s * (w / 2 + 0.17 + i * 0.34), 1.5, 0, { bevel: 0.02 });
  }
  if (text) both((s) => label(k, text, top === 'cuonThu' ? 0.42 : 0.34, 0, top === 'cuonThu' ? h + 0.45 : top === 'cuon' ? h + 0.51 : ah + 0.36, s * (top === 'cuonThu' ? d * 0.35 + 0.02 : top === 'cuon' ? 0.32 : d / 2 + 0.06), s > 0 ? 0 : PI));
  if (top === 'cuonThu') both((s) => { curl(k, key, xf(0.02, h + 1.4, s * 0.15), { r: 0.3, t: 0.06, turns: 1.6, lead: [[-0.4, -0.2], [-0.2, -0.3]] }); });
  return k;
}

// ------------------------------------------------------------------ Đại Trung Môn
export function daiTrungMon(mats) {
  const k = new Kit('daiTrungMon');
  plinth(k, 10.3, 7.2, 0.72, { key: 'stuccoOld' });
  both((s) => steps(k, 0, s * 3.68, 3.4, 0.72, { dir: s }));
  const r = new Roof({ A: 4.6, B: 3.6, rise: 2.6, y: 3.25, sag: 0.14 });
  const xs = [-3.95, -1.5, 1.5, 3.95];
  frame(k, r, xs, [-2.6, -1.0, 1.0, 2.6], 0.73, { r: 0.16 });
  both((s) => { brackets(k, r, xs, s * 2.6); gableWall(k, r, s * 4.72, { y0: 0.2 }); });
  cover(k, r, { age: 'cu', seed: 41, key: 'ridgeWhite', w: 0.32, h: 0.36 });
  const yr = top(r, 0.32), K = 'ridgeWhite';
  hoLo(k, K, 0, yr, 0.95); both((s) => {
    caChep(k, K, xf(s * 1.4, yr, 0, s > 0 ? PI : 0), 1.0);
    curl(k, K, xf(s * 2.25, yr + 0.2, 0), { r: 0.17, t: 0.06, dir: s, lead: [[-0.7, -0.2], [-0.3, -0.2]] }); curl(k, K, xf(s * 2.72, yr + 0.17, 0), { r: 0.14, t: 0.055, dir: -s, lead: [[-0.6, -0.17], [-0.3, -0.17]] });
    // dải hồi văn cao dần ra đầu hồi
    for (let i = 0; i < 4; i++) { const x = s * (3.12 + i * 0.36), h = 0.3 + i * 0.05; for (const [dx, y0, w, hh] of [[0, 0, 0.07, h], [0.13, h - 0.07, 0.3, 0.07], [0.25, h * 0.38, 0.07, h * 0.62], [0.17, h * 0.38, 0.18, 0.07]]) k.box(K, w, hh, 0.13, x + s * dx, yr - 0.03 + y0, 0); }
    for (const z of [-1, 1]) dauDao(k, K, xf(s * 4.72, r.at(0, 0, 0.12).y + 1.35, z * 3.58, z > 0 ? -PI / 2 : PI / 2), 0.62);
    label(k, 'dtm', 0.46, 0, 2.98, s * 2.74, s > 0 ? 0 : PI); for (const x of [-2.72, 0, 2.72]) denLong(k, x, 2.42, s * 2.95, x ? 0.75 : 0.9);
  });
  return k;
}

// ------------------------------------------------------------------ Khuê Văn Các
export function khueVanCac(mats) {
  const k = new Kit('khueVanCac'), R = 'woodRed', P = 0.72;
  plinth(k, 9.6, 8.8, P);
  both((s) => steps(k, 0, s * 4.48, 3.6, P, { dir: s }));
  // bốn trụ gạch vuông
  both((sx) => both((sz) => {
    const x = sx * 2.66, z = sz * 2.66;
    k.square('stucco', [[0.6, 0], [0.6, 0.12], [0.55, 0.2], [0.53, 3.98], [0.56, 4.0], [0.56, 4.05], [0, 4.05]], x, P, z);
    for (let i = 0; i < 4; i++) k.in(xf(x, P, z, (i * PI) / 2), () => { panelFrame(k, 0, 0.4, 0.54, 0.82, 3.35, { key: 'stucco', t: 0.05, d: 0.03 }); k.add('carved', new THREE.PlaneGeometry(0.72, 3.25), xf(0, 2.07, 0.556), { uv: 'own' }); });
  }));
  const y = P + 4.05;
  both((s) => { k.box(R, 4.4, 0.34, 0.3, 0, y - 0.38, s * 2.66); k.box(R, 0.3, 0.34, 4.4, s * 2.66, y - 0.38, 0); });
  // sàn gác và ván diềm
  k.box('woodDark', 6.7, 0.14, 6.7, 0, y, 0);
  both((s) => { k.box(R, 7.1, 0.44, 0.14, 0, y - 0.02, s * 3.48, { bevel: 0.02 }); k.box(R, 0.14, 0.44, 7.1, s * 3.48, y - 0.02, 0, { bevel: 0.02 }); });
  k.box(R, 7.0, 0.06, 7.0, 0, y + 0.4, 0);
  const f = y + 0.45; // mặt sàn gác
  for (let i = 0; i < 4; i++) k.in(xf(0, 0, 0, (i * PI) / 2), () => {
    woodRail(k, -3.4, -1.3, 3.38, f); woodRail(k, 1.3, 3.4, 3.38, f);
    // vách: hai ô ván hai bên, ô giữa là cửa sổ tròn
    for (const s of [-1, 1]) {
      k.box(R, 1.0, 2.55, 0.1, s * 1.72, f, 2.2); panelFrame(k, s * 1.72, f + 0.2, 2.25, 0.62, 2.0, { key: R, t: 0.05, d: 0.04 });
      k.box(R, 0.12, 2.6, 0.16, s * 1.2, f, 2.2);
    }
    k.box(R, 2.4, 0.2, 0.14, 0, f, 2.2); k.box(R, 4.6, 0.22, 0.16, 0, f + 2.4, 2.2);
    // cửa sổ tròn toả tia tượng trưng sao Khuê
    const cy = f + 1.3, ro = 0.86;
    k.add(R, new THREE.TorusGeometry(ro, 0.075, 8, 40), xf(0, cy, 2.2), { uv: 'box' });
    for (let j = 0; j < 16; j++) {
      const a = (j / 16) * PI * 2 + PI / 16, ca = Math.cos(a), sa = Math.sin(a), out = Math.min(1.16 / Math.max(Math.abs(ca), 0.001), 1.12 / Math.max(Math.abs(sa), 0.001)), L = out - ro;
      if (L < 0.1) continue;
      k.cyl(R, 0.03, 0.045, L, ca * (ro + L / 2), cy + sa * (ro + L / 2) - L / 2, 2.2, { rz: a - PI / 2, seg: 7 });
    }
    // bẩy đỡ mái
    const br = shape([[0, 0], [0.1, 0], [0.24, 0.42], [0.62, 0.86], [1.45, 1.22], [1.45, 1.36], [0, 1.36]]);
    for (const x of [-2.12, -1.2, 1.2, 2.12]) k.slab(R, br, 0.12, xf(x, f + 1.12, 2.26, -PI / 2));
    k.slab(R, shape([[0, 0], [0.1, 0], [0.3, 0.45], [0.8, 0.95], [2.2, 1.5], [2.2, 1.64], [0, 1.4]]), 0.14, xf(2.2, f + 1.1, 2.2, -PI / 4));
  });
  both((sx) => both((sz) => k.cyl(R, 0.15, 0.16, 2.7, sx * 2.2, f, sz * 2.2)));
  const r1 = new Roof({ type: 'skirt', A: 4.3, B: 4.3, c: 1.75, rise: 0.98, y: f + 2.3, lift: 0.72, flare: 0.34, liftD: 3.2, sag: 0.35 });
  cover(k, r1, { age: 'cu', seed: 51, tubes: true, hw: 0.26, hh: 0.26, tip: 0.5, tipRise: 0.35 });
  k.box(R, 4.9, 0.66, 4.9, 0, f + 3.1, 0);
  const r2 = new Roof({ type: 'xieshan', A: 3.3, B: 3.2, c: 1.05, rise: 1.75, y: f + 3.62, lift: 0.6, flare: 0.28, liftD: 2.6, go: 0.3, ridgeLift: 0.15, sag: 0.34 });
  cover(k, r2, { age: 'cu', seed: 52, tubes: true, w: 0.3, h: 0.36, hw: 0.24, hh: 0.24, tip: 0.45, tipRise: 0.35 });
  k.userData = { f };
  corners(k, r1, 'ridge', 0.92, { tipRise: 0.35 }); corners(k, r2, 'ridge', 0.74, { tip: 0.45, tipRise: 0.35 });
  const yr = top(r2, 0.33);
  matTroi(k, 'ridge', 0, yr, 0.86, 'ridge'); both((s) => rongCuon(k, 'ridge', xf(s * 1.72, yr - 0.02, 0, s > 0 ? PI : 0), 0.82));
  for (let i = 0; i < 4; i++) k.in(xf(0, 0, 0, (i * PI) / 2), () => {
    label(k, 'kvc', 0.44, 0, f + 2.5, 2.32); label(k, 'kvL', 1.8, 1.72, f + 1.22, 2.3); label(k, 'kvR', 1.8, -1.72, f + 1.22, 2.3);
    for (let j = 0; j < 9; j++) curl(k, 'carve~', xf(-3.0 + j * 0.75, y + 0.2, 3.56), { r: 0.13, t: 0.035, turns: 1.2, dir: j & 1 ? 1 : -1, lead: [[-0.42, 0.1], [-0.2, -0.12]] });
  });
  denLau(k, 0, f + 1.5, 0, 1.3); denLong(k, 0, y - 0.85, 0, 0.8);
  k.bins.set('woodSon', k.bins.get('woodRed')); k.bins.delete('woodRed'); for (const e of k.insts.values()) if (e.key.startsWith('woodRed')) e.key = e.key.replace('woodRed', 'woodSon');
  return k;
}

// ------------------------------------------------------------------ nhà bia
export function steleHouse(mats, d, seed = 1) {
  const k = new Kit('steleHouse'), L = d / 2;
  plinth(k, d - 0.2, 4.4, 0.32);
  const r = new Roof({ type: 'xieshan', A: L + 0.3, B: 2.75, c: 1.2, rise: 1.8, y: 2.9, lift: 0.55, flare: 0.22, liftD: 2.4, go: 0.28 });
  const xs = span(-L + 0.75, L - 0.75, 7);
  frame(k, r, xs, [-1.7, 1.7], 0.33, { r: 0.13, key: 'woodBrown', tie: 0, bo: 1.7 }); // xà ngang nâng sát mái để chừa chỗ cho bia cao gần 3 m
  k.truoc = new Kit('cotTruoc'); frame(k.truoc, r, xs, [1.7], 0.33, { r: 0.13, key: 'woodBrown', cotThoi: true }); // hàng cột trước và lan can tách riêng, hạ xuống khi xem bia
  both((s) => brackets(k, r, xs, s * 1.7, 'woodBrown', 0.7));
  cover(k, r, { age: 'vua', seed: 60 + seed, under: 'woodBrown', key: 'ridgeWhite', w: 0.26, h: 0.3, hw: 0.22, hh: 0.22, tip: 0.35, tipRise: 0.35, board: 'ridgeWhite' });
  datBia(k, seed); for (const x of span(-L + 2, L - 2, 4)) { k.box('ironDark~', 0.12, 0.07, 0.12, x, 2.86, 1.45); k.box('lampGlass~', 0.09, 0.02, 0.09, x, 2.845, 1.45); k.glow(x, 2.7, 1.4, 0.42); } // đèn hắt dưới mái soi mặt bia ban đêm
  corners(k, r, 'ridgeWhite', 0.42, { tip: 0.35, tipRise: 0.35 }); kimNoc(k, r, 'ridgeWhite', 0.4, 0.2);
  for (const yy of [0.62, 0.98]) k.truoc.box('iron', d - 0.8, 0.035, 0.035, 0, yy, 2.12); for (let i = 0; i <= 8; i++) k.truoc.box('iron', 0.05, 0.75, 0.05, -L + 0.4 + ((d - 0.8) * i) / 8, 0.32, 2.12);
  return k;
}
export function stelePavilion(mats, i) {
  const k = new Kit('stelePavilion');
  plinth(k, 6.7, 6.5, 0.62, { key: 'stucco' });
  both((s) => steps(k, 0, s * 3.32, 2.0, 0.62, { dir: s, cheek: false }));
  both((sz) => both((sx) => { k.box('stucco', 1.75, 2.75, 0.3, sx * 1.95, 0.62, sz * 2.45); k.box('stucco', 0.36, 2.75, 0.42, sx * 0.95, 0.62, sz * 2.45, { bevel: 0.02 }); }));
  both((s) => k.box('stucco', 0.3, 2.75, 4.7, s * 2.7, 0.62, 0));
  const r = new Roof({ type: 'xieshan', A: 4.05, B: 3.9, c: 1.4, rise: 2.2, y: 3.45, lift: 0.8, flare: 0.3, liftD: 3.0, go: 0.3 });
  frame(k, r, [-2.4, -0.95, 0.95, 2.4], [-2.45, 2.45], 0.62, { r: 0.12, key: 'woodBrown', base: false });
  cover(k, r, { age: 'moi', seed: 71, under: 'woodBrown', key: 'ridgeWhite', w: 0.3, h: 0.36, tip: 0.5, tipRise: 0.4, board: 'ridgeWhite' });
  corners(k, r, 'ridgeWhite', 0.6, { tipRise: 0.4 }); kimNoc(k, r, 'ridgeWhite', 0.62, 0.26);
  datBia(k, i, true); k.glow(0, 2.8, 1.7, 0.5);
  both((s) => { label(k, s > 0 ? 'biaR' : 'biaL', 2.1, s * 0.95, 2.05, 2.675); label(k, 'bang', 1.6, s * 2.0, 1.95, 2.62, 0, 1.18); panelFrame(k, s * 2.0, 1.1, 2.64, 1.25, 1.7, { key: 'woodRed', t: 0.06, d: 0.05 }); });
  denLong(k, 0, 2.85, 2.7, 0.75);
  return k;
}

// ------------------------------------------------------------------ khu Đại Thành
export function daiThanhMon(mats) {
  const k = new Kit('daiThanhMon');
  plinth(k, 11.8, 7.2, 0.54);
  both((s) => steps(k, 0, s * 3.68, 8.6, 0.54, { dir: s, cheek: false }));
  const r = new Roof({ A: 5.4, B: 3.75, rise: 2.75, y: 3.5, sag: 0.12 });
  const xs = [-4.7, -1.75, 1.75, 4.7];
  frame(k, r, xs, [-2.75, -1.0, 1.0, 2.75], 0.55, { r: 0.19 });
  both((s) => { brackets(k, r, xs, s * 2.75); gableWall(k, r, s * 5.55, { key: 'stuccoOld', cap: 'stuccoOld', post: 0.66, postH: 1.25, y0: 0.2 }); });
  both((s) => { k.box('woodRed', 2.5, 2.5, 0.08, s * 3.25, 0.55, 0); panelFrame(k, s * 3.25, 0.7, 0.04, 2.3, 2.2, { key: 'woodRed', d: 0.04 }); });
  cover(k, r, { age: 'cu', seed: 81, w: 0.34, h: 0.4 });
  label(k, 'dthm', 0.52, 0, 3.22, 2.9); label(k, 'dthm', 0.52, 0, 3.22, -2.9, PI);
  both((s) => { for (const x of [-3.2, 0, 3.2]) denLong(k, x, 2.6, s * 3.1, x ? 0.8 : 1.0); });
  return k;
}
export function sideHall(mats, d, seed = 1) { // Đông Vu, Tây Vu
  const k = new Kit('sideHall'), L = d / 2;
  plinth(k, d, 7.0, 0.45);
  const r = new Roof({ A: L - 0.1, B: 3.9, rise: 2.7, y: 3.3, sag: 0.12 });
  const xs = span(-L + 0.75, L - 0.75, 10);
  frame(k, r, xs, [-2.8, -1.1, 1.1, 2.8], 0.46, { r: 0.16 });
  brackets(k, r, xs, 2.8);
  both((s) => gableWall(k, r, s * (L - 0.05), { t: 0.36, post: 0.48, postH: 0.6 }));
  k.box('stucco', d - 0.5, 3.0, 0.3, 0, 0.45, -2.85);
  for (let i = 0; i < 9; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, 1.1, 0.46, xs[1] - xs[0] - 0.3, 2.75, 'woodRed', { leaves: 4 });
  cover(k, r, { age: 'vua', seed: 90 + seed, key: 'ridge', w: 0.32, h: 0.38 });
  for (const x of [-9, -4.5, 0, 4.5, 9]) denLong(k, x, 2.35, 3.15, 0.72);
  return k;
}
export function daiBai(mats) {
  const k = new Kit('daiBai');
  plinth(k, 28.8, 10.6, 0.56);
  for (const x of [-8.6, 0, 8.6]) steps(k, x, 5.38, x ? 2.6 : 5.4, 0.56, { dir: 1 });
  const r = new Roof({ type: 'xieshan', A: 15.0, B: 5.95, c: 2.1, rise: 4.2, y: 3.72, lift: 0.6, flare: 0.22, liftD: 3.6, go: 0.3, sag: 0.18 });
  const xs = span(-13.2, 13.2, 10);
  frame(k, r, xs, [-4.5, -2.0, 2.0, 4.5], 0.57, { r: 0.2, foot: true });
  both((s) => { brackets(k, r, xs, s * 4.5, 'woodRed', 1.1); k.box('stucco', 0.4, 3.2, 9.6, s * 14.0, 0.5, 0); });
  cover(k, r, { age: 'vua', seed: 101, w: 0.42, h: 0.55, hw: 0.3, hh: 0.32, tip: 0.5, tipRise: 0.4 });
  const yr = top(r, 0.5), K = 'ridge';
  matTroi(k, K, 0, yr, 1.25); both((s) => rongChau(k, K, xf(s * 1.55, yr - 0.02, 0, s > 0 ? PI : 0), 5.4, 0.66));
  corners(k, r, K, 0.72, { tipRise: 0.4 }); kimNoc(k, r, K, 0.7, 0.36);
  // nội thất: hoành phi, câu đối, cửa võng, hương án, hạc rùa
  label(k, 'suBieu', 0.68, 0, 3.34, 2.3);
  for (let i = 1; i < 8; i++) cuaVong(k, (xs[i] + xs[i + 1]) / 2, 3.5, 2.05, xs[1] - xs[0] - 0.4);
  for (let i = 0; i < 9; i += 1) denLong(k, (xs[i] + xs[i + 1]) / 2, 2.95, 4.95, 0.85);
  huongAn(k, 0, 0.58, 0.4, 3.0, 1.15); both((s) => { hacRua(k, s * 2.7, 0.58, 1.2, 1.15, s > 0 ? PI : 0); huongAn(k, s * 7.3, 0.58, 0, 2.2, 1.0); denLau(k, s * 5.8, 3.2, 3.2, 1.2); });
  return k;
}
export function phuongDinh(mats) {
  const k = new Kit('phuongDinh');
  k.box('stone', 4.4, 0.5, 2.6, 0, 0, 0, { bevel: 0.03 });
  both((sx) => both((sz) => column(k, sx * 1.75, sz * 0.95, 0.5, 5.0, 0.13)));
  cover(k, new Roof({ type: 'skirt', A: 3.0, B: 2.1, c: 0.8, rise: 0.5, y: 5.3, lift: 0.4, flare: 0.16, liftD: 1.9 }), { seed: 111, hw: 0.18, hh: 0.18, tip: 0.3, tipRise: 0.3 });
  k.box('woodRed', 4.3, 0.6, 2.5, 0, 5.7, 0);
  cover(k, new Roof({ type: 'xieshan', A: 2.55, B: 1.65, c: 0.6, rise: 1.05, y: 6.25, lift: 0.4, flare: 0.16, liftD: 1.6, go: 0.2 }), { seed: 112, w: 0.2, h: 0.26, hw: 0.17, hh: 0.17, tip: 0.3, tipRise: 0.3 });
  denLau(k, 0, 4.4, 0, 1.1);
  return k;
}
export function thuongDien(mats) {
  const k = new Kit('thuongDien');
  plinth(k, 28.8, 13.2, 0.74);
  steps(k, -5.5, 6.68, 3.2, 0.74, { cheek: false }); steps(k, 5.5, 6.68, 3.2, 0.74, { cheek: false });
  const r = new Roof({ type: 'xieshan', A: 15.0, B: 7.3, c: 2.3, rise: 5.4, y: 4.1, lift: 0.6, flare: 0.22, liftD: 3.8, go: 0.3, sag: 0.16 });
  const xs = span(-13.2, 13.2, 10);
  frame(k, r, xs, [-5.6, -2.8, 2.8, 5.6], 0.75, { r: 0.22, foot: true });
  brackets(k, r, xs, 5.6, 'woodRed', 1.2);
  for (let i = 0; i < 9; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, 5.6, 0.75, xs[1] - xs[0] - 0.4, 3.1, 'woodRed', { leaves: 4 });
  both((s) => k.box('stucco', 0.4, 3.6, 12.0, s * 14.0, 0.7, 0));
  k.box('stucco', 28.0, 3.6, 0.4, 0, 0.7, -5.9);
  cover(k, r, { age: 'vua', seed: 121, w: 0.42, h: 0.55, hw: 0.3, hh: 0.32, tip: 0.5, tipRise: 0.4 });
  corners(k, r, 'ridge', 0.72, { tipRise: 0.4 }); kimNoc(k, r, 'ridge', 0.8, 0.36);
  return k;
}

// ------------------------------------------------------------------ khu Thái Học
export function thaiHocMon(mats) {
  const k = new Kit('thaiHocMon');
  plinth(k, 8.8, 5.8, 0.5);
  both((s) => steps(k, 0, s * 2.98, 3.0, 0.5, { dir: s }));
  const r = new Roof({ A: 3.95, B: 3.0, rise: 2.2, y: 3.15, sag: 0.12 });
  const xs = [-3.3, -1.35, 1.35, 3.3];
  frame(k, r, xs, [-2.0, 0, 2.0], 0.51, { r: 0.15 });
  both((s) => { brackets(k, r, xs, s * 2.0); gableWall(k, r, s * 4.05, { post: 0.5, postH: 0.6, y0: 0.2 }); });
  both((s) => doorBay(k, s * 2.33, 0, 0.51, 1.75, 2.5, 'woodRed', { leaves: 2 }));
  cover(k, r, { age: 'vua', seed: 131, w: 0.3, h: 0.36 });
  label(k, 'thaiHoc', 0.46, 0, 2.95, 2.16); both((s) => dauDao(k, 'ridge', xf(s * 3.6, top(r, 0.3), 0, s > 0 ? 0 : PI), 0.5)); both((s) => denLong(k, s * 1.35, 2.35, 2.4, 0.75));
  return k;
}
export function taVu(mats, seed = 1) { // Tả Vu, Hữu Vu khu Thái Học: bảy gian, tường gạch
  const k = new Kit('taVu'), W = 'woodBrown';
  plinth(k, 27.0, 9.6, 0.46);
  steps(k, 0, 4.88, 17.5, 0.46, { cheek: false });
  const r = new Roof({ A: 13.35, B: 5.45, rise: 3.9, y: 3.55, sag: 0.1 });
  const xs = span(-12.95, 12.95, 8);
  frame(k, r, xs.slice(1, 7), [-3.9, -1.6, 1.6, 4.0], 0.47, { r: 0.2, key: W });
  brackets(k, r, xs.slice(1, 7), 4.0, W, 1.0);
  both((s) => { gableWall(k, r, s * 13.25, { key: 'brickNew', cap: 'ridgeWhite', t: 0.4, post: 0.5, postH: 0.35 }); k.box('brickNew', 3.6, 3.3, 0.35, s * 11.3, 0.45, 3.9); fretWindow(k, s * 11.3, 1.5, 4.08, 1.1, 1.3, { key: 'ridgeWhite' }); });
  k.box('brickNew', 26.4, 3.3, 0.35, 0, 0.45, -4.0);
  for (let i = 1; i < 6; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, 2.6, 0.47, xs[1] - xs[0] - 0.25, 3.0, W, { leaves: 4, post: 0.125 });
  both((s) => k.box('brickNew', 0.3, 3.2, 1.5, s * 9.4, 0.45, 3.2));
  cover(k, r, { age: 'moi', seed: 140 + seed, under: W, key: 'ridge', w: 0.34, h: 0.4 });
  return k;
}
export function tienDuong(mats) {
  const k = new Kit('tienDuong'), W = 'woodBrown';
  plinth(k, 31.0, 12.4, 0.62);
  steps(k, 0, 6.28, 9.0, 0.62); for (const s of [-1, 1]) steps(k, s * 9.6, 6.28, 2.8, 0.62);
  const r = new Roof({ type: 'xieshan', A: 16.4, B: 7.1, c: 2.7, rise: 4.9, y: 4.0, lift: 1.1, flare: 0.42, liftD: 4.6, go: 0.35, sag: 0.24 });
  const xs = span(-14.4, 14.4, 10);
  frame(k, r, xs.slice(1, 9), [-5.2, -2.6, 2.6, 5.2], 0.63, { r: 0.23, key: W });
  both((s) => { brackets(k, r, xs, s * 5.2, W, 1.35); k.box('brickNew', 0.45, 3.5, 11.2, s * 14.7, 0.6, 0); k.box('brickNew', 2.9, 3.5, 0.4, s * 13.1, 0.6, 5.3); });
  k.box('brickNew', 10.2, 3.5, 0.4, -9.8, 0.6, -5.3); k.box('brickNew', 10.2, 3.5, 0.4, 9.8, 0.6, -5.3);
  for (let i = 1; i < 8; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, 4.2, 0.63, xs[1] - xs[0] - 0.4, 3.35, W, { leaves: 4, post: 0.2 });
  both((s) => k.box('brickNew', 0.4, 3.5, 1.3, s * 11.45, 0.6, 4.72));
  cover(k, r, { age: 'moi', seed: 151, under: W, w: 0.4, h: 0.5, hw: 0.32, hh: 0.34, tip: 0.6, tipRise: 0.55 });
  corners(k, r, 'ridge', 1.05, { tip: 0.6, tipRise: 0.55 }); kimNoc(k, r, 'ridge', 1.15, 0.4); matTroi(k, 'ridge', 0, top(r, 0.45), 1.05);
  for (const x of [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6]) denLong(k, x, 3.0, 5.75, 0.85);
  return k;
}
export function ongMuong(mats) { // nhà nối, bờ nóc dọc Bắc–Nam
  const k = new Kit('ongMuong'), W = 'woodBrown';
  k.box('stone', 9.4, 0.6, 9.0, 0, 0, 0);
  k.in(xf(0, 0, 0, PI / 2), () => cover(k, new Roof({ A: 6.2, B: 5.0, rise: 3.5, y: 3.95, sag: 0.12 }), { age: 'moi', seed: 161, under: W, w: 0.34, h: 0.4 }));
  both((s) => { for (const z of [-2.2, 0, 2.2]) column(k, s * 4.1, z, 0.6, 3.4, 0.2, W); k.box(W, 0.1, 2.9, 5.6, s * 4.0, 0.6, 0, { tint: 0.9 }); });
  return k;
}
export function hauDuong(mats) {
  const k = new Kit('hauDuong'), W = 'woodBrown';
  plinth(k, 35.6, 15.0, 0.62);
  const r = new Roof({ type: 'xieshan', A: 18.7, B: 8.5, c: 3.0, rise: 5.6, y: 4.2, lift: 1.15, flare: 0.45, liftD: 5.0, go: 0.35, sag: 0.22 });
  const xs = span(-16.6, 16.6, 10);
  frame(k, r, xs.slice(1, 9), [-6.5, 6.5], 0.63, { r: 0.24, key: W });
  both((s) => { brackets(k, r, xs, s * 6.5, W, 1.4); k.box('brickNew', 0.45, 3.7, 13.4, s * 16.9, 0.6, 0); });
  k.box('brickNew', 33.6, 3.7, 0.4, 0, 0.6, -6.6);
  for (let i = 0; i < 9; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, 5.4, 0.63, xs[1] - xs[0] - 0.4, 3.6, W, { leaves: 4, post: 0.2 });
  cover(k, r, { age: 'moi', seed: 171, under: W, w: 0.4, h: 0.5, hw: 0.32, hh: 0.34, tip: 0.6, tipRise: 0.55 });
  // gác trên
  const L = 10.0, D = 4.1, y0 = 6.6, y1 = 11.2;
  k.box(W, L * 2, y1 - y0, D * 2, 0, y0, 0, { tint: 0.92 });
  const ux = span(-L, L, 8);
  both((s) => {
    for (const x of ux) k.cyl(W, 0.19, 0.2, y1 - y0, x, y0, s * (D + 0.08));
    for (let i = 0; i < 7; i++) doorBay(k, (ux[i] + ux[i + 1]) / 2, s * (D + 0.06), 8.55, ux[1] - ux[0] - 0.4, 2.35, W, { leaves: 4, ry: s > 0 ? 0 : PI });
    k.box(W, L * 2 + 2.6, 0.2, 1.5, 0, 8.35, s * (D + 0.75));
    woodRail(k, -L - 1.2, L + 1.2, s * (D + 1.42), 8.55, { key: W, h: 0.85 });
    k.in(xf(0, 0, 0, PI / 2), () => woodRail(k, -D - 1.4, D + 1.4, s * (L + 1.2), 8.55, { key: W, h: 0.85 }));
    k.box(W, 1.3, 0.2, D * 2 + 3, s * (L + 0.65), 8.35, 0);
  });
  const u = new Roof({ type: 'xieshan', A: 12.4, B: 6.4, c: 2.5, rise: 4.1, y: y1 - 0.05, lift: 1.15, flare: 0.42, liftD: 4.4, go: 0.35, sag: 0.24 });
  cover(k, u, { age: 'moi', seed: 172, under: W, w: 0.4, h: 0.5, hw: 0.32, hh: 0.34, tip: 0.6, tipRise: 0.55 });
  both((s) => brackets(k, u, ux, s * D, W, 1.5));
  corners(k, r, 'ridge', 1.05, { tip: 0.6, tipRise: 0.55 }); kimNoc(k, r, 'ridge', 1.0, 0.4); corners(k, u, 'ridge', 1.0, { tip: 0.6, tipRise: 0.55 }); kimNoc(k, u, 'ridge', 1.1, 0.4);
  for (const x of [-8, -4, 0, 4, 8]) denLong(k, x, 10.4, D + 1.0, 0.8);
  return k;
}
export function tower(mats, kind) { // lầu chuông, lầu trống
  const k = new Kit(kind), W = 'woodBrown';
  plinth(k, 7.8, 7.8, 0.56);
  steps(k, 0, 3.98, 2.6, 0.56);
  const y = 0.57;
  both((sx) => both((sz) => {
    k.box('stone', 0.8, 0.14, 0.8, sx * 2.55, y, sz * 2.55); k.cyl('stone', 0.32, 0.38, 0.14, sx * 2.55, y + 0.14, sz * 2.55);
    k.tube(W, [[sx * 2.55, y + 0.26, sz * 2.55], [sx * 2.05, 5.5, sz * 2.05]], (t) => 0.27 - t * 0.05, { seg: 12 });
  }));
  both((s) => { for (const [h, r, l] of [[3.75, 0.19, 6.1], [5.35, 0.15, 5.4]]) { k.cyl(W, r, r, l, 0, h - l / 2, s * 2.2, { rz: PI / 2 }); k.cyl(W, r, r, l, s * 2.2, h + 0.12 - l / 2, 0, { rx: PI / 2 }); } });
  k.box('woodDark', 4.3, 0.1, 4.3, 0, 3.9, 0);
  for (let i = 0; i < 4; i++) k.in(xf(0, 0, 0, (i * PI) / 2), () => {
    k.box(W, 4.2, 1.35, 0.1, 0, 3.95, 2.0, { tint: 0.85 });
    k.box('dark', 2.0, 0.75, 0.04, 0, 4.25, 2.06);
    for (let j = 0; j < 13; j++) k.box(`${W}~`, 0.05, 0.75, 0.05, -0.92 + j * 0.153, 4.25, 2.08);
    for (const x of [-1.05, 1.05]) k.box(W, 0.14, 1.35, 0.14, x, 3.95, 2.06);
    for (const yy of [4.13, 5.0]) k.box(W, 4.2, 0.12, 0.12, 0, yy, 2.06);
  });
  const r = new Roof({ type: 'xieshan', A: 4.35, B: 4.25, c: 1.75, rise: 2.6, y: 5.45, lift: 1.3, flare: 0.5, liftD: 3.5, go: 0.3, sag: 0.3 });
  cover(k, r, { age: 'moi', seed: kind === 'lauChuong' ? 181 : 182, under: W, w: 0.32, h: 0.4, hw: 0.28, hh: 0.3, tip: 0.6, tipRise: 0.7 });
  corners(k, r, 'ridge', 0.85, { tip: 0.6, tipRise: 0.7 }); kimNoc(k, r, 'ridge', 0.7, 0.32);
  if (kind === 'lauChuong') chuong(k, 0, 1.55, 0, 1.75); else trong(k, 0, 2.45, 0, 1.02);
  return k;
}

// ------------------------------------------------------------------ nhà phụ, trụ cổng, bia Hạ Mã
export function utility(mats, w, d, seed = 1) { // bờ nóc theo cạnh dài d
  const k = new Kit('utility'), L = d / 2;
  k.box('stone', d - 0.4, 0.25, w - 0.4, 0, 0, 0);
  k.box('stucco', d - 1.0, 3.0, w - 1.6, 0, 0.2, 0);
  const r = new Roof({ A: L, B: w / 2, rise: w * 0.3, y: 2.75, sag: 0.1 }), n = Math.max(3, Math.round(d / 3)), xs = span(-L + 0.9, L - 0.9, n);
  for (let i = 0; i < n - 1; i++) doorBay(k, (xs[i] + xs[i + 1]) / 2, w / 2 - 0.78, 0.25, (xs[1] - xs[0]) * 0.72, 2.35, 'woodBrown', { leaves: 4 });
  both((s) => gableWall(k, r, s * (L - 0.2), { t: 0.3, post: 0.36, postH: 0.2, up: 0.2 }));
  cover(k, r, { age: 'vua', seed: 190 + seed, under: 'woodBrown', w: 0.26, h: 0.3 });
  return k;
}
export function tuTru(mats, list) {
  const k = new Kit('tuTru'), S = 'stuccoOld';
  for (const p of list) k.in(xf(p.x, 0, p.z), () => {
    const a = p.big ? 0.56 : 0.46, h = p.h;
    k.square(S, [[a * 1.55, 0], [a * 1.55, 0.35], [a * 1.4, 0.42], [a * 1.4, 0.7], [a * 1.15, 0.84], [a, 0.95], [a, h - 1.9], [a * 1.12, h - 1.84], [a * 1.3, h - 1.7], [a * 1.3, h - 1.58], [a * 1.05, h - 1.48], [a * 1.05, h - 0.62], [a * 1.2, h - 0.54], [a * 1.45, h - 0.38], [a * 1.45, h - 0.26], [a * 1.1, h - 0.14], [a * 0.8, h], [0, h]]);
    for (let i = 0; i < 4; i++) k.in(xf(0, 0, 0, (i * PI) / 2), () => { panelFrame(k, 0, 1.15, a, a * 1.55, h - 3.25, { key: S, t: 0.05, d: 0.035 }); panelFrame(k, 0, h - 1.4, a * 1.05, a * 1.7, 0.7, { key: S, t: 0.05, d: 0.035 }); });
  });
  for (const p of list) p.big ? nghe(k, S, xf(p.x, p.h, p.z, p.x > 0 ? PI : 0), 1.15) : bupPhuong(k, S, p.x, p.h - 0.04, p.z, 1.25);
  return k;
}
export function haMa(mats) {
  const k = new Kit('haMa');
  plinth(k, 3.0, 2.6, 0.4);
  both((sx) => both((sz) => column(k, sx * 1.0, sz * 0.8, 0.4, 2.2, 0.1, 'stucco', { base: false })));
  cover(k, new Roof({ type: 'xieshan', A: 1.7, B: 1.45, c: 0.5, rise: 0.8, y: 2.55, lift: 0.3, flare: 0.12, liftD: 1.2, go: 0.14 }), { seed: 201, under: 'stucco', key: 'ridge', w: 0.18, h: 0.22, hw: 0.15, hh: 0.15, tip: 0.2, tipRise: 0.22 });
  k.slab('stele', shape(archPts(0.8, 1.6)), 0.2, xf(0, 0.55, 0)); k.box('stone', 1.1, 0.18, 0.5, 0, 0.4, 0);
  label(k, 'haMa', 1.0, 0, 1.35, 0.12);
  return k;
}
