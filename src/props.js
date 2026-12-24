// Đồ vật: lan can đá, đèn, chuông, trống, lư hương, hạc, cờ hội, chậu cảnh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, xf, spline, cached } from './kit.js';
import { X, Z, PONDS } from './layout.js';
import { panelFrame } from './parts.js';
import { curl, leaf } from './ornaments.js';

const PI = Math.PI;
const part = (g, m) => { const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(m); for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); return n; };

// ------------------------------------------------------------------ lan can đá quanh hồ
const ring = () => cached('ring', () => mergeGeometries([part(new THREE.TorusGeometry(0.115, 0.03, 4, 12), xf()), part(new THREE.OctahedronGeometry(0.05), xf()), ...[0, 1, 2, 3].map((i) => part(new THREE.BoxGeometry(0.03, 0.42, 0.03), xf(0, 0, 0, 0, 0, PI / 8 + (i * PI) / 4, 0.55, 0.62, 1)))]));
export function stoneRail(k, a, b, { S = 'stucco', R = 'green', h = 1.0, ends = true } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3.4)), p = L / n;
  k.in(xf((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])), () => {
    k.box(S, L, 0.18, 0.52); k.box(S, L, 0.24, 0.34, 0, 0.14, 0); k.box(S, L, 0.16, 0.34, 0, h - 0.18, 0); k.box(S, L, 0.09, 0.46, 0, h - 0.04, 0, { bevel: 0.03 });
    for (let i = 0; i <= n; i++) {
      if (!ends && (i === 0 || i === n)) continue;
      const x = -L / 2 + p * i; k.box(S, 0.36, h + 0.16, 0.48, x, 0, 0, { bevel: 0.02 });
      k.square(S, [[0.18, 0], [0.27, 0.07], [0.27, 0.15], [0.17, 0.24], [0.1, 0.27], [0, 0.29]], x, h + 0.16, 0);
    }
    const w = p - 0.36, c = (w - 0.32) / 3;
    for (let i = 0; i < n; i++) {
      const x0 = -L / 2 + p * i + 0.18;
      for (const d of [c + 0.08, c * 2 + 0.24]) k.box(S, 0.16, h - 0.5, 0.34, x0 + d, 0.36, 0);
      k.box(S, c, h - 0.5, 0.18, x0 + c * 1.5 + 0.16, 0.36, 0); for (const s of [0, PI]) k.in(xf(x0 + c * 1.5 + 0.16, 0, 0, s), () => panelFrame(k, 0, 0.4, 0.09, c * 0.84, h - 0.6, { key: S, t: 0.05, d: 0.04 }));
      for (const cx of [x0 + c / 2, x0 + c * 2.5 + 0.32]) { const m = Math.max(2, Math.round(c / 0.29)); for (let j = 0; j < m; j++) k.inst(`ring-${R}`, ring(), `${R}~`, xf(cx - c / 2 + (c * (j + 0.5)) / m, 0.36 + (h - 0.5) / 2, 0, 0, 0, 0, c / m / 0.29, (h - 0.5) / 0.27, 1)); }
    }
  });
}
function pondRail(k, p, o, gap = 0) {
  const e = 0.3, x0 = X(p.u) - p.w / 2 - e, x1 = X(p.u) + p.w / 2 + e, z0 = Z(p.v) - p.d / 2 - e, z1 = Z(p.v) + p.d / 2 + e, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = gap / 2;
  if (!gap) { stoneRail(k, [x0, z1], [x1, z1], o); stoneRail(k, [x1, z0], [x0, z0], o); stoneRail(k, [x1, z1], [x1, z0], o); stoneRail(k, [x0, z0], [x0, z1], o); return; }
  for (const [a, b] of [[[x0, z1], [cx - g, z1]], [[cx + g, z1], [x1, z1]], [[x1, z0], [cx + g, z0]], [[cx - g, z0], [x0, z0]], [[x1, z1], [x1, cz + g]], [[x1, cz - g], [x1, z0]], [[x0, z0], [x0, cz - g]], [[x0, cz + g], [x0, z1]]]) stoneRail(k, a, b, o);
  // cửa sắt và bậc xuống nước ở giữa mỗi cạnh
  for (const [x, z, ry] of [[cx, z1, 0], [cx, z0, PI], [x1, cz, PI / 2], [x0, cz, -PI / 2]]) k.in(xf(x, 0, z, ry), () => {
    for (const s of [-1, 1]) {
      const w = g - 0.22, c = s * (w / 2 + 0.02);
      for (const yy of [0.1, 0.52, 0.94]) k.box('iron', w, 0.035, 0.035, c, yy, 0);
      for (const d of [-1, 1]) k.box('iron', 0.04, 0.88, 0.04, c + (d * w) / 2, 0.1, 0);
      for (const yy of [0.33, 0.75]) for (const d of [-1, 1]) k.add('iron~', new THREE.TorusGeometry(0.17, 0.016, 5, 16), xf(c + (d * w) / 4, yy, 0));
    }
    for (let i = 0; i < 4; i++) k.box('stoneWet', gap - 0.3, 0.3, 0.36, 0, -0.3 - i * 0.26, -0.5 - i * 0.34);
  });
}

// ------------------------------------------------------------------ đèn, chuông, trống, lư hương
export function denDa(k, x, z, s = 1, y = 0) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.square('stone', [[0.32, 0], [0.32, 0.12], [0.24, 0.18], [0.13, 0.24], [0.11, 0.72], [0.2, 0.82], [0.26, 0.86], [0.26, 0.93], [0, 0.93]]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('stone', 0.07, 0.28, 0.07, a * 0.16, 0.93, b * 0.16);
    k.box('lampGlass', 0.26, 0.24, 0.26, 0, 0.95, 0); k.glow(0, 1.05, 0, 0.55);
    k.square('stone', [[0.24, 0], [0.36, 0.02], [0.36, 0.06], [0.2, 0.16], [0.08, 0.26], [0.05, 0.3], [0, 0.3]], 0, 1.2, 0); k.sph('stone', 0.07, 0, 1.54, 0, { seg: 8 });
  });
}
export function denLong(k, x, y, z, s = 1) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.glow(0, 0, 0, 0.8 * s, 1);
    k.lathe('lantern', [[0.1, -0.24], [0.24, -0.15], [0.3, 0], [0.24, 0.15], [0.1, 0.24]], 0, 0, 0, { seg: 14 });
    k.cyl('gold', 0.11, 0.11, 0.05, 0, 0.23, 0, { seg: 10 }); k.cyl('gold', 0.11, 0.11, 0.05, 0, -0.28, 0, { seg: 10 });
    k.cyl('gold', 0.012, 0.012, 0.3, 0, 0.27, 0, { seg: 4 }); k.cyl('gold', 0.05, 0.03, 0.22, 0, -0.5, 0, { seg: 6 });
  });
}
export function denLau(k, x, y, z, s = 1) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.cyl('lampGlass', 0.2, 0.17, 0.44, 0, -0.22, 0, { seg: 6 }); k.glow(0, 0, 0, 1.1);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.box('woodDark', 0.03, 0.5, 0.03, Math.sin(a) * 0.2, -0.25, Math.cos(a) * 0.2); }
    k.cyl('woodDark', 0.14, 0.26, 0.09, 0, 0.23, 0, { seg: 6 }); k.cyl('woodDark', 0.21, 0.12, 0.08, 0, -0.31, 0, { seg: 6 }); k.cyl('woodDark', 0.012, 0.012, 0.6, 0, 0.3, 0, { seg: 4 });
  });
}
export function chuong(k, x, y, z, s = 1) { // y là miệng chuông
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.lathe('bronze', [[0.34, 0.02], [0.44, 0], [0.42, 0.1], [0.36, 0.22], [0.34, 0.75], [0.3, 0.98], [0.18, 1.1], [0, 1.13]], 0, 0, 0, { seg: 22 });
    for (const [r, h] of [[0.368, 0.24], [0.352, 0.58], [0.33, 0.86]]) k.add('bronze', new THREE.TorusGeometry(r, 0.018, 5, 24), xf(0, h, 0, 0, PI / 2));
    k.tube('bronze', spline([[-0.16, 1.08, 0], [-0.17, 1.26, 0], [0, 1.36, 0], [0.17, 1.26, 0], [0.16, 1.08, 0]], 12), 0.045, { seg: 6 });
  });
}
export function trong(k, x, y, z, s = 1) { // tang trống dọc trục z, y là tâm
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.lathe('woodRed', [[0.86, -0.95], [0.98, -0.6], [1.03, 0], [0.98, 0.6], [0.86, 0.95]], 0, 0, 0, { rx: PI / 2, seg: 30 });
    for (const d of [-1, 1]) { k.cyl('skin', 0.86, 0.86, 0.06, 0, -0.03, d * 0.95, { rx: PI / 2, seg: 30 }); k.add('gold', new THREE.TorusGeometry(0.87, 0.03, 6, 34), xf(0, 0, d * 0.93)); k.add('woodDark', new THREE.TorusGeometry(0.18, 0.022, 5, 20), xf(0, 0, d * 0.985)); k.add('black', new THREE.TorusGeometry(1.0, 0.03, 5, 34), xf(0, 0, d * 0.45)); }
    for (const a of [-1, 1]) { for (const d of [-1, 1]) k.box('woodRed', 0.16, 1.75, 0.16, a * 0.9, -1.72, d * 0.62); k.box('woodRed', 0.18, 0.18, 1.9, a * 0.9, -1.1, 0); k.box('woodRed', 0.2, 0.16, 2.1, a * 0.9, -1.8, 0); }
    for (const d of [-1, 1]) k.box('woodRed', 1.9, 0.16, 0.16, 0, -1.2, d * 0.62);
  });
}
export function luHuong(k, x, z, s = 1, y = 0) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.lathe('stone', [[0.8, 0], [0.8, 0.12], [0.66, 0.2], [0.62, 0.34], [0.74, 0.42], [0.74, 0.5], [0, 0.5]], 0, 0, 0, { seg: 24 });
    k.lathe('bronze', [[0.3, 0.72], [0.56, 0.84], [0.64, 1.06], [0.56, 1.22], [0.5, 1.28], [0.62, 1.34], [0.62, 1.42], [0.48, 1.42]], 0, 0, 0, { seg: 24 });
    k.lathe('bronze', [[0.52, 1.42], [0.48, 1.6], [0.3, 1.8], [0.12, 1.88], [0.1, 1.96], [0.15, 2.04], [0, 2.14]], 0, 0, 0, { seg: 20 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; k.tube('bronze', spline([[Math.cos(a) * 0.42, 0.86, Math.sin(a) * 0.42], [Math.cos(a) * 0.56, 0.72, Math.sin(a) * 0.56], [Math.cos(a) * 0.46, 0.5, Math.sin(a) * 0.46]], 8), 0.1, { seg: 7 }); }
    for (const d of [-1, 1]) k.tube('bronze', spline([[d * 0.58, 1.3, 0], [d * 0.8, 1.36, 0], [d * 0.82, 1.66, 0], [d * 0.7, 1.78, 0], [d * 0.8, 1.9, 0]], 14), (t) => 0.06 * (1 - t * 0.4), { seg: 6 });
  });
}
const cau = (n) => new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7));
const rua = () => cached('rua', () => { // rùa đồng đỡ hạc
  const P = [
    part(new THREE.BoxGeometry(1.3, 0.12, 1.8), xf(0, 0.06, 0.06)),
    part(new THREE.SphereGeometry(1, 18, 7, 0, PI * 2, 0, PI / 2), xf(0, 0.17, -0.05, 0, 0, 0, 0.56, 0.27, 0.72)),
    part(new THREE.CylinderGeometry(1, 1.05, 0.09, 18), xf(0, 0.16, -0.05, 0, 0, 0, 0.6, 1, 0.77)),
    part(new THREE.CylinderGeometry(0.1, 0.14, 0.3, 9), xf(0, 0.24, 0.72, 0, 1.15, 0)),
    part(cau(11), xf(0, 0.31, 0.9, 0, 0, 0, 0.145, 0.13, 0.19)), part(cau(8), xf(0, 0.28, 1.04, 0, 0, 0, 0.1, 0.075, 0.1)),
  ];
  for (const x of [-1, 1]) { P.push(part(cau(6), xf(x * 0.1, 0.38, 0.95, 0, 0, 0, 0.03))); for (const z of [0.5, -0.55]) P.push(part(cau(8), xf(x * 0.5, 0.17, z, x * 0.5, 0, 0, 0.13, 0.09, 0.2))); }
  return mergeGeometries(P);
});
export function hacRua(k, x, y, z, s = 1, ry = 0) { // hạc đứng trên lưng rùa
  k.in(xf(x, y, z, ry, 0, 0, s), () => {
    k.add('bronze', rua(), xf(0, 0, 0, PI / 2, 0, 0, 0.6), {});
    for (const d of [-1, 1]) k.cyl('bronze', 0.03, 0.035, 0.75, 0, 0.22, d * 0.09, { seg: 6 });
    k.sph('bronze', 0.24, -0.06, 1.12, 0, { sx: 1.45, sy: 0.85, sz: 0.8, rz: 0.25 }); leaf(k, 'bronze', -0.3, 1.02, 0, 0.42, 2.0);
    k.tube('bronze', spline([[0.18, 1.2, 0], [0.32, 1.42, 0], [0.22, 1.72, 0], [0.22, 2.0, 0], [0.34, 2.12, 0]], 18), (t) => 0.1 - 0.05 * t, { seg: 7 });
    k.sph('bronze', 0.085, 0.36, 2.14, 0, { seg: 8 }); k.cyl('bronze', 0.004, 0.035, 0.32, 0.55, 1.98, 0, { rz: -PI / 2 + 0.1, seg: 5 });
  });
}
export function chau(k, x, z, s = 1, y = 0, key = 'pot') {
  k.lathe(key, [[0.2, 0], [0.24, 0.05], [0.36, 0.26], [0.38, 0.42], [0.42, 0.46], [0.42, 0.52], [0.36, 0.52], [0.34, 0.44], [0, 0.44]], x, y, z, { s, seg: 16 });
}
export function gheDa(k, x, z, ry = 0) { k.in(xf(x, 0, z, ry), () => { k.box('stone', 1.5, 0.1, 0.46, 0, 0.38, 0, { bevel: 0.03 }); for (const d of [-1, 1]) k.box('stone', 0.18, 0.38, 0.38, d * 0.52, 0, 0); }); }

// cờ hội năm màu, lá cờ phất nhờ shader của vật liệu 'flag'
export function coHoi(k, x, z, v = 0, h = 5.6, ry = 0) {
  k.cyl('woodDark', 0.028, 0.045, h, x, 0, z, { seg: 6 }); k.cyl('stone', 0.16, 0.22, 0.22, x, 0, z, { seg: 8 }); k.sph('gold', 0.07, x, h + 0.04, z, { seg: 6 });
  const g = new THREE.PlaneGeometry(1.55, 1.7, 12, 8), u = g.attributes.uv;
  g.translate(0.8, 0, 0);
  for (let i = 0; i < u.count; i++) u.setX(i, (v + u.getX(i)) / 4);
  k.add('flag', g, xf(x, h - 0.98, z, ry), { uv: 'own' });
}
// hương án sơn son thếp vàng
export function huongAn(k, x, y, z, w = 2.4, s = 1) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.box('woodRed', w, 0.12, 0.95, 0, 1.05, 0, { bevel: 0.03 }); k.box('woodRed', w - 0.2, 0.9, 0.75, 0, 0.12, 0); k.box('gold', w - 0.05, 0.05, 0.9, 0, 1.0, 0); k.box('woodRed', w, 0.12, 0.9, 0, 0, 0);
    for (let i = 0; i < 4; i++) for (const d of [0, 1]) panelFrame(k, -w / 2 + 0.1 + ((w - 0.2) * (i + 0.5)) / 4, 0.2 + d * 0.4, 0.375, (w - 0.2) / 4 - 0.08, 0.34, { key: 'gold', t: 0.035, d: 0.03 });
    k.lathe('bronze', [[0.1, 0], [0.16, 0.1], [0.2, 0.26], [0.14, 0.34], [0.18, 0.4]], 0, 1.17, 0); for (const d of [-1, 1]) { k.lathe('gold', [[0.1, 0], [0.04, 0.08], [0.04, 0.3], [0.09, 0.36], [0.02, 0.36], [0.02, 0.56], [0, 0.56]], d * w * 0.3, 1.17, 0, { seg: 10 }); chauHoa(k, d * w * 0.42, 1.17, 0); }
  });
}
const chauHoa = (k, x, y, z) => { k.lathe('stucco', [[0.07, 0], [0.12, 0.12], [0.06, 0.26], [0.09, 0.3]], x, y, z, { seg: 10 }); k.sph('gold', 0.13, x, y + 0.42, z, { seg: 7 }); };
// cửa võng thếp vàng giữa hai cột
export function cuaVong(k, x, y, z, w) {
  k.in(xf(x, y, z), () => {
    k.box('woodRed', w, 0.62, 0.05); const n = 3;
    for (let i = 0; i < n; i++) { const c = -w / 2 + (w * (i + 0.5)) / n; panelFrame(k, c, 0.08, 0.025, w / n - 0.1, 0.46, { key: 'gold', t: 0.035, d: 0.02 }); k.sph('gold', 0.13, c, 0.31, 0.03, { sx: 1.7, sy: 0.9, sz: 0.25, seg: 8 }); }
    for (const d of [-1, 1]) { curl(k, 'gold', xf(d * (w / 2 - 0.3), -0.14, 0.02), { r: 0.13, t: 0.035, dir: d, lead: [[0.6, 0.1], [0.4, 0.1]] }); leaf(k, 'gold', d * (w / 2 - 0.08), 0, 0, 0.5, PI); }
    k.box('gold', w, 0.04, 0.07, 0, -0.02, 0);
  });
}

// ------------------------------------------------------------------ đồ vật ngoài sân, đặt theo toạ độ (u, v)
export function siteProps() {
  const k = new Kit('props');
  PONDS.forEach((p, i) => (i < 4 ? pondRail(k, p, { S: 'stuccoOld', R: 'stuccoOld', h: 0.95 }) : pondRail(k, p, { S: 'stucco', R: 'green', h: 1.0 }, 2.6)));
  const at = (fn, list, ...a) => list.forEach(([u, v, ...r]) => fn(k, X(u), Z(v), ...a, ...r));
  at(denDa, [[-2.3, 11], [4.1, 11], [-2.3, 25], [4.1, 25], [-2.3, 39], [4.1, 39], [-2.2, 74], [3.8, 74], [-2.2, 90], [3.8, 90], [-5.4, 105], [5.8, 105], [-14.4, 116.4], [16.8, 116.4], [-14.4, 148], [16.8, 148], [-8.6, 224.6], [8.6, 224.6], [-14.2, 257.4], [11.2, 257.4]]);
  const F = [[-4.0, 7.2, 0], [5.8, 7.2, 1], [-4.0, 32, 2], [5.8, 32, 0], [-4.0, 57, 1], [5.8, 57, 2], [-4.2, 71.8, 0], [5.4, 71.8, 2], [-15.2, 119, 1], [17.6, 119, 0], [-15.2, 145.6, 2], [17.6, 145.6, 3], [-11, 167, 0], [10.6, 167, 1], [-11, 186.4, 2], [10.6, 186.4, 0], [-7.6, -22.6, 1], [6.2, -22.6, 0]];
  for (const [u, v, c] of F) coHoi(k, X(u), Z(v), c, 5.6, u < 0 ? 0.25 : -0.15);
  luHuong(k, X(-0.1), Z(184.5), 1.0); luHuong(k, X(-1.6), Z(250), 1.05);
  at(gheDa, [[-5.6, 18, PI / 2], [7.4, 18, PI / 2], [-5.6, 46, PI / 2], [7.4, 46, PI / 2], [-5.4, 82, PI / 2], [7.0, 82, PI / 2]]);
  return k;
}
// chỗ đặt chậu cây: [u, v, kiểu, tỷ lệ] – cây trồng trong plants.js
export const POTS = [
  ...[-3.3, 5.1].flatMap((u) => [16, 30, 44].map((v) => [u, v, 'hoa', 1.1])), ...[-3.1, 4.7].flatMap((u) => [80, 95].map((v) => [u, v, 'hoa', 1.1])),
  [-3.4, 106.0, 'sen', 1.35], [3.8, 106.0, 'sen', 1.35], [-3.6, 4.8, 'hoa', 1.2], [3.6, 4.8, 'hoa', 1.2], [-3.6, 58.8, 'canh', 1.2], [6.6, 58.8, 'canh', 1.2],
  [-8.2, 153.9, 'canh', 1.6], [6.4, 153.9, 'canh', 1.6], [19.3, 136.4, 'hoa', 1.2], [19.3, 132.2, 'hoa', 1.2], [-21.0, 137.4, 'hoa', 1.2], [-21.0, 133.0, 'hoa', 1.2],
  ...[-13.6, 13.2].flatMap((u) => [167.5, 172.5, 177.5, 182.5].map((v) => [u, v, 'canh', 1.5])), [-6.4, 188, 'canh', 1.5], [6.0, 188, 'canh', 1.5],
  ...[-14.2, 11.8].flatMap((u) => [233, 238.5, 244, 249.5].map((v) => [u, v, 'canh', 1.5])), [-7.2, 256.8, 'canh', 1.5], [4.0, 256.8, 'canh', 1.5], [-13.8, 255.6, 'hoa', 1.3], [10.6, 255.6, 'hoa', 1.3],
];
export function pots() { const k = new Kit('pots'); for (const [u, v, t, s] of POTS) chau(k, X(u), Z(v), s, 0.04, t === 'canh' ? 'stone' : 'pot'); return k; }
