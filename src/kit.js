// Bộ dựng hình: gom mọi khối của một công trình vào ít mesh, mỗi vật liệu một mesh.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();
const _c = new THREE.Color();

// Số ngẫu nhiên có hạt giống để sa bàn luôn dựng ra giống hệt nhau
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function xf(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    new THREE.Vector3(sx, sy, sz),
  );
}

class Bin {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
}

export class Kit {
  constructor(name = '') { this.name = name; this.bins = new Map(); this.insts = new Map(); this.lights = []; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(m) { this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top, m)); return this; }
  pop() { this.stack.pop(); return this; }
  // chạy fn trong hệ toạ độ con
  in(m, fn) { this.push(m); fn(this); this.pop(); return this; }

  // uv: 'box' chiếu theo mặt (mét), 'own' giữ uv gốc; tint: hệ số màu nhân vào vật liệu
  add(key, geo, m = null, { tint = 1, uv = 'box', uvScale = 1, uvRot = false } = {}) {
    let b = this.bins.get(key);
    if (!b) this.bins.set(key, (b = new Bin()));
    _m.copy(this.top);
    if (m) _m.multiply(m);
    _n.getNormalMatrix(_m);
    const flip = _m.determinant() < 0;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color;
    const base = b.p.length / 3;
    if (typeof tint === 'number') _c.setRGB(tint, tint, tint); else _c.set(tint);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m);
      const x = _v.x, y = _v.y, z = _v.z;
      b.p.push(x, y, z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize();
      b.n.push(_v.x, _v.y, _v.z);
      if (uv === 'own' && U) b.u.push(U.getX(k) * uvScale, U.getY(k) * uvScale);
      else {
        const ax = Math.abs(_v.x), ay = Math.abs(_v.y), az = Math.abs(_v.z);
        const s = ay >= ax && ay >= az ? x : ax >= az ? z : x, t = ay >= ax && ay >= az ? -z : y;
        uvRot ? b.u.push(t, s) : b.u.push(s, t);
      }
      if (C) b.c.push(_c.r * C.getX(k), _c.g * C.getY(k), _c.b * C.getZ(k)); else b.c.push(_c.r, _c.g, _c.b);
    }
    const I = geo.index, cnt = I ? I.count : P.count;
    for (let k = 0; k < cnt; k += 3) {
      const a = I ? I.getX(k) : k, d = I ? I.getX(k + 1) : k + 1, e = I ? I.getX(k + 2) : k + 2;
      flip ? b.i.push(base + a, base + e, base + d) : b.i.push(base + a, base + d, base + e);
    }
    return this;
  }

  // đánh dấu một nguồn sáng (dùng cho cảnh đêm); red: đèn lồng đỏ
  glow(x, y, z, power = 1, red = 0) { this.lights.push({ p: new THREE.Vector3(x, y, z).applyMatrix4(this.top), power, red }); return this; }

  // khối hộp, y là đáy
  box(key, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const grain = key.startsWith('wood') && w > h * 1.5; // thớ gỗ chạy dọc thanh nằm ngang
    return this.add(key, boxGeo(w, h, d, o.bevel ?? 0), xf(x, y + h / 2, z, o.ry, o.rx, o.rz), grain ? { ...o, uvRot: true } : o);
  }
  cyl(key, r0, r1, h, x = 0, y = 0, z = 0, o = {}) {
    return this.add(key, cylGeo(r0, r1, h, o.seg ?? 14, o.open), xf(x, y + h / 2, z, o.ry, o.rx, o.rz), o);
  }
  sph(key, r, x, y, z, o = {}) {
    const g = cached(`s${o.seg ?? 12}`, () => new THREE.SphereGeometry(1, o.seg ?? 12, Math.max(6, (o.seg ?? 12) * 0.7 | 0)));
    return this.add(key, g, xf(x, y, z, o.ry, o.rx, o.rz, r * (o.sx ?? 1), r * (o.sy ?? 1), r * (o.sz ?? 1)), o);
  }
  // tiện tròn: pts = [[bán kính, cao độ], ...]
  lathe(key, pts, x = 0, y = 0, z = 0, o = {}) {
    const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), o.seg ?? 16);
    return this.add(key, o.flat ? flat(g) : g, xf(x, y, z, o.ry, o.rx, o.rz, o.s ?? 1), o);
  }
  // chóp cụt vuông nhiều cấp: pts = [[nửa cạnh, cao độ], ...] – dùng cho đấu, đế, mũ trụ
  square(key, pts, x = 0, y = 0, z = 0, o = {}) {
    const g = flat(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r * Math.SQRT2, h)), 4, Math.PI / 4));
    return this.add(key, g, xf(x, y, z, o.ry, 0, 0, o.sx ?? 1, 1, o.sz ?? 1), o);
  }
  // đùn hình phẳng (trong mặt XY) dày d theo Z, tâm tại z = 0
  slab(key, shape, d, m = null, o = {}) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 1, curveSegments: o.curve ?? 10 });
    g.translate(0, 0, -d / 2);
    return this.add(key, g, m, o);
  }
  // quét tiết diện (mảng [ngang, đứng]) dọc đường gấp khúc
  sweep(key, prof, path, o = {}) { return this.add(key, sweepGeo(prof, path, o), null, o); }
  tube(key, path, r, o = {}) { return this.add(key, tubeGeo(path, r, o.seg ?? 7), null, o); }

  // rải bản sao: cùng id thì dùng chung một InstancedMesh
  inst(id, geo, key, m, color = null) {
    let e = this.insts.get(id);
    if (!e) this.insts.set(id, (e = { geo, key, m: [], c: [] }));
    e.m.push(new THREE.Matrix4().multiplyMatrices(this.top, m));
    e.c.push(color);
  }

  // Khoá vật liệu kết thúc bằng '~' là chi tiết nhỏ, được ẩn khi máy quay ở xa.
  build(mats, { cast = true, receive = true } = {}) {
    const g = new THREE.Group();
    g.name = this.name;
    for (const [key, b] of this.bins) {
      if (!b.i.length) continue;
      const mat = pick(mats, key);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      geo.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${this.name}:${key}`;
      mesh.castShadow = cast && !mat.userData.noCast;
      mesh.receiveShadow = receive;
      mesh.userData.detail = key.endsWith('~');
      g.add(mesh);
    }
    for (const [id, e] of this.insts) {
      const mat = pick(mats, e.key);
      if (!e.geo.attributes.color) e.geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(e.geo.attributes.position.count * 3).fill(1), 3));
      const im = new THREE.InstancedMesh(e.geo, mat, e.m.length);
      im.name = `${this.name}:${id}`;
      e.m.forEach((m, i) => im.setMatrixAt(i, m));
      if (e.c.some(Boolean)) e.c.forEach((c, i) => im.setColorAt(i, c ?? WHITE));
      im.castShadow = cast && !mat.userData.noCast;
      im.receiveShadow = receive;
      im.userData.detail = e.key.endsWith('~');
      im.userData.tile = id.startsWith('tile');
      g.add(im);
    }
    g.userData.lights = this.lights;
    this.bins.clear();
    this.insts.clear();
    return g;
  }
}
const WHITE = new THREE.Color(1, 1, 1);
function pick(mats, key) {
  const m = mats[key.replace('~', '')];
  if (!m) throw new Error(`Thiếu vật liệu: ${key}`);
  return m;
}

// ---------------------------------------------------------------- hình cơ bản
const cache = new Map();
export function cached(k, f) { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; }

export function boxGeo(w, h, d, bevel = 0) {
  if (!bevel) return new THREE.BoxGeometry(w, h, d);
  // hộp vát cạnh: ba tiết diện chồng nhau, đủ bắt sáng ở mép
  const b = Math.min(bevel, w * 0.3, h * 0.3, d * 0.3);
  const X = w / 2, Y = h / 2, Zz = d / 2, pos = [], q = (a, c, e, f) => pos.push(...a, ...c, ...e, ...a, ...e, ...f);
  for (const s of [-1, 1]) {
    const t = (a, c, e, f) => (s > 0 ? q(a, c, e, f) : q(f, e, c, a));
    t([-X + b, -Y + b, s * Zz], [X - b, -Y + b, s * Zz], [X - b, Y - b, s * Zz], [-X + b, Y - b, s * Zz]);
    t([s * X, -Y + b, Zz - b], [s * X, -Y + b, -Zz + b], [s * X, Y - b, -Zz + b], [s * X, Y - b, Zz - b]);
    t([-X + b, s * Y, Zz - b], [X - b, s * Y, Zz - b], [X - b, s * Y, -Zz + b], [-X + b, s * Y, -Zz + b]);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const f = sx * sy > 0, A = [sx * X, sy * (Y - b), Zz - b], C = [sx * (X - b), sy * Y, Zz - b], E = [sx * (X - b), sy * Y, -Zz + b], F = [sx * X, sy * (Y - b), -Zz + b];
    f ? q(A, F, E, C) : q(C, E, F, A);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = sx * sz > 0, A = [sx * X, -Y + b, sz * (Zz - b)], C = [sx * (X - b), -Y + b, sz * Zz], E = [sx * (X - b), Y - b, sz * Zz], F = [sx * X, Y - b, sz * (Zz - b)];
    f ? q(C, A, F, E) : q(A, C, E, F);
  }
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const f = sy * sz > 0, A = [-X + b, sy * (Y - b), sz * Zz], C = [X - b, sy * (Y - b), sz * Zz], E = [X - b, sy * Y, sz * (Zz - b)], F = [-X + b, sy * Y, sz * (Zz - b)];
    f ? q(A, C, E, F) : q(F, E, C, A);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const A = [sx * X, sy * (Y - b), sz * (Zz - b)], C = [sx * (X - b), sy * Y, sz * (Zz - b)], E = [sx * (X - b), sy * (Y - b), sz * Zz];
    sx * sy * sz > 0 ? pos.push(...A, ...C, ...E) : pos.push(...E, ...C, ...A);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export function cylGeo(r0, r1, h, seg = 14, open = false) { return new THREE.CylinderGeometry(r0, r1, h, seg, 1, open); }

export function flat(g) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; }

// Quét tiết diện kín dọc đường đi. prof theo thứ tự ngược chiều kim đồng hồ nhìn từ đầu mút.
// scale(t) thu phóng tiết diện theo chiều dài; up là hướng "đứng" của tiết diện.
export function sweepGeo(prof, path, { scale = () => 1, up = [0, 1, 0], caps = true } = {}) {
  const pts = path.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const U = new THREE.Vector3(...up), pos = [], idx = [];
  const L = pts.length, K = prof.length, rings = [];
  for (let i = 0; i < L; i++) {
    const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, L - 1)], pts[Math.max(i - 1, 0)]).normalize();
    const side = new THREE.Vector3().crossVectors(t, U).normalize();
    const nn = new THREE.Vector3().crossVectors(side, t).normalize();
    const s = scale(i / (L - 1));
    rings.push(prof.map(([a, b]) => new THREE.Vector3().copy(pts[i]).addScaledVector(side, a * s).addScaledVector(nn, b * s)));
  }
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < K; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % K], c = rings[i + 1][(k + 1) % K], d = rings[i + 1][k];
    tri(a, c, b); tri(a, d, c);
  }
  if (caps) for (let k = 1; k < K - 1; k++) {
    tri(rings[0][0], rings[0][k], rings[0][k + 1]);
    tri(rings[L - 1][0], rings[L - 1][k + 1], rings[L - 1][k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// ống bo tròn có bán kính thay đổi: r là số hoặc hàm r(t)
export function tubeGeo(path, r, seg = 7) {
  const pts = path.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const L = pts.length, R = typeof r === 'function' ? r : () => r;
  const pos = [], nor = [], idx = [];
  let side = null;
  for (let i = 0; i < L; i++) {
    const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, L - 1)], pts[Math.max(i - 1, 0)]).normalize();
    if (!side) side = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    side.addScaledVector(t, -side.dot(t)).normalize();
    const up = new THREE.Vector3().crossVectors(side, t);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, n = new THREE.Vector3().addScaledVector(side, Math.cos(a)).addScaledVector(up, Math.sin(a));
      const rr = R(i / (L - 1));
      pos.push(pts[i].x + n.x * rr, pts[i].y + n.y * rr, pts[i].z + n.z * rr);
      nor.push(n.x, n.y, n.z);
    }
  }
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + ((k + 1) % seg), c = b + seg, d = a + seg;
    idx.push(a, c, b, a, d, c);
  }
  for (const [i, s] of [[0, 1], [L - 1, -1]]) {
    const c = pos.length / 3;
    pos.push(pts[i].x, pts[i].y, pts[i].z);
    const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, L - 1)], pts[Math.max(i - 1, 0)]).normalize().multiplyScalar(-s);
    nor.push(t.x, t.y, t.z);
    for (let k = 0; k < seg; k++) s > 0 ? idx.push(c, i * seg + k, i * seg + ((k + 1) % seg)) : idx.push(c, i * seg + ((k + 1) % seg), i * seg + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export const rect = (w, h, y0 = 0) => [[w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h], [-w / 2, y0]];

// đường cong mượt qua các điểm
export function spline(pts, n = 24, closed = false) {
  return new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'centripetal').getPoints(n);
}
export function shape(pts, holes = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}
// vòm: đa giác chân phẳng, đỉnh bán nguyệt
export function archPts(w, h, x = 0, y = 0, n = 14, rise = 1) {
  const r = w / 2, pts = [[x - r, y]];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([x + Math.cos(a) * r, y + h - r * rise + Math.sin(a) * r * rise]); }
  pts.push([x + r, y]);
  return pts;
}
