// Cấu kiện dùng lại nhiều lần: nền, bậc, cột, tường hồi, cửa, cửa sổ, lan can.
import * as THREE from 'three';
import { xf, shape, archPts, cached } from './kit.js';

export function plinth(k, w, d, h, { key = 'stone', top = 'paveIn', x = 0, z = 0 } = {}) {
  k.box(key, w, h - 0.12, d, x, 0, z, { bevel: 0.03 });
  k.box(key, w + 0.16, 0.14, d + 0.16, x, h - 0.14, z, { bevel: 0.03 });
  k.box(top, w - 0.5, 0.03, d - 0.5, x, h - 0.01, z);
}

// bậc thềm đi xuống theo hướng dir của trục z, bắt đầu từ mép nền
export function steps(k, x, z, w, h, { dir = 1, tread = 0.34, key = 'stone', cheek = true } = {}) {
  const n = Math.max(1, Math.round(h / 0.18)), rise = h / n;
  for (let i = 1; i < n; i++) k.box(key, w, h - rise * i, tread * 1.02, x, 0, z + dir * tread * (i - 0.5), { bevel: 0.02 });
  if (!cheek) return;
  const L = (n - 1) * tread + 0.22, sh = shape([[0, 0], [L, 0], [L, 0.24], [L - 0.2, 0.3], [0.2, h + 0.1], [-0.1, h + 0.1], [-0.1, 0]]);
  for (const s of [-1, 1]) k.slab(key, sh, 0.3, xf(x + s * (w / 2 + 0.15), 0, z, dir > 0 ? -Math.PI / 2 : Math.PI / 2), { bevel: 0.02 });
}

export function column(k, x, z, y0, h, r, key = 'woodRed', { foot = false, base = true } = {}) {
  if (base) { k.box('stone', r * 3, 0.07, r * 3, x, y0, z); k.cyl('stone', r * 1.18, r * 1.42, 0.13, x, y0 + 0.07, z, { seg: 12 }); }
  const y = y0 + (base ? 0.19 : 0);
  k.cyl(key, r * 0.9, r, h - (y - y0), x, y, z, { seg: 12 });
  if (foot) k.cyl('black', r * 1.03, r * 1.05, 0.34, x, y, z, { seg: 12 });
}

// lưới cột vươn tới mặt dưới mái, kèm xà ngang và xà dọc; cột ở chái thấp theo mái chái
export function frame(k, roof, xs, zs, y0, { r = 0.17, key = 'woodRed', foot = false, beamKey = key, tie = 0.42, base = true, bo = null, cotThoi = false } = {}) {
  const gx = roof.type === 'xieshan' ? roof.A - roof.c - 0.1 : Infinity;
  const under = (x, z) => { const nz = roof.B - Math.abs(z), n = Math.abs(x) > gx ? Math.min(nz, roof.A - Math.abs(x)) : nz; return roof.y + roof.prof(n) - roof.thick; };
  const x0 = xs[0], x1 = xs[xs.length - 1];
  for (const z of zs) {
    if (z !== bo) for (const x of xs) column(k, x, z, y0, under(x, z) - y0 - 0.12, r, key, { foot, base });
    if (cotThoi) continue; // chỉ dựng cột, không dựng xà
    const inner = roof.B - Math.abs(z) > roof.c && x1 > gx, a = inner ? -gx : x0 - 0.25, b = inner ? gx : x1 + 0.25;
    k.box(beamKey, b - a, 0.26, 0.2, (a + b) / 2, under(0, z) - 0.32, z);
  }
  if (cotThoi) return;
  const outer = Math.min(...zs.map((z) => under(0, z)));
  for (const x of xs) k.box(beamKey, 0.18, 0.24, zs[zs.length - 1] - zs[0] + 0.3, x, outer - 0.32 - tie, (zs[0] + zs[zs.length - 1]) / 2);
}

// đầu dư, bẩy đỡ hiên thò ra ngoài hàng cột
export function brackets(k, roof, xs, z, key = 'woodRed', len = 0.95) {
  const s = Math.sign(z), under = (d) => roof.at(0, 0, Math.max(0, roof.B - Math.abs(z) - d), -roof.thick).y, y = under(0), e = under(len) - y - 0.1;
  const sh = shape([[0, -0.62], [0.14, -0.58], [len * 0.45, e * 0.5 - 0.36], [len, e - 0.22], [len + 0.07, e - 0.1], [len, e], [0, -0.08]]);
  for (const x of xs) k.slab(key, sh, 0.16, xf(x, y, z, s > 0 ? -Math.PI / 2 : Math.PI / 2));
}

// tường hồi bít đốc có trụ biểu hai đầu; x là vị trí tim tường
export function gableWall(k, roof, x, { t = 0.42, key = 'stucco', cap = 'stucco', up = 0.3, post = 0.56, postH = 0.75, y0 = 0, ends = [1, -1] } = {}) {
  const B = roof.B - 0.12, pts = [[-B, y0]], N = 14, yTop = (z) => roof.at(0, 0, roof.B - Math.abs(z)).y + up;
  for (let i = 0; i <= N; i++) { const z = -B + (2 * B * i) / N; pts.push([z, yTop(z)]); }
  pts.push([B, y0]);
  k.slab(key, shape(pts), t, xf(x, 0, 0, -Math.PI / 2));
  const path = [];
  for (let i = 0; i <= 24; i++) { const z = -B + (2 * B * i) / 24; path.push([x, yTop(z), z]); }
  k.sweep(cap, [[t / 2 + 0.1, -0.02], [t / 2 + 0.1, 0.1], [t / 2, 0.2], [-t / 2, 0.2], [-t / 2 - 0.1, 0.1], [-t / 2 - 0.1, -0.02]], path);
  for (const s of ends) {
    const z = s * (B + 0.1), h = yTop(B) + postH;
    k.box(key, post, h - y0, post, x, y0, z, { bevel: 0.03 });
    k.square(cap, [[post * 0.5, 0], [post * 0.62, 0.07], [post * 0.66, 0.16], [post * 0.5, 0.22], [post * 0.5, 0.3], [0, 0.3]], x, h, z);
    k.square(cap, [[post * 0.5, 0], [post * 0.6, 0.05], [post * 0.6, 0.12], [post * 0.5, 0.17], [post * 0.5, 0.17]], x, h - 0.55, z);
  }
}

// một gian cửa bức bàn: ván dưới, song trên
export function doorBay(k, x, z, y0, w, h, key = 'woodRed', { leaves = 4, ry = 0, open = false, post = 0 } = {}) {
  k.in(xf(x, y0, z, ry), () => {
    if (post) for (const s of [-1, 1]) k.box(key, post, h, 0.2, (s * (w + post)) / 2, 0, -0.01, { tint: 0.9 }); // cột cửa lấp khe giữa hai gian
    k.box(key, w, 0.16, 0.18, 0, 0, 0);
    k.box(key, w, 0.18, 0.16, 0, h - 0.18, 0);
    if (open) return;
    k.box('dark', w, h - 0.3, 0.03, 0, 0.15, -0.09);
    const lw = w / leaves, H = h - 0.34, lo = H * 0.42;
    for (let i = 0; i < leaves; i++) {
      const c = -w / 2 + lw * (i + 0.5);
      for (const s of [-1, 1]) k.box(key, 0.08, H, 0.08, c + s * (lw / 2 - 0.045), 0.16, 0);
      for (const y of [0, lo, H - 0.1]) k.box(key, lw - 0.08, 0.1, 0.07, c, 0.16 + y, 0);
      k.box(key, lw - 0.16, lo - 0.08, 0.04, c, 0.24, -0.02, { tint: 0.86 });
      const m = Math.max(3, Math.round((lw - 0.16) / 0.1));
      for (let j = 0; j < m; j++) k.box(`${key}~`, 0.032, H - lo - 0.16, 0.035, c - (lw - 0.2) / 2 + ((lw - 0.2) * (j + 0.5)) / m, 0.16 + lo + 0.09, 0);
    }
  });
}

// cửa sổ hoa văn chữ thọ
const THO = ['1111111', '1000001', '1011101', '1001001', '1111111', '1001001', '1011101', '1000001', '1111111'];
export function fretWindow(k, x, y, z, w, h, { ry = 0, key = 'stucco', back = 'dark' } = {}) {
  k.in(xf(x, y, z, ry), () => {
    k.box(back, w, h, 0.03, 0, 0, 0.005);
    const cw = w / 7, ch = h / 9;
    THO.forEach((row, j) => { for (let i = 0; i < 7; ) { if (row[i] === '0') { i++; continue; } let e = i; while (e < 7 && row[e] === '1') e++; k.box(key, (e - i) * cw * 0.98, ch * 0.62, 0.1, -w / 2 + ((i + e) / 2) * cw, h - (j + 0.81) * ch, 0.05); i = e; } });
    for (const i of [0, 3, 6]) k.box(key, cw * 0.55, h, 0.08, -w / 2 + (i + 0.5) * cw, 0, 0.045);
    for (const s of [-1, 1]) k.box(key, 0.09, h + 0.18, 0.14, s * (w / 2 + 0.045), -0.09, 0.05);
    for (const yy of [-0.09, h]) k.box(key, w + 0.18, 0.09, 0.14, 0, yy, 0.05);
  });
}

// ô phào khung chữ nhật nổi trên tường
export function panelFrame(k, x, y, z, w, h, { t = 0.07, d = 0.06, key = 'stucco', ry = 0 } = {}) {
  k.in(xf(x, y, z, ry), () => {
    for (const s of [-1, 1]) k.box(key, t, h, d, s * (w / 2 - t / 2), 0, d / 2);
    for (const yy of [0, h - t]) k.box(key, w, t, d, 0, yy, d / 2);
  });
}

// phào ngang nhiều cấp quanh khối chữ nhật w × d
export function cornice(k, w, d, y, bands, key = 'stucco', x = 0, z = 0) {
  for (const [out, dy, h] of bands) k.box(key, w + out * 2, h, d + out * 2, x, y + dy, z, { bevel: 0.015 });
}

// tường có cửa vòm, chiều dày d, đặt theo mặt XY; vòm chạm chân tường là khấc trên chu vi, vòm lơ lửng là lỗ
export function archedWall(k, key, w, h, d, arches, m, o = {}) {
  const doors = arches.filter((a) => !a.y).sort((a, b) => (a.x ?? 0) - (b.x ?? 0)), pts = [[-w / 2, 0]];
  for (const a of doors) pts.push(...archPts(a.w, a.h, a.x ?? 0, 0));
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  k.slab(key, shape(pts, arches.filter((a) => a.y).map((a) => archPts(a.w, a.h, a.x ?? 0, a.y).reverse())), d, m, { curve: 6, ...o });
}
// viền vòm nổi
export function archTrim(k, key, w, h, t, d, m) {
  const o = archPts(w + t * 2, h + t, 0, 0, 16), i = archPts(w, h, 0, 0, 16);
  k.slab(key, shape([...o, ...i.reverse()]), d, m);
}

// con tiện lan can gỗ
export const baluster = () => cached('baluster', () => new THREE.LatheGeometry([[0.028, 0], [0.028, 0.06], [0.05, 0.1], [0.028, 0.14], [0.055, 0.24], [0.028, 0.34], [0.05, 0.38], [0.028, 0.42], [0.028, 0.48]].map(([r, y]) => new THREE.Vector2(r, y)), 7));
export function woodRail(k, x0, x1, z, y, { key = 'woodRed', h = 0.8, posts = true, ry = 0, cx = 0, cz = 0 } = {}) {
  k.in(xf(cx, y, cz, ry), () => {
    const L = x1 - x0, c = (x0 + x1) / 2;
    for (const yy of [0.12, h - 0.1]) k.box(key, L, 0.07, 0.09, c, yy, z);
    const n = Math.max(2, Math.round(L / 0.19));
    for (let i = 0; i < n; i++) k.inst('bal', baluster(), `${key}~`, xf(x0 + (L * (i + 0.5)) / n, 0.18, z, 0, 0, 0, 1, (h - 0.27) / 0.48, 1));
    if (posts) for (const x of [x0, x1]) { k.box(key, 0.13, h + 0.12, 0.13, x, 0, z); k.sph(key, 0.085, x, h + 0.18, z, { seg: 8 }); }
  });
}
