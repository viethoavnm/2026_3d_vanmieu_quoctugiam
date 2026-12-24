// Khu đất: đường phố, sân lát, bãi cỏ, hồ và tường.
import * as THREE from 'three';
import { Kit, xf, shape, cached, clamp } from './kit.js';
import { X, Z, V0, BASE, SAN, PHO, WALLS, PONDS } from './layout.js';
import { vuon } from './khupho.js';

export const rectPts = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const circlePts = (u, v, r, n = 36) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * r, v + Math.sin((i / n) * Math.PI * 2) * r]);
// bo góc một đa giác
export function roundPoly(pts, r, n = 6) {
  const out = [], L = pts.length;
  for (let i = 0; i < L; i++) {
    const p = pts[i], a = pts[(i + L - 1) % L], b = pts[(i + 1) % L];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, da / 2, db / 2);
    const A = [p[0] + ((a[0] - p[0]) / da) * q, p[1] + ((a[1] - p[1]) / da) * q], C = [p[0] + ((b[0] - p[0]) / db) * q, p[1] + ((b[1] - p[1]) / db) * q];
    for (let j = 0; j <= n; j++) { const t = j / n, s = 1 - t; out.push([s * s * A[0] + 2 * s * t * p[0] + t * t * C[0], s * s * A[1] + 2 * s * t * p[1] + t * t * C[1]]); }
  }
  return out;
}

// tấm phẳng theo đa giác (u, v), mặt trên ở cao độ y
export function flatPoly(k, key, pts, y, t, { holes = [], ...o } = {}) {
  const g = new THREE.ExtrudeGeometry(shape(pts, holes), { depth: t, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y - t, V0);
  k.add(key, g, null, o);
}

export const ROAD_Y = -0.18;
export const KERB = { south: -32.4, north: 308.6, east: 41.8, east2: 50, lake: -46.4 };

export function ground() {
  const k = new Kit('ground'), { u0, u1, v0, v1 } = BASE;
  // phần đất có khoét hồ
  const holes = PONDS.map((p) => rectPts(p.u - p.w / 2, p.v - p.d / 2, p.u + p.w / 2, p.v + p.d / 2));
  flatPoly(k, 'grass', rectPts(u0, KERB.south + 0.12, KERB.east - 0.12, KERB.north - 0.12), 0, 2.6, { holes });
  k.box('grass', u1 - u0, 0.4, v1 - v0, (u0 + u1) / 2, -3.0, Z((v0 + v1) / 2));
  // đường phố
  const R = (a, b, c, d) => flatPoly(k, 'asphalt', rectPts(a, b, c, d), ROAD_Y, 0.4);
  R(u0, KERB.lake, u1, KERB.south); R(KERB.east, KERB.south, u1, KERB.north); R(u0, KERB.north, u1, v1);
  flatPoly(k, 'paveGray', rectPts(u0, v0, u1, KERB.lake), 0, 2.6);
  // vỉa hè
  const east = [[31.1, -27.0], [32.0, -2.6], [34.5, 62.6], [36.4, 112.7], [37.5, 157.8], [39.0, 222.4], [39.3, 231], [38.8, 300.6], [36.6, 304]];
  flatPoly(k, 'paveGray', [[u0, KERB.south + 0.25], [KERB.east - 0.25, KERB.south + 0.25], [KERB.east - 0.25, KERB.north - 0.25], [u0, KERB.north - 0.25], [u0, 302], [-42.8, 298.2], [-30, 299.1], ...east.slice().reverse(), [31.1, -27.0], [-33, -27.0], [u0, -27.4]].filter((p, i, a) => !i || p !== a[i - 1]), 0.05, 0.1);
  for (const [a, b, c, d] of [[u0, KERB.south, KERB.east, KERB.south + 0.25], [KERB.east - 0.25, KERB.south, KERB.east, KERB.north], [u0, KERB.north - 0.25, KERB.east, KERB.north], [u0, KERB.lake - 0.25, u1, KERB.lake]]) flatPoly(k, 'stone', rectPts(a, b, c, d), 0.08, 0.4);

  // vỉa hè bên kia phố Văn Miếu, chừa ba lối ngõ; vỉa hè và bãi cỏ thoải dần ra khu phố
  for (const [a, b] of [[KERB.south, 49.2], [54.8, 142.4], [152, 254.8], [259.4, 306.8]]) { flatPoly(k, 'paveGray', rectPts(KERB.east2 + 0.25, a, u1 + 4.6, b), 0.05, 0.3); flatPoly(k, 'stone', rectPts(KERB.east2, a, KERB.east2 + 0.25, b), 0.08, 0.4); }
  doc(k, 'paveGray', [u0, -49.7], [-80, -48.6], 6.6, 0); doc(k, 'paveGray', [u1, -49.7], [82, -53.4], 6.6, 0); doc(k, 'paveGray', [u1, -30.4], [82, -34.2], 4, 0.05); doc(k, 'paveGray', [u0, -30], [-80, -28.6], 5, 0.05); doc(k, 'paveGray', [u1, 306.6], [82, 309], 5, 0.05);
  doc(k, 'grass', [u0, 117.3], [u0 - 6, 117.3], 289.4, 0, SAN + 0.075); k.add('grass', vuon(SAN + 0.07)); // Vườn Giám phía Tây, vườn quanh Hồ Văn phía Nam
  flatPoly(k, 'stone', rectPts(u0 - 0.25, 262, u0, KERB.north), 0.08, 0.5); flatPoly(k, 'stone', rectPts(u0, v0 - 0.25, u1 + 4.6, v0), 0.06, 0.5);
  // mặt đường chạy tiếp ra khu phố: hai phố lớn và ba ngõ phía Đông
  bang(k, PHO.tay, (s) => 14 - 5 * clamp((s - 40) / 38)); bang(k, PHO.dong, (s) => 14 - 5 * clamp((s - 40) / 38)); bang(k, PHO.bac, () => 14);
  for (const [w, ...p] of [[5.5, [50, 52], [58, 52], [159, 53]], [9, [50, 147.2], [62, 150], [102, 159], [115, 161]], [4, [50, 257], [116, 257]]]) bang(k, p, () => w);

  const P = 0.06, pave = (key, pts, y = P, holesUV = []) => flatPoly(k, key, pts, y, 0.12, { holes: holesUV });
  const lawn = (pts, y = 0.12) => flatPoly(k, 'grass', pts, y, 0.2);
  // sân trước cổng
  pave('pave', [[-32.4, -26.2], [30.6, -26.2], [31.4, -2.9], [-31.6, -2.9]]);
  lawn(roundPoly(rectPts(-28.3, -22.4, -4.6, -6.8), 1.6)); lawn(roundPoly(rectPts(4.6, -23.6, 28.3, -8.1), 1.6));
  // khu 1: Nhập đạo
  pave('pave', rectPts(-1.0, 3.0, 2.8, 60)); pave('pave', rectPts(-15.6, 4.6, 19.0, 7.8), P + 0.005); pave('pave', rectPts(-15.6, 50.0, 19.0, 52.6), P + 0.005);
  pave('pave', rectPts(-15.6, 4.8, -13.6, 63)); pave('pave', rectPts(17.0, 4.8, 19.0, 62.4)); pave('pave', rectPts(-31.2, -2.2, 31.4, 4.7), P + 0.003);
  for (const [u, v] of [[-10.6, 51.4], [13.8, 51.4]]) pave('pave', circlePts(u, v, 3.1), P + 0.01);
  // khu 2: Thành đạt
  pave('pave', rectPts(-1.0, 66, 2.6, 104)); pave('pave', rectPts(-15.6, 64, -13.7, 103), P); pave('pave', rectPts(17.0, 63, 18.9, 103), P);
  pave('pave', rectPts(-15.6, 100.6, 19.0, 103.4), P + 0.005); pave('pave', rectPts(-15.6, 68.4, 19.0, 70.6), P + 0.005); pave('pave', rectPts(-7, 103, 7.4, 112.6), P + 0.003);
  pave('pave', rectPts(-16.7, 103, -14.7, 113)); pave('pave', rectPts(16.5, 103, 18.5, 113));
  // khu 3: giếng Thiên Quang
  const well = PONDS[4];
  pave('pave', [[-40.0, 113.2], [35.8, 113.2], [36.9, 157.6], [-39.0, 158.3]], P, [rectPts(well.u - well.w / 2 - 0.02, well.v - well.d / 2 - 0.02, well.u + well.w / 2 + 0.02, well.v + well.d / 2 + 0.02)]);
  // khu 4: Đại Thành
  pave('pave', [[-38.6, 159.0], [36.9, 158.4], [38.2, 221.8], [-38.0, 221.8]]);
  pave('paveGray', rectPts(-6.2, 162.5, 6.0, 189.4), P + 0.02);
  for (const q of [[-37.4, 160.4, -30.4, 171.2], [-37.4, 191.6, -29.4, 220.4], [28.2, 160.4, 36.0, 220.4], [-23.6, 160.4, -7.6, 164.4], [6.0, 160.4, 22.6, 164.0], [-24.4, 192.4, -16.4, 219.6], [16.0, 192.4, 23.4, 219.6]]) lawn(roundPoly(rectPts(...q), 1.0));
  // khu 5: Thái Học
  pave('pave', [[-37.8, 222.6], [38.6, 222.8], [38.6, 300], [36.2, 303], [-30, 298.2], [-40.2, 297.2], [-41.6, 258.2], [-37.6, 258]]);
  for (const q of [[-36.8, 247, -28.6, 257], [-41, 259, -32.6, 296], [28.2, 258.4, 38.0, 299], [26.4, 224.2, 37.6, 232], [-24.8, 258.6, -19.4, 267.6], [16.8, 259.4, 22.3, 268.8], [-31.4, 281.0, -21.9, 296.4], [17.7, 281.4, 27, 299], [-20.4, 293.8, 16.4, 297.6], [-36.8, 224.2, -29.6, 230.6]]) lawn(roundPoly(rectPts(...q), 1.0));

  // lòng hồ
  for (const p of PONDS) {
    const y = -2.4, w = p.w, d = p.d, x = X(p.u), z = Z(p.v), t = 0.5;
    k.box('dark', w, 0.1, d, x, y - 0.1, z);
    for (const s of [-1, 1]) { k.box('stoneWet', w, 2.42, t, x, y, z + s * (d / 2 - t / 2)); k.box('stoneWet', t, 2.42, d - 2 * t, x + s * (w / 2 - t / 2), y, z); }
    for (const s of [-1, 1]) { k.box('stoneWet', w - 1, 1.1, 0.5, x, y, z + s * (d / 2 - t - 0.25)); k.box('stoneWet', 0.5, 1.1, d - 2, x + s * (w / 2 - t - 0.25), y, z); }
  }
  return k;
}

export const WATER_Y = -0.95;
export function waterGeometry() {
  const s = PONDS.map((p) => shape(rectPts(p.u - p.w / 2 + 0.05, p.v - p.d / 2 + 0.05, p.u + p.w / 2 - 0.05, p.v + p.d / 2 - 0.05)));
  const g = new THREE.ShapeGeometry(s);
  g.translate(0, -V0, 0); // mặt phẳng XY, sẽ xoay cùng mesh
  return g;
}

// dải đất nối từ mép phần chi tiết ra khu phố, thoải dần xuống mặt đường: từ a tới b, rộng w
function doc(k, key, a, b, w, y0, y1 = SAN + 0.02) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)], g = new THREE.BufferGeometry(), P = (p, d, y) => [X(p[0] + n[0] * d), y, Z(p[1] + n[1] * d)], q = [P(a, -1, y0), P(b, -1, y1), P(b, 1, y1), P(a, 1, y0)];
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => q[i]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3)); k.add(key, g);
}

// mặt đường theo tim p, rong(s): bề rộng khi đã đi được s mét
function bang(k, p, rong) {
  let s = 0; const g = new THREE.BufferGeometry(), pos = [], Q = p.map((a, i) => {
    const t = p[Math.max(0, i - 1)], n = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(n[0] - t[0], n[1] - t[1]); if (i) s += Math.hypot(a[0] - t[0], a[1] - t[1]); const w = rong(s) / 2, x = (-(n[1] - t[1]) / l) * w, y = ((n[0] - t[0]) / l) * w;
    return [[X(a[0] - x), ROAD_Y, Z(a[1] - y)], [X(a[0] + x), ROAD_Y, Z(a[1] + y)]];
  });
  for (let i = 1; i < Q.length; i++) { const [[a, d], [b, c]] = [Q[i - 1], Q[i]]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); k.add('asphalt', g);
}

// ------------------------------------------------------------------ tường
const ovalPanel = () => cached('ovalPanel', () => {
  const W = 2.0, H = 0.5, n = 8, holes = [];
  for (let i = 0; i < n; i++) { const c = -W / 2 + (W * (i + 0.5)) / n, h = []; for (let j = 0; j < 12; j++) { const a = (-j / 12) * Math.PI * 2; h.push([c + Math.cos(a) * 0.075, H / 2 + Math.sin(a) * 0.17]); } holes.push(h); }
  const g = new THREE.ExtrudeGeometry(shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], holes), { depth: 0.14, bevelEnabled: false });
  g.translate(0, 0, -0.07); return g;
});

export function walls(list = WALLS) {
  const k = new Kit('walls');
  for (const w of list) {
    const P = w.pts.map(([u, v]) => new THREE.Vector3(X(u), 0, Z(v))), h = w.h;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], L = a.distanceTo(b), ry = -Math.atan2(b.z - a.z, b.x - a.x), M = xf((a.x + b.x) / 2, 0, (a.z + b.z) / 2, ry);
      k.in(M, () => {
        if (w.kind === 'brick') { k.box('brickOld', L, h, 0.44); k.box('stoneWet', L, 0.32, 0.56); k.sweep('coping', COPE, [[-L / 2 - 0.1, h - 0.02, 0], [L / 2 + 0.1, h - 0.02, 0]]); }
        else if (w.kind === 'stucco') { k.box('stuccoOld', L, h, 0.4); k.box('stuccoOld', L, 0.4, 0.54); k.box('stuccoOld', L, 0.1, 0.5, 0, h - 0.55, 0); k.sweep('coping', COPE, [[-L / 2 - 0.05, h - 0.02, 0], [L / 2 + 0.05, h - 0.02, 0]]); }
        else if (w.kind === 'hall') { k.box('stucco', L, h, 0.4); k.sweep('coping', COPE, [[-L / 2 - 0.2, h - 0.02, 0], [L / 2 + 0.2, h - 0.02, 0]]); }
        else if (w.kind === 'white') whiteRun(k, L);
        else { k.box('stuccoOld', L, h * 0.62, 0.36); k.box('stuccoOld', L, 0.12, 0.5, 0, h * 0.62, 0); const n = Math.max(1, Math.round(L / 3)); for (let j = 0; j <= n; j++) { k.box('stuccoOld', 0.4, h, 0.44, -L / 2 + (L * j) / n, 0, 0, { bevel: 0.02 }); k.square('stuccoOld', [[0.2, 0], [0.28, 0.05], [0.28, 0.12], [0, 0.26]], -L / 2 + (L * j) / n, h, 0); if (j < n) { for (const yy of [0.18, 0.3]) k.box('iron', L / n, 0.035, 0.035, -L / 2 + (L * (j + 0.5)) / n, h * 0.62 + yy, 0); } } }
      });
    }
    if (w.kind === 'brick' || w.kind === 'stucco') for (const p of P) { k.box(w.kind === 'brick' ? 'brickOld' : 'stuccoOld', 0.58, h + 0.02, 0.58, p.x, 0, p.z); k.square('coping', [[0.29, 0], [0.4, 0.06], [0.4, 0.14], [0.1, 0.34], [0, 0.34]], p.x, h, p.z); }
  }
  return k;
}
const COPE = [[0.36, 0], [0.36, 0.09], [0.1, 0.26], [-0.1, 0.26], [-0.36, 0.09], [-0.36, 0]];

function whiteRun(k, L) {
  const S = 'stucco', n = Math.max(1, Math.round(L / 2.35)), p = L / n;
  k.box(S, L, 0.66, 0.4); k.box('stuccoOld', L, 0.22, 0.52); k.box(S, L, 0.09, 0.5, 0, 0.64, 0, { bevel: 0.02 });
  k.box(S, L, 0.1, 0.44, 0, 1.22, 0, { bevel: 0.02 }); k.box(S, L, 0.09, 0.56, 0, 1.31, 0, { bevel: 0.02 });
  for (let i = 0; i <= n; i++) k.box(S, 0.3, 1.42, 0.46, -L / 2 + p * i, 0, 0, { bevel: 0.02 });
  for (let i = 0; i < n; i++) k.inst('oval', ovalPanel(), S, xf(-L / 2 + p * (i + 0.5), 0.73, 0, 0, 0, 0, (p - 0.28) / 2, 1, 1));
}
