// Linh vật và hoa văn trên mái, trên trụ.
import * as THREE from 'three';
import { xf, shape, spline, cached } from './kit.js';

const spiral = (cx, cy, r0, r1, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });
const spike = () => cached('spike', () => { const g = new THREE.ConeGeometry(0.5, 1, 4); g.translate(0, 0.5, 0); return g; });
const leafGeo = () => cached('leafOrn', () => { const g = new THREE.ExtrudeGeometry(shape([[0, 0], [0.16, 0.12], [0.2, 0.34], [0.12, 0.62], [0.16, 0.86], [0.03, 1.02], [-0.03, 0.74], [-0.16, 0.5], [-0.18, 0.24]]), { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); g.translate(0, 0, -0.07); return g; });
export const leaf = (k, key, x, y, z, s, rz = 0, ry = 0, sx = s) => k.add(key, leafGeo(), xf(x, y, z, ry, 0, rz, sx, s, s));

// vòng xoắn mây trong mặt phẳng XY cục bộ
export function curl(k, key, m, { r = 0.3, t = 0.06, turns = 1.35, lead = [[-0.5, -0.32], [-0.2, -0.34]], dir = 1 } = {}) {
  const s = spiral(0, 0, r, r * 0.22, -Math.PI / 2, -Math.PI / 2 + dir * turns * Math.PI * 2, 18);
  k.in(m, () => k.tube(key, spline([...lead.map(([x, y]) => [x * dir, y, 0]), ...s], 30), (q) => t * (1 - q * 0.55), { seg: 6 }));
}

// đầu đao: rồng mây cuộn ngược, +X là hướng ra góc mái
export function dauDao(k, key, m, s = 1) {
  k.in(m, () => k.in(xf(0, 0, 0, 0, 0, 0, s, s, s * 0.8), () => {
    k.tube(key, spline([[-0.45, -0.1, 0], [-0.1, 0.02, 0], [0.2, 0.22, 0], [0.32, 0.55, 0], [0.2, 0.86, 0], [-0.06, 0.92, 0], [-0.2, 0.74, 0], [-0.1, 0.58, 0], [0.04, 0.64, 0]], 28), (q) => 0.1 * (1 - q * 0.6), { seg: 6 });
    k.tube(key, spline([[-0.75, -0.02, 0], [-0.55, 0.16, 0], [-0.4, 0.38, 0], [-0.52, 0.52, 0], [-0.66, 0.42, 0], [-0.58, 0.32, 0]], 18), (q) => 0.075 * (1 - q * 0.55), { seg: 6 });
    leaf(k, key, 0.33, 0.42, 0, 0.3, -1.1); leaf(k, key, 0.28, 0.78, 0, 0.3, -0.5); leaf(k, key, 0.05, 0.95, 0, 0.26, 0.2); leaf(k, key, -0.25, 0.12, 0, 0.3, 0.3);
  }));
}
// gắn đầu đao vào mút bốn bờ dải của một mái
export function corners(k, roof, key, s, { tip = 0.5, tipRise = 0.45, back = 0.1 } = {}) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const P = roof.hipPath(sx, sz, { tip, tipRise }), e = P[P.length - 1];
    dauDao(k, key, xf(e.x - sx * back, e.y - 0.02, e.z - sz * back, -Math.atan2(sz, sx)), s);
  }
}
// kìm nóc: cụm mây cuộn ở hai đầu bờ nóc
export function kimNoc(k, roof, key, s, dy = 0.3) {
  const r = roof.ridgeEnd();
  for (const sx of [-1, 1]) { const p = roof.at(0, sx * r, roof.B); dauDao(k, key, xf(p.x - sx * 0.35 * s, p.y + dy, 0, sx > 0 ? 0 : Math.PI), s); }
}

// mặt trời lửa trên đế mây
export function matTroi(k, key, x, y, s = 1, face = 'gold') {
  k.in(xf(x, y, 0, 0, 0, 0, s), () => {
    k.add(key, new THREE.TorusGeometry(0.3, 0.075, 6, 24), xf(0, 0.62, 0));
    k.cyl(face, 0.24, 0.24, 0.07, 0, 0.62 - 0.035, 0, { rx: Math.PI / 2, seg: 20 });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (-0.12 + (1.24 * i) / 8); leaf(k, key, Math.cos(a) * 0.36, 0.62 + Math.sin(a) * 0.36, 0, i === 4 ? 0.52 : 0.34, a - Math.PI / 2); }
    for (const d of [-1, 1]) { curl(k, key, xf(d * 0.42, 0.2, 0), { r: 0.17, t: 0.06, dir: -d, lead: [[0.9, -0.2], [0.5, -0.2]] }); curl(k, key, xf(d * 0.78, 0.13, 0), { r: 0.11, t: 0.045, dir: -d, lead: [[0.8, -0.12], [0.5, -0.12]] }); }
    k.box(key, 1.5, 0.16, 0.24, 0, -0.04, 0, { bevel: 0.03 });
  });
}

// rồng thân uốn dọc bờ nóc, đầu quay về +X tại x = 0
export function rongChau(k, key, m, len = 4.8, h = 0.62) {
  k.in(m, () => {
    const waves = 4, P = [];
    for (let i = 0; i <= 64; i++) { const t = i / 64, e = Math.min(1, t * 4) * 0.7 + 0.3; P.push([-len + (len - 0.55) * t, 0.12 + h * 0.5 * (1 + Math.sin(t * waves * Math.PI * 2 - Math.PI / 2)) * e, 0.05 * Math.cos(t * waves * Math.PI * 2)]); }
    P.push([-0.42, 0.5, 0], [-0.24, 0.82, 0], [-0.02, 0.98, 0]);
    const path = spline(P, 110), R = (t) => 0.045 + 0.1 * Math.min(1, t * 5) * (1 - Math.max(0, t - 0.92) * 2.2);
    k.tube(key, path, R, { seg: 8 });
    for (let i = 3; i < path.length - 6; i += 2) { const p = path[i], q = path[i + 1], a = Math.atan2(q.y - p.y, q.x - p.x), r = R(i / path.length); k.add(`${key}~`, spike(), xf(p.x - Math.sin(a) * r * 0.8, p.y + Math.cos(a) * r * 0.8, p.z, 0, 0, a + 0.5, 0.1, 0.19, 0.05)); }
    dauRong(k, key, xf(0.05, 1.0, 0));
    for (const x of [0.32, 0.62]) for (const z of [-1, 1]) k.tube(key, spline([[-len * x, 0.4, z * 0.08], [-len * x + 0.16, 0.24, z * 0.2], [-len * x + 0.02, 0.06, z * 0.18], [-len * x + 0.2, 0.02, z * 0.2]], 8), 0.045, { seg: 5 });
    leaf(k, key, -len, 0.1, 0, 0.5, 0.9); leaf(k, key, -len + 0.05, 0.12, 0, 0.42, 0.3); leaf(k, key, -len + 0.02, 0.05, 0, 0.36, 1.5);
  });
}
export function dauRong(k, key, m) {
  k.in(m, () => {
    k.sph(key, 0.17, 0, 0, 0, { sx: 1.15, sy: 0.95, sz: 0.85, seg: 10 }); k.sph(key, 0.13, 0.22, 0.02, 0, { sx: 1.3, sy: 0.6, sz: 0.75, seg: 10 });
    k.sph(key, 0.1, 0.18, -0.11, 0, { sx: 1.4, sy: 0.4, sz: 0.65, rz: -0.25, seg: 8 }); k.sph(key, 0.05, 0.36, 0.08, 0, { seg: 7 });
    for (const z of [-1, 1]) { k.sph(key, 0.045, 0.08, 0.12, z * 0.1, { seg: 7 }); k.tube(key, spline([[-0.02, 0.12, z * 0.08], [-0.16, 0.28, z * 0.12], [-0.34, 0.3, z * 0.14], [-0.4, 0.42, z * 0.12]], 10), (t) => 0.035 * (1 - t * 0.7), { seg: 5 }); k.tube(`${key}~`, spline([[0.32, 0, z * 0.07], [0.5, 0.1, z * 0.14], [0.6, 0.28, z * 0.12]], 8), 0.012, { seg: 4 }); }
    for (const a of [0.6, 1.1, 1.6, 2.1]) leaf(k, key, -0.1, 0.02, 0, 0.36, a);
  });
}
// rồng cuộn đuôi xoắn đứng (Văn Miếu Môn, Khuê Văn Các); đầu hướng +X
export function rongCuon(k, key, m, s = 1) {
  k.in(m, () => k.in(xf(0, 0, 0, 0, 0, 0, s, s, s * 0.85), () => {
    const P = spline([[0.75, 0.16, 0], [0.45, 0.1, 0], [0.1, 0.16, 0], [-0.18, 0.4, 0], [-0.3, 0.72, 0], ...spiral(-0.06, 0.95, 0.27, 0.07, Math.PI * 0.95, -Math.PI * 1.6, 16)], 60);
    k.tube(key, P, (t) => 0.115 * (1 - t * 0.6), { seg: 7 });
    for (let i = 4; i < 44; i += 3) { const p = P[i], q = P[i + 1], a = Math.atan2(q.y - p.y, q.x - p.x); k.add(key, spike(), xf(p.x + Math.sin(a) * 0.07, p.y - Math.cos(a) * 0.07, 0, 0, 0, a + Math.PI - 0.4, 0.1, 0.2, 0.06)); }
    dauRong(k, key, xf(0.86, 0.24, 0, 0, 0, 0, 0.72)); leaf(k, key, 0.3, 0.16, 0, 0.36, 0.2); leaf(k, key, 0.02, 0.3, 0, 0.34, 0.1);
  }));
}
// cá chép hoá rồng: đầu chúc xuống, đuôi vểnh; bụng quay về +X
export function caChep(k, key, m, s = 1) {
  k.in(m, () => k.in(xf(0, 0, 0, 0, 0, 0, s), () => {
    k.tube(key, spline([[0.24, 0.12, 0], [0.1, 0.16, 0], [-0.06, 0.32, 0], [-0.08, 0.55, 0], [0.04, 0.78, 0]], 22), (t) => 0.04 + 0.13 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.8, { seg: 8 });
    leaf(k, key, 0.03, 0.72, 0, 0.42, 0.55); leaf(k, key, 0.05, 0.72, 0, 0.44, -0.35); leaf(k, key, -0.18, 0.42, 0, 0.28, 1.0); leaf(k, key, 0.1, 0.3, 0.06, 0.22, -1.2);
    k.box(key, 0.6, 0.08, 0.26, 0.08, -0.03, 0, { bevel: 0.02 });
  }));
}
export function hoLo(k, key, x, y, s = 1) { // bầu rượu
  k.lathe(key, [[0, 0], [0.22, 0.02], [0.27, 0.16], [0.22, 0.32], [0.09, 0.4], [0.08, 0.44], [0.16, 0.54], [0.13, 0.66], [0.04, 0.74], [0.03, 0.84], [0, 0.86]], x, y, 0, { s });
  k.in(xf(x, y, 0, 0, 0, 0, s), () => { for (const d of [-1, 1]) { curl(k, key, xf(d * 0.42, 0.18, 0), { r: 0.14, t: 0.05, dir: -d, lead: [[0.5, -0.16], [0.2, -0.16]] }); leaf(k, key, d * 0.24, 0.34, 0, 0.36, -d * 0.5); } });
}

// búp phượng: bốn chim phượng chụm đuôi
export function bupPhuong(k, key, x, y, z, s = 1) {
  k.in(xf(x, y, z, 0, 0, 0, s), () => {
    k.lathe(key, [[0.2, 0], [0.34, 0.08], [0.36, 0.2], [0.24, 0.34], [0.12, 0.5], [0, 0.9]], 0, 0, 0, { seg: 10 });
    for (let i = 0; i < 4; i++) k.in(xf(0, 0, 0, (i * Math.PI) / 2 + Math.PI / 4), () => {
      leaf(k, key, 0.2, 0.12, 0, 1.0, -0.1); leaf(k, key, 0.3, 0.1, 0, 0.55, -0.5);
      k.tube(key, spline([[0.3, 0.12, 0], [0.42, 0.3, 0], [0.38, 0.5, 0], [0.5, 0.56, 0]], 8), (t) => 0.05 * (1 - t * 0.5), { seg: 5 });
    });
  });
}
// nghê ngồi chầu, mặt hướng +X
export function nghe(k, key, m, s = 1) {
  k.in(m, () => k.in(xf(0, 0, 0, 0, 0, 0, s), () => {
    k.box(key, 0.95, 0.12, 0.62, 0, 0, 0, { bevel: 0.03 });
    k.sph(key, 0.27, -0.18, 0.36, 0, { sx: 1.1, sy: 0.95, sz: 0.85 }); k.sph(key, 0.23, 0.08, 0.58, 0, { sy: 1.25, sz: 0.85, rz: 0.35 });
    k.sph(key, 0.2, 0.22, 0.95, 0, { sz: 0.95 }); k.sph(key, 0.13, 0.4, 0.9, 0, { sy: 0.8, sz: 0.95, seg: 9 });
    for (const z of [-1, 1]) {
      k.cyl(key, 0.065, 0.08, 0.5, 0.24, 0.1, z * 0.15, { seg: 8 }); k.sph(key, 0.09, 0.3, 0.15, z * 0.15, { sx: 1.4, sy: 0.6, seg: 8 }); k.sph(key, 0.15, -0.12, 0.22, z * 0.2, { sx: 1.3, sy: 0.85, sz: 0.7, seg: 9 });
      leaf(k, key, 0.12, 1.06, z * 0.12, 0.2, 0.5); k.sph(key, 0.035, 0.38, 1.02, z * 0.09, { seg: 6 });
    }
    for (const a of [0.4, 0.9, 1.4]) leaf(k, key, 0.06, 0.92, 0, 0.32, a);
    curl(k, key, xf(-0.46, 0.62, 0), { r: 0.15, t: 0.07, dir: 1, lead: [[0.1, -0.4], [-0.05, -0.25]] });
  }));
}
