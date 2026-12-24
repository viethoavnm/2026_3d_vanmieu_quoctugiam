// Người trong sa bàn: khách tham quan, nữ sinh áo dài, tân cử nhân, ông đồ, bảo vệ. Cao ~1,65 m, mỗi người vài khối tô màu đỉnh.
import * as THREE from 'three';
import { Kit, xf, rng, spline } from './kit.js';
import { X, Z } from './layout.js';

const PI = Math.PI, K = 'people';
const SKIN = ['#e3b48f', '#d9a47c', '#c98f68', '#efc7a4'], HAIR = ['#17110e', '#201713', '#2c1d15', '#17110e', '#6b4a2c'];
const SHIRT = ['#f2f0ea', '#d7dfe6', '#2f4f7a', '#b8413a', '#e3b23c', '#4f7f6a', '#1f2328', '#c77d8f', '#7d8fb8', '#e8e2d0', '#6f8f4a'], PANTS = ['#23262d', '#3a4560', '#5a5349', '#1c1d20', '#7b7566', '#8d99a8'];
const pickOf = (a, R) => a[Math.floor(R() * a.length)];
const T = (k, path, r, tint, seg = 6) => k.tube(K, path, r, { seg, tint });

function head(k, R, y, { hair = pickOf(HAIR, R), skin, long = false, hat = null } = {}) {
  k.sph(K, 0.105, 0, y, 0.01, { sy: 1.18, seg: 9, tint: skin }); k.cyl(K, 0.045, 0.05, 0.12, 0, y - 0.19, 0, { seg: 6, tint: skin });
  k.sph(K, 0.118, 0, y + 0.03, -0.025, { sy: 1.06, seg: 9, tint: hair });
  if (long) k.sph(K, 0.1, 0, y - 0.17, -0.09, { sy: 2.4, sz: 0.55, seg: 8, tint: hair });
  if (hat === 'non') k.cyl(K, 0.005, 0.24, 0.17, 0, y + 0.06, 0, { seg: 14, tint: '#e9dcb4' });
  else if (hat === 'mu') { k.cyl(K, 0.1, 0.12, 0.09, 0, y + 0.07, -0.01, { seg: 10, tint: '#d8cdb0' }); k.cyl(K, 0.2, 0.2, 0.015, 0, y + 0.06, 0, { seg: 12, tint: '#d8cdb0' }); }
  else if (hat === 'cu') { k.cyl(K, 0.105, 0.115, 0.08, 0, y + 0.07, -0.01, { seg: 9, tint: '#16161a' }); k.box(K, 0.27, 0.018, 0.27, 0, y + 0.15, -0.01, { ry: 0.5, tint: '#16161a' }); T(k, [[0, y + 0.17, 0], [0.12, y + 0.16, 0.05], [0.13, y + 0.03, 0.06]], 0.009, '#e7b93c', 4); }
  else if (hat === 'khan') k.add(K, new THREE.TorusGeometry(0.115, 0.035, 6, 14), xf(0, y + 0.07, -0.01, 0, PI / 2 - 0.15, 0), { tint: '#14121a' });
}
function arms(k, col, skin, w, y, a, b) { // a, b: hướng bàn tay trái/phải so với vai
  for (const [s, h] of [[-1, a], [1, b]]) { const S = [s * w, y, 0], H = [s * (w + h[0]), y + h[1], h[2]], E = [s * (w + h[0] * 0.6 + 0.05), y + h[1] * 0.52, h[2] * 0.35 - 0.04]; T(k, [S, E, H], (t) => 0.046 - 0.014 * t, col); k.sph(K, 0.035, H[0], H[1], H[2], { seg: 6, tint: skin }); }
}
const DOWN = [0.04, -0.56, 0.05], CAM = [-0.1, -0.02, 0.24];

export function nguoi(k, x, z, ry, R, kind = 'khach', o = {}) {
  const s = (o.s ?? 1) * (0.95 + R() * 0.1), skin = pickOf(SKIN, R), step = o.still ? 0.03 : (R() - 0.5) * 0.36, sw = [0.03, -0.54, step * 1.1], sw2 = [0.03, -0.54, -step * 1.1];
  k.in(xf(x, o.y ?? 0.06, z, ry, 0, 0, s), () => {
    if (kind === 'aoDai') {
      const c = o.c ?? pickOf(['#f7f5f0', '#f7f5f0', '#f3dfe4', '#e9c14a', '#c63a34', '#8fb7d8', '#b9a0d2'], R);
      for (const d of [-1, 1]) T(k, [[d * 0.06, 0, d * step * 0.6], [d * 0.065, 0.45, d * step * 0.3], [d * 0.07, 0.85, 0]], 0.055, '#f4f2ec');
      k.lathe(K, [[0.185, 0.22], [0.16, 0.6], [0.135, 0.88], [0.1, 1.04], [0.125, 1.24], [0.13, 1.33], [0.05, 1.43]], 0, 0, 0, { seg: 10, tint: c });
      arms(k, c, skin, 0.145, 1.35, R() < 0.35 ? [-0.02, -0.3, 0.2] : sw, R() < 0.25 ? CAM : sw2); head(k, R, 1.56, { skin, hair: '#17110e', long: true, hat: o.hat ?? (R() < 0.35 ? 'non' : null) });
    } else if (kind === 'cuNhan') {
      const c = o.c ?? '#1c1d2b', v = o.v ?? '#c2352c';
      for (const d of [-1, 1]) k.cyl(K, 0.05, 0.05, 0.3, d * 0.08, 0, 0, { seg: 6, tint: '#17171a' });
      k.lathe(K, [[0.25, 0.26], [0.2, 0.75], [0.17, 1.05], [0.19, 1.3], [0.06, 1.43]], 0, 0, 0, { seg: 10, tint: c }); T(k, [[-0.13, 1.4, 0.03], [0, 1.12, 0.185], [0.13, 1.4, 0.03]], 0.03, v, 5); T(k, [[-0.13, 1.4, -0.02], [0, 1.02, -0.2], [0.13, 1.4, -0.02]], 0.035, v, 5);
      arms(k, c, skin, 0.18, 1.33, DOWN, o.up ? [0.08, 0.5, 0.06] : [-0.06, -0.36, 0.18]); if (!o.up && R() < 0.6) k.cyl(K, 0.025, 0.025, 0.3, 0.1, 0.98, 0.2, { rz: 1.2, seg: 6, tint: '#e9dfc4' });
      head(k, R, 1.56, { skin, hat: 'cu', long: R() < 0.5 });
    } else if (kind === 'ongDo') { // ngồi chiếu viết chữ
      k.box(K, 1.5, 0.025, 1.1, 0, 0, 0.35, { tint: '#b98a4a' }); k.box(K, 1.3, 0.03, 0.9, 0, 0.005, 0.38, { tint: '#8f1d17' });
      k.lathe(K, [[0.3, 0], [0.32, 0.14], [0.2, 0.3], [0.19, 0.62], [0.06, 0.78]], 0, 0.02, -0.15, { seg: 10, tint: '#1b1a24' }); T(k, [[-0.28, 0.12, 0.05], [0, 0.12, 0.16], [0.28, 0.12, 0.05]], 0.09, '#eeeae0');
      k.in(xf(0, -0.63, -0.13, 0, 0.12), () => { arms(k, '#1b1a24', skin, 0.18, 1.32, [-0.05, -0.4, 0.3], [-0.12, -0.34, 0.42]); head(k, R, 1.55, { skin, hair: R() < 0.6 ? '#cfcac2' : '#2a2420', hat: 'khan' }); });
      for (let i = 0; i < 3; i++) k.box(K, 0.3, 0.012, 0.52, -0.42 + i * 0.42, 0.045, 0.5, { ry: (R() - 0.5) * 0.3, tint: '#d8302a' }); k.box(K, 0.16, 0.05, 0.12, 0.55, 0.04, 0.12, { tint: '#22201e' });
    } else {
      const top = kind === 'baoVe' ? '#8fb0cc' : o.c ?? pickOf(SHIRT, R), leg = kind === 'baoVe' ? '#1d2740' : pickOf(PANTS, R), skirt = kind === 'khach' && R() < 0.22, short = !skirt && R() < 0.25;
      for (const d of [-1, 1]) { const p = [[d * 0.075, 0.03, d * step * 0.75], [d * 0.08, 0.42, d * step * 0.45 + 0.02], [d * 0.08, 0.86, 0]]; T(k, p, (t) => 0.05 + 0.022 * t, skirt || short ? skin : leg); if (short) T(k, [p[1], p[2]], 0.082, leg); k.box(K, 0.09, 0.07, 0.24, d * 0.078, 0, d * step * 0.75 + 0.04, { tint: '#2a2624' }); }
      if (skirt) k.lathe(K, [[0.23, 0.48], [0.17, 0.8], [0.13, 0.95]], 0, 0, 0, { seg: 10, tint: pickOf(SHIRT, R) });
      k.lathe(K, [[0.15, 0.8], [0.145, 0.95], [0.165, 1.2], [0.17, 1.33], [0.06, 1.42]], 0, 0, 0, { seg: 10, tint: top });
      const cam = o.cam ?? R() < 0.12; arms(k, top, skin, 0.185, 1.33, cam ? CAM : sw, cam ? CAM : sw2); if (cam) k.box(K, 0.14, 0.1, 0.07, 0, 1.33, 0.27, { tint: '#141414' });
      if (kind === 'khach' && R() < 0.3) k.box(K, 0.28, 0.4, 0.15, 0, 0.94, -0.21, { bevel: 0.05, tint: pickOf(['#23364f', '#7a2c26', '#33402c', '#2a2a2c', '#c98a2e'], R) });
      head(k, R, 1.56, { skin, long: skirt || R() < 0.3, hat: kind === 'baoVe' ? 'mu' : R() < 0.14 ? 'non' : R() < 0.12 ? 'mu' : null });
    }
  });
}

// khu 6 và 7 là khách đứng trước các nhà bia phía tây và phía đông: tách riêng để ẩn đi khi xem bia
export function people() {
  const zones = Array.from({ length: 8 }, () => new Kit('người')), zone = (v, u = 0) => zones[v > 117 && v < 151 && Math.abs(u) > 12.5 ? (u < 0 ? 6 : 7) : v < -4 ? 0 : v < 63 ? 1 : v < 112 ? 2 : v < 159 ? 3 : v < 222 ? 4 : 5], R = rng(2024), N = PI; // mặt người mặc định nhìn về phía Nam (+z)
  const dung = [], P = (u, v, ry, kind, o = {}) => { dung.push([X(u), (o.y ?? 0.06) - (kind === 'ongDo' ? 0.72 : 0), Z(v), ry, o.s ?? 1]); nguoi(zone(v, u), X(u), Z(v), ry, R, kind, o); }; // dung: chỗ từng người, để che ô khi mưa
  // lớp tân cử nhân chụp ảnh kỷ niệm trước Đại Bái
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - (r & 1); i++) P(-2.7 + i * 0.66 + (r & 1) * 0.33, 178.6 + r * 0.75, (R() - 0.5) * 0.2, 'cuNhan', { still: true, v: r === 1 ? '#e3b23c' : '#c2352c', up: R() < 0.12, y: 0.08 });
  P(-0.2, 173.4, N, 'khach', { cam: true, still: true, c: '#2b2d33' }); zone(173).cyl(K, 0.02, 0.02, 1.3, X(-0.2), 0.06, Z(173.8), { seg: 5, tint: '#222' });
  // tà áo dài trắng bên Khuê Văn Các và ở sân Thái Học
  for (let i = 0; i < 5; i++) P(-2.0 + i * 0.95, 101.6 + (i % 2) * 0.35, (R() - 0.5) * 0.4, 'aoDai', { c: '#f7f5f0', still: true }); P(0.4, 98.4, N, 'khach', { cam: true, still: true });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; P(4.8 + Math.sin(a) * 1.5, 244 + Math.cos(a) * 1.5, Math.atan2(-Math.sin(a), Math.cos(a)), 'aoDai', { still: true }); }
  for (let i = 0; i < 4; i++) P(21.4, 124 + i * 5.6, PI / 2, i & 1 ? 'khach' : 'aoDai', { still: true }); for (let i = 0; i < 3; i++) P(-22.1, 121 + i * 9, -PI / 2, 'khach', { still: true });
  P(-4.6, -4.4, 0, 'baoVe', { still: true }); P(4.4, -4.6, 0, 'baoVe', { still: true }); P(2.7, 160.9, N, 'baoVe', { still: true });
  // phố ông đồ trên vỉa hè phía Nam
  for (const [i, u] of [-19, -15.4, -11.8, 9.4, 13, 16.6].entries()) {
    P(u, -28.6, 0, 'ongDo', { y: 0.07 }); P(u + 0.4, -30.6, N + (R() - 0.5) * 0.4, i & 1 ? 'aoDai' : 'khach', { still: true }); if (i % 3) P(u - 0.4, -30.5, N, 'khach', { still: true, s: i === 4 ? 0.66 : 1 });
    const k = zones[0]; k.in(xf(X(u), 0.06, Z(-27.55)), () => { for (const d of [-1, 1]) k.cyl(K, 0.02, 0.025, 1.7, d * 0.95, 0, 0, { seg: 5, tint: '#6a4a2a' }); T(k, spline([[-0.95, 1.62, 0], [0, 1.54, 0], [0.95, 1.62, 0]], 6), 0.012, '#6a4a2a', 4); for (let j = 0; j < 5; j++) { k.box(K, 0.27, 0.82, 0.012, -0.72 + j * 0.36, 0.72, 0, { tint: j === 2 ? '#e9b93a' : '#d42e27' }); for (let q = 0; q < 3; q++) k.box(K, 0.13, 0.13, 0.016, -0.72 + j * 0.36, 0.84 + q * 0.22, 0, { tint: '#1c1512' }); } });
  }
  return { zones, dung };
}
