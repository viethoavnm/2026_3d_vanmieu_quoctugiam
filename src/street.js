// Phố Quốc Tử Giám và phố Văn Miếu: vạch kẻ, đèn đường, xích lô đợi khách, gánh hàng rong. Ô tô, xe buýt, xe máy dựng ở đây, chạy trong dongdan.js.
import * as THREE from 'three';
import { Kit, xf, rng, shape, spline, cached } from './kit.js';
import { X, Z, BASE, PHO } from './layout.js';
import { ROAD_Y, KERB } from './site.js';
import { nguoi } from './people.js';

const PI = Math.PI, K = 'people', PT = 'paint', GL = 'glass', Y = ROAD_Y + 0.012;
const wheel = (k, x, y, z, r, w, hub = '#b9bcc0') => { k.cyl(K, r, r, w, x, y - w / 2, z, { rx: PI / 2, seg: 14, tint: '#17171a' }); k.cyl(K, r * 0.6, r * 0.6, w + 0.02, x, y - w / 2 - 0.01, z, { rx: PI / 2, seg: 10, tint: hub }); };
const thin = (k, x, y, z, r, tint = '#1b1b1d') => { k.add(K, cached(`vanh${r}`, () => new THREE.TorusGeometry(r, 0.028, 6, 18)), xf(x, y, z), { tint }); for (let i = 0; i < 4; i++) k.box(K, r * 2, 0.008, 0.008, x, y, z, { rz: (i * PI) / 4, tint: '#b5b7ba' }); };
const T = (k, p, r, tint, seg = 5) => k.tube(K, p, r, { seg, tint });

export function car(k, tint, taxi) { // đầu xe hướng +x
  k.slab(PT, shape([[-2.12, 0.34], [2.1, 0.34], [2.16, 0.6], [2.02, 0.8], [1.08, 0.94], [-1.62, 0.99], [-2.12, 0.92], [-2.18, 0.6]]), 1.62, null, { bevel: 0.06, tint });
  k.slab(GL, shape([[1.05, 0.95], [0.42, 1.4], [-0.98, 1.43], [-1.62, 1.0]]), 1.5, null, { bevel: 0.04 }); k.slab(PT, shape([[0.42, 1.43], [-0.98, 1.46], [-1.05, 1.49], [0.36, 1.49]]), 1.4, null, { bevel: 0.03, tint });
  for (const d of [-1, 1]) { k.box(PT, 0.09, 0.5, 0.05, -0.3, 0.94, d * 0.79, { tint }); for (const x of [-1.32, 1.34]) wheel(k, x, 0.33, d * 0.76, 0.33, 0.2); k.box(K, 0.06, 0.13, 0.36, 2.14, 0.6, d * 0.56, { tint: '#fbf6df' }); k.box(K, 0.06, 0.13, 0.34, -2.19, 0.7, d * 0.58, { tint: '#b3201a' }); }
  if (taxi) k.box(K, 0.2, 0.13, 0.5, -0.25, 1.5, 0, { tint: '#f5d13b' });
}
export function bus(k) {
  k.box(PT, 9.6, 2.35, 2.35, 0, 0.42, 0, { bevel: 0.14, tint: '#3f9a5c' }); k.box(PT, 9.62, 0.62, 2.37, 0, 0.48, 0, { bevel: 0.05, tint: '#f1efe6' });
  for (const d of [-1, 1]) { k.box(GL, 9.0, 0.92, 0.04, 0, 1.42, d * 1.17); for (let i = 0; i <= 6; i++) k.box(PT, 0.08, 0.94, 0.05, -4.5 + i * 1.5, 1.41, d * 1.18, { tint: '#3f9a5c' }); for (const x of [-2.9, 3.1]) wheel(k, x, 0.46, d * 1.06, 0.46, 0.28); }
  for (const d of [-1, 1]) k.box(GL, 0.04, 1.1, 2.05, d * 4.8, 1.3, 0); k.box(PT, 3.4, 0.2, 1.7, -1, 2.75, 0, { tint: '#e8e6dc' });
}
export function bike(k, R, tint) { // xe máy có người lái
  for (const x of [-0.6, 0.62]) { thin(k, x, 0.27, 0, 0.25); k.cyl(K, 0.1, 0.1, 0.08, x, 0.23, 0, { rx: PI / 2, seg: 8, tint: '#999' }); }
  k.slab(PT, shape([[-0.72, 0.62], [-0.55, 0.44], [0.0, 0.34], [0.36, 0.4], [0.5, 0.92], [0.4, 0.95], [0.22, 0.52], [-0.02, 0.5], [-0.12, 0.72], [-0.7, 0.76]]), 0.2, null, { bevel: 0.03, tint }); k.box(K, 0.62, 0.08, 0.23, -0.38, 0.74, 0, { bevel: 0.03, tint: '#1a1a1c' });
  T(k, [[0.62, 0.27, 0], [0.48, 0.92, 0]], 0.03, '#888'); T(k, [[0.38, 0.99, -0.32], [0.46, 0.97, 0], [0.38, 0.99, 0.32]], 0.018, '#222'); k.sph(K, 0.075, 0.55, 0.9, 0, { seg: 7, tint: '#f4f0dc' });
  const shirt = ['#e9e6df', '#31507e', '#b33b33', '#444b52', '#d59a35', '#6d8f7a'][Math.floor(R() * 6)], skin = '#d9a47c', hel = ['#f0f0ee', '#c42f2a', '#23262b', '#2d5fa0', '#e4c23a'][Math.floor(R() * 5)];
  const rider = (x, c) => { k.lathe(K, [[0.15, 0], [0.17, 0.3], [0.17, 0.46], [0.06, 0.55]], x, 0.8, 0, { rz: -0.12, seg: 9, tint: c }); for (const d of [-1, 1]) T(k, [[x - 0.02, 0.86, d * 0.09], [x + 0.36, 0.8, d * 0.14], [x + 0.32, 0.4, d * 0.14]], 0.062, '#2a2f3a', 6); k.sph(K, 0.1, x + 0.08, 1.5, 0, { seg: 8, tint: skin }); k.sph(K, 0.135, x + 0.065, 1.54, 0, { seg: 9, sy: 0.92, tint: hel }); };
  rider(-0.22, shirt); for (const d of [-1, 1]) T(k, [[-0.12, 1.24, d * 0.18], [0.1, 1.02, d * 0.27], [0.36, 1.0, d * 0.29]], 0.042, shirt, 6); if (R() < 0.3) rider(-0.58, '#e8c7cf');
}
function cyclo(k, R) { // xích lô: ghế khách phía trước (+x), người đạp phía sau
  for (const d of [-1, 1]) thin(k, 0.62, 0.33, d * 0.46, 0.31); thin(k, -0.98, 0.33, 0, 0.31);
  T(k, [[-0.98, 0.33, 0], [-0.62, 0.8, 0], [0.1, 0.42, 0], [0.62, 0.33, 0]], 0.03, '#8b1f1a'); T(k, [[-0.62, 0.8, 0], [-0.66, 1.0, 0]], 0.025, '#888'); k.box(K, 0.26, 0.06, 0.2, -0.68, 1.0, 0, { bevel: 0.02, tint: '#1a1a1a' });
  k.box(K, 0.7, 0.12, 0.8, 0.52, 0.55, 0, { bevel: 0.03, tint: '#b3241d' }); k.box(K, 0.12, 0.62, 0.8, 0.16, 0.6, 0, { bevel: 0.04, rz: 0.18, tint: '#b3241d' }); k.box(K, 0.4, 0.05, 0.66, 1.06, 0.34, 0, { tint: '#7a5a34' });
  for (const d of [-1, 1]) { T(k, [[0.2, 0.9, d * 0.42], [0.55, 0.92, d * 0.43], [0.86, 0.6, d * 0.42]], 0.025, '#c9cbce'); T(k, [[0.1, 0.66, d * 0.43], [0.02, 1.3, d * 0.45]], 0.018, '#c9cbce'); }
  k.slab(K, shape([[-0.08, 1.24], [0.04, 1.62], [0.42, 1.8], [0.98, 1.72], [0.96, 1.69], [0.42, 1.76], [0.08, 1.59], [-0.04, 1.24]]), 0.92, null, { tint: ['#c9362c', '#2f6b52', '#25508a', '#d9a92f'][Math.floor(R() * 4)] });
  k.lathe(K, [[0.16, 0], [0.17, 0.42], [0.06, 0.52]], 0.4, 0.66, 0, { seg: 9, tint: '#f1ede2' }); T(k, [[0.42, 0.74, 0.1], [0.78, 0.74, 0.12], [0.98, 0.4, 0.12]], 0.06, '#4a5468', 6); T(k, [[0.42, 0.74, -0.1], [0.78, 0.74, -0.12], [0.98, 0.4, -0.12]], 0.06, '#4a5468', 6); k.sph(K, 0.115, 0.42, 1.36, 0, { seg: 8, tint: '#e3b48f' });
  k.lathe(K, [[0.15, 0], [0.17, 0.4], [0.06, 0.52]], -0.66, 1.06, 0, { seg: 9, rz: -0.3, tint: '#8fa3b5' }); for (const d of [-1, 1]) { T(k, [[-0.62, 1.1, d * 0.09], [-0.32, 0.92, d * 0.11], [-0.42, 0.45 + d * 0.1, d * 0.12]], 0.06, '#3a3f4a', 6); T(k, [[-0.54, 1.46, d * 0.17], [-0.25, 1.22, d * 0.3], [0.02, 1.2, d * 0.36]], 0.04, '#8fa3b5', 5); }
  k.sph(K, 0.11, -0.46, 1.72, 0, { seg: 8, tint: '#c98f68' }); k.cyl(K, 0.11, 0.17, 0.08, -0.46, 1.76, 0, { seg: 10, tint: '#5d6b45' });
}
function flowerBike(k, R) { // xe đạp chở hoa
  for (const x of [-0.55, 0.55]) thin(k, x, 0.34, 0, 0.32); T(k, [[-0.55, 0.34, 0], [-0.18, 0.78, 0], [0.42, 0.82, 0], [0.55, 0.34, 0]], 0.022, '#31506b'); T(k, [[-0.18, 0.78, 0], [0.0, 0.32, 0], [0.42, 0.82, 0]], 0.022, '#31506b');
  const C = [['#f3d33a', '#f7e57a'], ['#e0567f', '#f3a6bd'], ['#f6f2ea', '#fff'], ['#c43a30', '#e8695a']][Math.floor(R() * 4)];
  k.cyl(K, 0.4, 0.3, 0.34, -0.62, 0.72, 0, { seg: 12, tint: '#b98f55' }); for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * 0.46; k.sph(K, 0.075, -0.62 + Math.cos(a) * q, 1.12 + 0.26 * (1 - q * 1.6) + R() * 0.05, Math.sin(a) * q, { seg: 5, tint: i % 5 === 0 ? '#5d8a3a' : C[i & 1] }); }
}
function vendor(k, x, z, ry, R) { // gánh hàng rong
  nguoi(k, x, z, ry, R, 'khach', { c: '#7d6a52', still: true });
  k.in(xf(x, 0.06, z, ry), () => { T(k, spline([[0.12, 1.3, -0.85], [0.12, 1.46, 0], [0.12, 1.3, 0.85]], 8), 0.022, '#b98f55'); k.cyl(K, 0.005, 0.25, 0.17, 0, 1.63, 0, { seg: 14, tint: '#e9dcb4' }); for (const d of [-1, 1]) { for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; T(k, [[0.12, 1.3, d * 0.85], [0.12 + Math.cos(a) * 0.27, 0.34, d * 0.85 + Math.sin(a) * 0.27]], 0.006, '#8a7550', 3); } k.cyl(K, 0.3, 0.22, 0.13, 0.12, 0.26, d * 0.85, { seg: 12, tint: '#b98f55' }); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt(i / 12) * 0.2; k.sph(K, 0.06, 0.12 + Math.cos(a) * q, 0.42, d * 0.85 + Math.sin(a) * q, { seg: 5, tint: d > 0 ? ['#e8862a', '#f0b33a'][i & 1] : ['#5f9a3c', '#c9d35a'][i & 1] }); } } });
}
export function lamp(k, x, z, ry = 0) { // đèn đường kiểu cổ, hai bóng
  k.lathe('ironDark', [[0.2, 0], [0.2, 0.14], [0.12, 0.24], [0.1, 0.9], [0.065, 1.0], [0.05, 3.9], [0.08, 4.0], [0, 4.1]], x, 0.05, z, { seg: 10 });
  k.in(xf(x, 0, z, ry), () => { for (const d of [-1, 1]) { k.tube('ironDark', spline([[0, 3.7, 0], [d * 0.4, 3.95, 0], [d * 0.62, 3.75, 0]], 8), 0.028, { seg: 5 }); k.square('lampGlass', [[0.09, 0], [0.15, 0.34], [0, 0.34]], d * 0.62, 3.3, 0); k.glow(d * 0.62, 3.3, 0, 1.5); k.square('ironDark', [[0.18, 0], [0.05, 0.16], [0, 0.22]], d * 0.62, 3.64, 0); k.square('ironDark', [[0.05, 0], [0.1, 0.05], [0, 0.05]], d * 0.62, 3.25, 0); } });
}

export function street() {
  const k = new Kit('phố'), R = rng(77), { u0, u1 } = BASE, line = (u, v, w, d) => k.box('roadPaint', w, 0.012, d, X(u), Y - 0.006, Z(v));
  const vs = (KERB.lake + KERB.south) / 2, ue = (KERB.east + KERB.east2) / 2;
  for (let u = u0 + 2; u < u1 - 1; u += 5) if (Math.abs(u + 0.7) > 5 && u < KERB.east - 2) line(u, vs, 2.4, 0.14);
  for (let v = KERB.south + 6; v < KERB.north - 2; v += 5) line(ue, v, 0.14, 2.4);
  // vạch tim đường chạy tiếp ra khu phố
  for (const [p, lui, het] of [[PHO.tay, 3, 74], [PHO.dong, 14, 90], [PHO.bac, 66, 232]]) { let s = 0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = (5 - (s % 5)) % 5; d < l; d += 5) if (s + d > lui && s + d < het) k.box('roadPaint', 2.4, 0.012, 0.14, X(a[0] + ((b[0] - a[0]) * d) / l), Y - 0.006, Z(a[1] + ((b[1] - a[1]) * d) / l), { ry: Math.atan2(b[1] - a[1], b[0] - a[0]) }); s += l; } }
  for (let i = 0; i < 9; i++) line(-0.7 + 0, KERB.lake + 1.6 + i * 1.36, 5.4, 0.62); // vạch sang đường trước cổng
  for (const v of [KERB.south - 0.3, KERB.lake + 0.3]) line((u0 + KERB.east) / 2, v, KERB.east - u0 - 1, 0.1);
  const on = (u, v, ry, fn) => k.in(xf(X(u), Y, Z(v), ry), fn), W = PI; // hướng xe: 0 = Đông
  for (const [u, v, r] of [[-7.4, vs + 5.2, W], [-10.6, vs + 5.2, W], [-13.8, vs + 5.2, W], [22, vs + 5.2, W]]) on(u, v, r, () => cyclo(k, R));
  for (const [u, v, r] of [[24.4, -29.6, 0.3], [-24.5, -29.8, 2.8], [40.4, 34, 1.4]]) { k.in(xf(X(u), 0.05, Z(v), r), () => flowerBike(k, R)); nguoi(k, X(u) + 0.9, Z(v) + 0.5, 0.6, R, 'khach', { still: true, c: '#a8505c' }); }
  vendor(k, X(6.8), Z(-29.6), 0.6, R); vendor(k, X(-31), Z(-29.8), -0.5, R); vendor(k, X(39.6), Z(76), 1.6, R);
  for (const u of [-34, -14, 12.4, 33]) lamp(k, X(u), Z(KERB.south + 1.0)); for (let v = -4; v < 300; v += 26.5) lamp(k, X(40.9), Z(v), PI / 2);
  for (let i = 0; i < 9; i++) k.lathe('stone', [[0.16, 0], [0.16, 0.5], [0.12, 0.56], [0.15, 0.62], [0.1, 0.76], [0, 0.78]], X(-4.7 + i), 0.06, Z(KERB.south + 0.8), { seg: 10 }); // trụ chắn xe
  return k;
}
