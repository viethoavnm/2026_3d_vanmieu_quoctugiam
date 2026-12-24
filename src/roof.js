// Mái nhà Việt: một hàm độ cao trên mặt bằng, từ đó suy ra mặt mái, ngói, bờ nóc, bờ dải, đầu đao.
//   gable   – hai mái, tường hồi bít đốc
//   xieshan – bốn mái có khu đĩ (hai chái, góc đao cong)
//   skirt   – mái hạ chạy quanh tầng trên
// Hệ toạ độ riêng: bờ nóc dọc trục x, mặt trước là +z, y = 0 tại giọt gianh.
import * as THREE from 'three';
import { sweepGeo, rect, rng, cached, xf } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TILE_W = 0.27, TILE_E = 0.24; // bề ngang và phần lộ của viên ngói (phóng to nhẹ để còn thấy ở cỡ sa bàn)

export class Roof {
  constructor(o) {
    Object.assign(this, { type: 'gable', A: 5, B: 3, rise: 2, c: 0, y: 0, sag: 0.28, lift: 0, flare: 0, liftD: 3, pow: 2.2, go: 0.35, ridgeLift: 0, thick: 0.18 }, o);
    this.nMax = this.type === 'skirt' ? this.c : this.B;
  }
  prof(n) { const t = n / this.nMax; return this.rise * ((1 - this.sag) * t + this.sag * t * Math.abs(t)); }

  // face: 0 trước, 1 sau, 2 phải, 3 trái · s: dọc giọt gianh · n: khoảng lùi vào từ giọt gianh
  at(face, s, n, dy = 0) {
    const { A, B } = this;
    let x, z;
    if (face < 2) { x = s; z = (B - n) * (face === 0 ? 1 : -1); } else { z = s; x = (A - n) * (face === 2 ? 1 : -1); }
    let y = this.y + this.prof(n) + dy;
    if (this.ridgeLift) y += this.ridgeLift * Math.pow(Math.min(1, Math.abs(x) / A), 3) * (n / this.nMax);
    if (this.type !== 'gable' && this.lift) {
      const m = Math.max(A - Math.abs(x), B - Math.abs(z), 0) / this.liftD;
      if (m < 1) {
        const g = Math.pow(1 - m, this.pow);
        y += this.lift * g; x += Math.sign(x) * this.flare * g; z += Math.sign(z) * this.flare * g;
      }
    }
    return V(x, y, z);
  }
  smax(face, n, upper = false) {
    if (face > 1) return this.B - n;
    if (this.type === 'gable') return this.A;
    return upper ? this.A - this.c + this.go : this.A - n;
  }
  patches(face) {
    const { type, B, c } = this;
    if (face > 1) return type === 'gable' ? [] : [[0, c, false]];
    if (type === 'xieshan') return [[0, c, false], [c, B, true]];
    return [[0, this.nMax, false]];
  }
  // chiều dài theo dốc từ giọt gianh tới n
  slope(n) { let L = 0, p = 0; for (let i = 1; i <= 12; i++) { const y = this.prof((n * i) / 12); L += Math.hypot(n / 12, y - p); p = y; } return L; }

  grid(face, [n0, n1, upper], dy, flip) {
    const len = this.smax(face, n0, upper) * 2;
    const nu = Math.max(8, Math.ceil(len / 1.1)), nv = Math.max(3, Math.ceil((n1 - n0) / 0.8));
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) {
      const n = n0 + ((n1 - n0) * j) / nv, S = this.smax(face, n, upper), L = this.slope(n);
      for (let i = 0; i <= nu; i++) {
        const t = (i / nu) * 2 - 1, s = S * (this.lift ? Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)) : t);
        const p = this.at(face, s, n, dy);
        pos.push(p.x, p.y, p.z);
        uv.push(s / (TILE_W * 8), L / (TILE_E * 8));
      }
    }
    const up = face === 0 || face === 3;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, c = d + 1;
      up !== !!flip ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // mặt mái, mặt dưới, ván diềm và rui
  surface(k, { base = 'tileBase', under = 'woodRed', fascia = 'woodRed', rafter = true, tint = 1, rafterLen = 1.5 } = {}) {
    for (let f = 0; f < 4; f++) for (const p of this.patches(f)) {
      k.add(base, this.grid(f, p, 0, false), null, { uv: 'own', tint });
      k.add(under, this.grid(f, p, -this.thick, true), null, { tint: 0.55 });
    }
    for (let f = 0; f < (this.type === 'gable' ? 2 : 4); f++) {
      const S = this.smax(f, 0), N = Math.max(8, Math.ceil(S * 1.6)), path = [];
      for (let i = 0; i <= N; i++) { const t = (i / N) * 2 - 1; path.push(this.at(f, S * (this.lift ? Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)) : t), 0.03)); }
      k.add(fascia, sweepGeo([[0.05, 0.03], [-0.05, 0.03], [-0.05, -0.27], [0.05, -0.27]], path, { caps: false }));
      if (rafter) {
        const step = 0.55, m = Math.floor((S - 0.3) / step);
        for (let i = -m; i <= m; i++) {
          const s = i * step, n1 = Math.min(rafterLen, f < 2 && this.type === 'gable' ? this.B : (f < 2 ? this.A : this.B) - Math.abs(s), this.nMax);
          if (n1 < 0.35) continue;
          const a = this.at(f, s, 0.06, -this.thick - 0.05), b = this.at(f, s, n1, -this.thick - 0.05);
          k.add(`${under}~`, sweepGeo(rect(0.09, 0.1, -0.05), [a, b], { caps: false }), null, { tint: 0.8 });
        }
      }
    }
  }

  // ngói mũi hài rải từng viên
  tiles(k, { palette, seed = 1, id = 'tile' }) {
    const R = rng(seed), geo = scaleTile();
    for (let f = 0; f < 4; f++) for (const [n0, n1, upper] of this.patches(f)) {
      const L0 = this.slope(n0), L1 = this.slope(n1), rows = Math.floor((L1 - L0) / TILE_E + 0.5), k0 = Math.round(L0 / TILE_E);
      let n = n0, L = L0;
      for (let r = 0; r <= rows; r++) {
        const want = L0 + r * TILE_E;
        while (L < want && n < n1) { n += 0.01; L = this.slope(n); }
        if (n > n1) break;
        const S = this.smax(f, n, upper), off = (r + k0) & 1 ? 0.5 : 0, m = Math.ceil(S / TILE_W);
        for (let i = -m; i <= m; i++) {
          const s = (i + off) * TILE_W;
          if (Math.abs(s) > S - 0.02) continue;
          const nn = n - 0.05 + (R() - 0.5) * 0.02;
          k.inst(id, geo, 'tile', this.frame(f, s, nn, (R() - 0.5) * 0.06), palette(R));
        }
      }
    }
  }
  frame(f, s, n, twist = 0) {
    const p = this.at(f, s, n), u = this.at(f, s, n + 0.05).sub(p).normalize();
    const e = this.at(f, s + 0.05, n).sub(p).normalize();
    const N = new THREE.Vector3().crossVectors(e, u).normalize();
    if (N.y < 0) N.negate();
    const Z = u.negate(), X = new THREE.Vector3().crossVectors(N, Z).normalize();
    if (twist) X.applyAxisAngle(N, twist), Z.applyAxisAngle(N, twist);
    return new THREE.Matrix4().makeBasis(X, N, Z).setPosition(p);
  }

  // ngói ống: sống ngói chạy dọc dốc, đầu mỗi ống có mặt tròn ở giọt gianh
  tubes(k, { palette, seed = 1, w = 0.34, r = 0.085 }) {
    const R = rng(seed), seg = cached('tubeTile', () => {
      const g = new THREE.CylinderGeometry(1, 1.12, 1, 7, 1, true, -Math.PI / 2, Math.PI);
      g.rotateX(-Math.PI / 2); return g;
    }), cap = cached('tubeCap', () => { const g = new THREE.CylinderGeometry(1, 1, 0.5, 10); g.rotateX(Math.PI / 2); return g; });
    for (let f = 0; f < 4; f++) for (const [n0, n1, upper] of this.patches(f)) {
      const S = this.smax(f, n0, upper), m = Math.floor(S / w);
      for (let i = -m; i <= m; i++) {
        const s = i * w, end = upper || this.type === 'gable' ? n1 : Math.min(n1, (f < 2 ? this.A : this.B) - Math.abs(s));
        const L = this.slope(end) - this.slope(n0), q = Math.max(1, Math.round(L / 0.36));
        if (L < 0.1) continue;
        for (let j = 0; j < q; j++) {
          const a = this.at(f, s, n0 + ((end - n0) * j) / q), b = this.at(f, s, n0 + ((end - n0) * (j + 1)) / q), len = a.distanceTo(b);
          const M = this.frame(f, s, n0 + ((end - n0) * (j + 0.5)) / q);
          M.setPosition(a.add(b).multiplyScalar(0.5)).scale(V(r, r, len * 1.04));
          k.inst('tileTube', seg, 'tile', M, palette(R));
        }
        if (n0 === 0) k.inst('tileCap', cap, 'tile', this.frame(f, s, -0.03).scale(V(r * 1.25, r * 1.25, 0.06)), palette(R));
      }
    }
  }

  ridgeEnd() { return this.type === 'gable' ? this.A : this.type === 'xieshan' ? this.A - this.c + this.go : this.A - this.B; }
  ridgePath(n = 24, dy = 0) { const r = this.ridgeEnd(); return Array.from({ length: n + 1 }, (_, i) => this.at(0, -r + (2 * r * i) / n, this.B, dy)); }
  // bờ dải từ chân khu đĩ (hoặc chân tường) ra đầu đao, vểnh dần ở mút
  hipPath(sx, sz, { tip = 0.5, tipRise = 0.45, from = this.c } = {}) {
    const f = sz > 0 ? 0 : 1, out = [];
    for (let i = 0; i <= 12; i++) { const n = from * (1 - i / 12); out.push(this.at(f, sx * (this.A - n), n)); }
    const a = out[out.length - 1], d = V(sx, 0, sz).normalize(), g = a.clone().sub(out[out.length - 2]), gy = g.y / Math.hypot(g.x, g.z);
    for (let i = 1; i <= 5; i++) { const t = i / 5; out.push(a.clone().addScaledVector(d, tip * t).add(V(0, gy * tip * t + tipRise * t * t, 0))); }
    return out;
  }
  vergePath(sx, sz) {
    const f = sz > 0 ? 0 : 1, s = sx * (this.type === 'gable' ? this.A : this.A - this.c + this.go), n1 = this.type === 'gable' ? 0 : this.c * 0.92, out = [];
    for (let i = 0; i <= 12; i++) out.push(this.at(f, s, this.B + (n1 - this.B) * (i / 12)));
    return out;
  }

  // bờ nóc, bờ dải, khu đĩ
  ridges(k, { key = 'ridge', w = 0.34, h = 0.42, hw = 0.26, hh = 0.26, tip = 0.5, tipRise = 0.45, gable = 'woodRed', board = 'ridge', collar = true } = {}) {
    const { type, A, B, c, go } = this;
    const cap = (W, H) => [[W / 2, -0.12], [W / 2, H * 0.72], [W * 0.68, H * 0.74], [W * 0.68, H * 0.92], [W * 0.3, H], [-W * 0.3, H], [-W * 0.68, H * 0.92], [-W * 0.68, H * 0.74], [-W / 2, H * 0.72], [-W / 2, -0.12]];
    if (type !== 'skirt') k.sweep(key, cap(w, h), this.ridgePath());
    if (type === 'gable') return;
    const from = c;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.sweep(key, cap(hw, hh), this.hipPath(sx, sz, { tip, tipRise, from }), { scale: (t) => (t < 0.72 ? 1 : 1 - (t - 0.72) * 2.1) });
      if (type === 'xieshan') {
        const v = this.vergePath(sx, sz);
        k.sweep(key, cap(hw, hh), v);
        k.sweep(board, [[0.05, -0.02], [0.05, -0.42], [-0.05, -0.42], [-0.05, -0.02]].reverse(), v.map((p) => p.clone().add(V(sx * 0.1, 0, 0))));
      }
    }
    if (type === 'xieshan') {
      const pts = [], N = 10, zb = B - c, yb = this.y + this.prof(c) - 0.15;
      for (let i = 0; i <= N; i++) { const z = -zb + (2 * zb * i) / N; pts.push(new THREE.Vector2(z, this.at(0, 0, B - Math.abs(z), -this.thick).y)); }
      const sh = new THREE.Shape([new THREE.Vector2(-zb, yb), ...pts, new THREE.Vector2(zb, yb)]);
      for (const sx of [-1, 1]) k.slab(gable, sh, 0.12, xf(sx * (A - c), 0, 0, -Math.PI / 2));
    }
    if (type === 'skirt' && collar) {
      const a = A - c, b = B - c, y = this.y + this.rise;
      for (const s of [-1, 1]) { k.box(key, a * 2 + 0.3, 0.26, 0.24, 0, y - 0.1, s * (b + 0.03)); k.box(key, 0.24, 0.26, b * 2 + 0.3, s * (a + 0.03), y - 0.1, 0); }
    }
  }
}

// viên ngói mũi hài: mặt trên và mép trước, trục z hướng xuống dốc
function scaleTile() {
  return cached('scaleTile', () => {
    const w = TILE_W * 0.97, L = TILE_E * 2.05, y1 = 0.075, y0 = 0.012, e = 0.05;
    const P = [[-w / 2, y0, -L], [w / 2, y0, -L], [w / 2, y1 - 0.006, -0.085], [w * 0.23, y1, 0], [-w * 0.23, y1, 0], [-w / 2, y1 - 0.006, -0.085]];
    const pos = [], t = (a, b, c) => pos.push(...a, ...b, ...c);
    t(P[0], P[5], P[4]); t(P[0], P[4], P[3]); t(P[0], P[3], P[2]); t(P[0], P[2], P[1]);
    for (const [a, b] of [[2, 3], [3, 4], [4, 5]]) {
      const A = P[a], B = P[b], C = [B[0], B[1] - e, B[2]], D = [A[0], A[1] - e, A[2]];
      t(A, B, C); t(A, C, D);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  });
}

// bảng màu ngói theo tuổi mái
const mix = (list) => { const cs = list.map(([c, w]) => [new THREE.Color(c), w]), sum = cs.reduce((a, b) => a + b[1], 0); return (R) => { let r = R() * sum; for (const [c, w] of cs) { if ((r -= w) <= 0) return c.clone().multiplyScalar(0.86 + R() * 0.28); } return cs[0][0].clone(); }; };
export const PALETTE = {
  moi: mix([['#a9593b', 6], ['#b26546', 4], ['#9d5137', 4], ['#8f4c37', 1]]),
  vua: mix([['#a1573c', 5], ['#935038', 5], ['#ae674a', 3], ['#824a38', 2], ['#6e4839', 1]]),
  cu: mix([['#70503f', 5], ['#7e5843', 4], ['#5f4a3e', 4], ['#51463d', 2], ['#8c6048', 2], ['#6b6350', 2]]),
};
