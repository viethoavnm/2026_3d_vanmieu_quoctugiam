// Cây cối: thân cành là ống uốn, tán lá là các cụm thẻ lá có pháp tuyến hướng ra ngoài tán nên bắt sáng mềm như khối.
import * as THREE from 'three';
import { Kit, xf, rng, lerp, clamp, spline, cached, shape } from './kit.js';
import { X, Z, PONDS } from './layout.js';
import { LEAF } from './textures.js';
import { POTS } from './props.js';
import { WATER_Y } from './site.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const col = (h) => new THREE.Color(h), _c = new THREE.Color();
const unit = (R) => { const y = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - y * y); return V(Math.cos(a) * q, y, Math.sin(a) * q); };

let FAR = false; // đang dựng bản nhìn xa
const coarse = (g) => { const f = g.tube.bind(g); g.tube = (key, path, r, o = {}) => ((o.seg ?? 7) <= 4 ? g : f(key, path.length > 7 ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : path, r, { ...o, seg: Math.max(4, (o.seg ?? 7) - 3) })); return g; };
const treeKit = () => (FAR ? coarse(new Kit()) : new Kit());

class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(x, y, z, n, u, v, c) { this.p.push(x, y, z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c.r, c.g, c.b); }
  // thẻ lá: tâm o, hai nửa cạnh a, b; n là pháp tuyến dùng để tô sáng
  quad(o, a, b, n, cell, c) {
    const q = this.p.length / 3, [cu, cv] = LEAF[cell];
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.vert(o.x + a.x * s + b.x * t, o.y + a.y * s + b.y * t, o.z + a.z * s + b.z * t, n, (cu + 0.5 + s * 0.49) / 4, (cv + 0.5 + t * 0.49) / 2, c);
    this.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  // dải lá uốn theo đường path, nửa bề rộng w theo hướng side
  strip(path, side, w, cell, c, n = UP) {
    const q = this.p.length / 3, [cu, cv] = LEAF[cell], L = path.length - 1;
    path.forEach((p, i) => { for (const t of [-1, 1]) this.vert(p.x + side.x * w * t, p.y + side.y * w * t, p.z + side.z * w * t, n, (cu + 0.01 + (i / L) * 0.98) / 4, (cv + 0.5 + t * 0.49) / 2, c); });
    for (let i = 0; i < L; i++) { const a = q + i * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  // lõi tối bên trong cụm lá, che khoảng hở
  core(o, rx, ry, c) {
    const g = cached(FAR ? 'ico0' : 'ico', () => new THREE.IcosahedronGeometry(1, FAR ? 0 : 1)), P = g.attributes.position, q = this.p.length / 3, [cu, cv] = LEAF.solid;
    for (let i = 0; i < P.count; i++) { const n = V(P.getX(i), P.getY(i), P.getZ(i)); this.vert(o.x + n.x * rx, o.y + n.y * ry, o.z + n.z * rx, n, (cu + 0.5 + n.x * 0.33 + n.z * 0.14) / 4, (cv + 0.5 + n.y * 0.33 - n.z * 0.14) / 2, c); this.i.push(q + i); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(this.i); return g;
  }
}

// Rải thẻ lá quanh một cụm. mid/ext: tâm và bán kính cả tán, để phần dưới và trong tán tối hơn.
function clump(cards, R, p, r, { cell = 'broad', size = 0.55, per = 24, dark, light, squash = 0.72, mid = p, ext = r, core = 0.5 }) {
  R = rng(((p.x * 913 + p.y * 577 + p.z * 331) * 97) >>> 0); if (FAR) { per = Math.ceil(per * 0.4); size *= 1.42; }
  const sh = 0.86 + R() * 0.28;
  if (core) cards.core(p, r * core, r * core * squash, _c.copy(dark).multiplyScalar(0.72 * sh).clone());
  for (let j = 0; j < per; j++) {
    const d = unit(R); if (d.y < -0.5 && R() < 0.3) d.y *= -1;
    const e = r * (1.04 - 0.62 * R() * R()), o = V(p.x + d.x * e, p.y + d.y * e * squash, p.z + d.z * e);
    const out = V().subVectors(o, mid).divideScalar(ext), n = V().addScaledVector(out, 0.8).addScaledVector(d, 0.6).addScaledVector(UP, 0.3).normalize();
    const f = V().copy(d).addScaledVector(unit(R), 0.75).normalize(), a = V().crossVectors(f, unit(R)).normalize(), b = V().crossVectors(f, a), s = size * (0.75 + R() * 0.55);
    const t = clamp(0.3 + d.y * 0.32 + out.y * 0.34 + (e / r - 0.8) * 0.9 + (R() - 0.5) * 0.34);
    cards.quad(o, a.multiplyScalar(s), b.multiplyScalar(s), n, cell, _c.lerpColors(dark, light, t).multiplyScalar(sh).clone());
  }
}

// ------------------------------------------------------------------ các loài cây; mỗi hàm trả về { bark, leaf }
const done = (k, cards) => ({ kit: k, leaf: cards.geometry() });

// cây cổ thụ tán dù, thân uốn (xà cừ, muỗm, bàng)
function coThu(seed, { h = 12, rx = 4.9, ry = 3.1, fork = 0.36, r0 = 0.4, n = 34, cr = 1.5, lean = 1.6, low = -0.3, cell = 'broad', size = 0.54, per = 46, dark = '#35521f', light = '#8fae48', limbs = 6 } = {}) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col(dark), G = col(light);
  const a0 = R() * TAU, F = V(Math.cos(a0) * lean, h * fork, Math.sin(a0) * lean), C = V(F.x * 0.7, h - ry, F.z * 0.7);
  const j = () => (R() - 0.5) * 0.7;
  k.tube('bark', spline([[0, -0.3, 0], [F.x * 0.1 + j() * 0.5, h * fork * 0.3, F.z * 0.1 + j() * 0.5], [F.x * 0.75 + j() * 0.6, h * fork * 0.68, F.z * 0.75 + j() * 0.6], F], 12), (t) => r0 * (1.02 - 0.32 * t) + r0 * 0.75 * Math.exp(-t * 8), { seg: 10 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R(), q = r0 * (2.6 + R() * 1.6); k.tube('bark', spline([[Math.cos(a) * r0 * 0.7, 0.5, Math.sin(a) * r0 * 0.7], [Math.cos(a) * r0 * 1.5, 0.16, Math.sin(a) * r0 * 1.5], [Math.cos(a + 0.2) * q, -0.06, Math.sin(a + 0.2) * q]], 5), (t) => r0 * 0.42 * (1 - t * 0.75), { seg: 6 }); }
  const limb = [];
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * TAU + R() * 0.7, q = 0.5 + R() * 0.2, E = V(C.x + Math.cos(a) * rx * q, C.y + ry * (R() * 0.5 - 0.05), C.z + Math.sin(a) * rx * q);
    const m1 = V().lerpVectors(F, E, 0.35).add(V(j() * 1.4, -0.35 + j(), j() * 1.4)), m2 = V().lerpVectors(F, E, 0.7).add(V(j() * 1.6, 0.2 + j(), j() * 1.6)), P = spline([F, m1, m2, E], 12);
    k.tube('bark', P, (t) => r0 * (0.6 - 0.44 * t), { seg: 7 }); limb.push(...P.slice(4));
  }
  const cl = [];
  for (let i = 0; i < n; i++) { const y = lerp(low, 1, (i + 0.5) / n), a = i * 2.39996 + R() * 0.6, q = Math.sqrt(Math.max(0, 1 - y * y)), s = 0.7 + R() * 0.24; cl.push([V(C.x + Math.cos(a) * q * rx * s, C.y + y * ry * s + (R() - 0.5) * 0.5, C.z + Math.sin(a) * q * rx * s), cr * (0.78 + R() * 0.46)]); }
  for (const [p, r] of cl) {
    let best = limb[0], bd = 1e9; for (const q of limb) { const d = q.distanceToSquared(p) + (q.y > p.y ? 2 : 0); if (d < bd) { bd = d; best = q; } }
    k.tube('bark', spline([best, V().lerpVectors(best, p, 0.5).add(V(j() * 0.6, 0.12, j() * 0.6)), p], 4), (t) => r0 * (0.17 - 0.11 * t), { seg: 4 });
    clump(L, R, p, r, { cell, size, per, dark: D, light: G, mid: C, ext: rx });
  }
  return done(k, L);
}
// cây đa: nhiều thân bó, rễ phụ thả xuống đất, tán rộng
function cayDa(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#2f4a20'), G = col('#7d9c44'), C = V(0, 9.2, 0), rx = 7.6, ry = 4.4, limb = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R() * 0.3, q = 0.5 + R() * 0.35; k.tube('bark', spline([[Math.cos(a) * (q + 0.85), -0.2, Math.sin(a) * (q + 0.85)], [Math.cos(a) * q, 0.9, Math.sin(a) * q], [Math.cos(a + 0.4) * q * 0.75, 2.6, Math.sin(a + 0.4) * q * 0.75], [Math.cos(a + 0.8) * 0.5, 4.8, Math.sin(a + 0.8) * 0.5]], 10), (t) => 0.42 - 0.14 * t, { seg: 8 }); }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + R() * 0.4, q = 0.55 + R() * 0.22, E = V(Math.cos(a) * rx * q, C.y + ry * (R() * 0.4 - 0.1), Math.sin(a) * rx * q), P = spline([V(Math.cos(a) * 0.3, 4.2, Math.sin(a) * 0.3), V(Math.cos(a) * rx * q * 0.4, 6.0 + R(), Math.sin(a) * rx * q * 0.4), V(Math.cos(a + 0.1) * rx * q * 0.75, 7.6 + R(), Math.sin(a + 0.1) * rx * q * 0.75), E], 12);
    k.tube('bark', P, (t) => 0.34 - 0.24 * t, { seg: 7 }); limb.push(...P.slice(4));
    for (let e = 0; e < 5; e++) { const s = P[4 + Math.floor(R() * 7)], w = 0.05 + R() * 0.09, dx = (R() - 0.5) * 0.7, dz = (R() - 0.5) * 0.7, down = e < 3 ? -0.1 : 1.6 + R() * 2.2; k.tube('bark', spline([s, V(s.x + dx * 0.6, lerp(s.y, down, 0.45), s.z + dz * 0.6), V(s.x + dx, down, s.z + dz)], 6), (t) => w * (0.75 + 0.4 * t) * (e < 3 ? 1 : 1 - t * 0.8), { seg: 5 }); }
  }
  for (let i = 0; i < 56; i++) {
    const y = lerp(-0.22, 1, (i + 0.5) / 56), a = i * 2.39996 + R() * 0.6, q = Math.sqrt(1 - y * y), s = 0.72 + R() * 0.22, p = V(Math.cos(a) * q * rx * s, C.y + y * ry * s, Math.sin(a) * q * rx * s);
    let best = limb[0], bd = 1e9; for (const o of limb) { const d = o.distanceToSquared(p); if (d < bd) { bd = d; best = o; } }
    k.tube('bark', spline([best, V().lerpVectors(best, p, 0.5), p], 3), (t) => 0.07 - 0.045 * t, { seg: 4 });
    clump(L, R, p, 1.7 * (0.8 + R() * 0.4), { cell: 'small', size: 0.56, per: 48, dark: D, light: G, mid: C, ext: rx });
  }
  return done(k, L);
}
// cây đại (hoa sứ): cành mập chạc đôi chạc ba, lá túm đầu cành
function cayDai(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#3f6626'), G = col('#8db24e'), W = col('#fff6df');
  const grow = (p, d, len, r, lv) => {
    const e = V().copy(p).addScaledVector(d, len), m = V().lerpVectors(p, e, 0.5).add(V((R() - 0.5) * 0.2, -0.05, (R() - 0.5) * 0.2));
    k.tube('barkPale', spline([p, m, e], 4), (t) => r * (1 - 0.24 * t), { seg: 6 });
    if (!lv) {
      for (let i = 0; i < 3; i++) { const f = V((R() - 0.5) * 0.7, 1, (R() - 0.5) * 0.7).normalize(), a = V().crossVectors(f, V(Math.cos(i), 0, Math.sin(i))).normalize(), b = V().crossVectors(f, a), s = 0.46 + R() * 0.14; L.quad(V(e.x, e.y + 0.03 + i * 0.07, e.z), a.multiplyScalar(s), b.multiplyScalar(s), V().copy(f).addScaledVector(V(e.x, 0, e.z).normalize(), 0.4).normalize(), 'rosette', _c.lerpColors(D, G, 0.3 + R() * 0.7).clone()); }
      if (R() < 0.55) for (let i = 0; i < 2; i++) { const a = unit(R).multiplyScalar(0.2), b = V().crossVectors(a, UP).normalize().multiplyScalar(0.2); L.quad(V(e.x, e.y + 0.2, e.z), a, b, UP, 'flower', W); }
      return;
    }
    const n = lv > 2 || R() < 0.45 ? 3 : 2, a0 = R() * TAU;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU + R() * 0.5, q = V().copy(d).multiplyScalar(0.75).add(V(Math.cos(a) * 0.72, 0.28, Math.sin(a) * 0.72)).normalize(); grow(e, q, len * (0.7 + R() * 0.16), r * 0.72, lv - 1); }
  };
  grow(V(0, -0.1, 0), V((R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5).normalize(), 1.35, 0.2, 4);
  return done(k, L);
}
// bách tán: thân thẳng, cành xếp tầng
function bachTan(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#27451f'), G = col('#5f8a44'), h = 13.5, T = 15;
  k.tube('bark', [[0, -0.2, 0], [0.03, h * 0.5, 0.02], [0, h, 0]], (t) => 0.27 * (1 - t) + 0.03, { seg: 8 });
  for (let i = 0; i < T; i++) {
    const t = i / (T - 1), y = lerp(1.7, h * 0.985, t), len = lerp(3.0, 0.34, Math.pow(t, 0.92)), m = t > 0.8 ? 5 : 7;
    for (let q = 0; q < m; q++) {
      const a = (q / m) * TAU + i * 0.45 + R() * 0.12, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x), P = [0, 0.35, 0.7, 1].map((s) => V(dir.x * len * s, y + len * (-0.1 * s + 0.24 * s * s), dir.z * len * s));
      k.tube('bark', [P[0], P[1], P[2]], (s) => 0.035 * (1 - s * 0.6), { seg: 4 });
      const c = _c.lerpColors(D, G, 0.35 + t * 0.3 + R() * 0.3).clone(), n = V(dir.x * 0.6, 1, dir.z * 0.6).normalize();
      L.strip(P, side, len * 0.27 + 0.05, 'needle', c, n); L.strip(P.map((p) => V(p.x, p.y + 0.05, p.z)), V(side.x * 0.75, 0.66, side.z * 0.75), len * 0.17 + 0.05, 'needle', c, n);
    }
  }
  return done(k, L);
}
// cau: thân mảnh, chùm lá trên ngọn
function cau(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#34571f'), G = col('#86a944'), h = 7.8 + R() * 1.6, dx = (R() - 0.5) * 0.9;
  k.tube('barkPale', spline([[0, -0.1, 0], [dx * 0.3, h * 0.5, 0], [dx, h, 0]], 8), (t) => 0.115 - 0.025 * t + 0.07 * Math.exp(-t * 14), { seg: 8 });
  k.tube('green', [[dx, h, 0], [dx, h + 0.9, 0]], (t) => 0.1 - 0.05 * t, { seg: 8 });
  for (let i = 0; i < 11; i++) { const a = i * 2.39996, up = 0.25 + (i / 11) * 1.1, s = 1.9 + R() * 0.4, d = V(Math.cos(a), 0, Math.sin(a)), side = V(-d.z, 0, d.x); L.strip([0, 0.25, 0.5, 0.75, 1].map((t) => V(dx + d.x * s * t * (1.1 - up * 0.3), h + 0.85 + s * (up * t - (0.55 + up * 0.55) * t * t), d.z * s * t * (1.1 - up * 0.3))), V(side.x, -0.15, side.z), 0.5, 'palm', _c.lerpColors(D, G, 0.3 + R() * 0.6).clone(), V(d.x * 0.5, 1, d.z * 0.5).normalize()); }
  return done(k, L);
}

// cây tán tròn cắt tỉa đứng hai bên Văn Miếu Môn
function cayDu(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#34551f'), G = col('#86a845'), C = V(0, 2.75, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R() * 0.5; k.tube('bark', spline([[Math.cos(a) * 0.1, -0.1, Math.sin(a) * 0.1], [Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3], [Math.cos(a) * 1.0, 2.1, Math.sin(a) * 1.0]], 6), (t) => 0.1 - 0.055 * t, { seg: 6 }); }
  L.core(C, 1.95, 1.45, D.clone().multiplyScalar(0.8));
  for (let i = 0; i < (FAR ? 330 : 900); i++) { const d = unit(R); if (d.y < -0.55) continue; const o = V(d.x * 2.1, C.y + d.y * 1.6, d.z * 2.1), f = V().copy(d).addScaledVector(unit(R), 0.7).normalize(), a = V().crossVectors(f, unit(R)).normalize(), b = V().crossVectors(f, a), s = (0.2 + R() * 0.09) * (FAR ? 1.6 : 1); L.quad(o, a.multiplyScalar(s), b.multiplyScalar(s), d, 'small', _c.lerpColors(D, G, clamp(0.4 + d.y * 0.4 + (R() - 0.5) * 0.5)).clone()); }
  return done(k, L);
}
// cây cảnh cắt tầng quanh Đại Trung Môn
function cayTang(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#345420'), G = col('#8cac48'), n = 5;
  k.tube('bark', spline([[0, -0.1, 0], [0.12, 0.8, 0.05], [-0.08, 1.7, -0.05], [0, 2.6, 0]], 10), (t) => 0.1 * (1 - t * 0.6), { seg: 6 });
  for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(0.5, 2.55, t), r = lerp(0.95, 0.4, t); for (let j = 0; j < (i === n - 1 ? 1 : 5); j++) { const a = (j / 5) * TAU + i, q = i === n - 1 ? 0 : r * 0.55; clump(L, R, V(Math.cos(a) * q, y + (R() - 0.5) * 0.08, Math.sin(a) * q), r * 0.56, { cell: 'small', size: 0.17, per: 34, dark: D, light: G, squash: 0.42 }); } }
  return done(k, L);
}
// cây uốn hình rồng
function cayRong(seed) {
  const R = rng(seed), k = treeKit(), L = new Cards(), D = col('#38591f'), G = col('#93b24c');
  const P = spline([[0, 0, 0], [0.9, 0.35, 0], [1.1, 1.1, 0.1], [0.2, 1.5, 0], [-0.55, 1.95, -0.1], [-0.2, 2.6, 0], [0.55, 2.75, 0], [1.0, 2.55, 0]], 34);
  k.tube('bark', P, 0.07, { seg: 5 });
  P.forEach((p, i) => { if (i) clump(L, R, V(p.x, p.y, p.z), i > 30 ? 0.36 : 0.27 - Math.abs(i - 17) * 0.002, { cell: 'small', size: 0.12, per: 16, dark: D, light: G, squash: 0.95, core: 0.8 }); });
  return done(k, L);
}

const SPECIES = {
  du: [() => cayDu(31), () => cayDu(32)], tang: [() => cayTang(41), () => cayTang(42)], rong: [() => cayRong(51)],
  coThu: [() => coThu(3), () => coThu(14, { h: 13.2, rx: 5.4, ry: 3.4, n: 38, r0: 0.46, dark: '#2f4c1f', light: '#7f9f40' }), () => coThu(25, { h: 11, rx: 4.6, ry: 3.3, lean: 0.9, dark: '#3b5a22', light: '#9ab74e' }), () => coThu(36, { h: 12.4, rx: 4.8, ry: 3.0, lean: 2.2, cell: 'small', size: 0.56, dark: '#33501f', light: '#88a646' })],
  pho: [() => coThu(47, { h: 9.4, rx: 2.9, ry: 3.0, fork: 0.42, r0: 0.22, n: 24, cr: 1.15, lean: 0.4, size: 0.44, per: 34, limbs: 4, dark: '#36541f', light: '#8aa945' }), () => coThu(58, { h: 8.6, rx: 3.0, ry: 2.6, fork: 0.4, r0: 0.2, n: 22, cr: 1.15, lean: 0.5, size: 0.43, per: 34, limbs: 4, dark: '#31501f', light: '#7b9c42' })],
  da: [() => cayDa(5)], dai: [() => cayDai(6), () => cayDai(17)], bachTan: [() => bachTan(8)], cau: [() => cau(9), () => cau(20)],
};

// [u, v, loài, tỷ lệ]
export const TREES = [
  [-5.6, 10.8, 'du', 1.0], [7.4, 10.8, 'du', 1.0],
  ...[[-5.4, 55.9], [8.4, 55.9], [-5.2, 72.4], [7.6, 72.4], [-6.0, 100.2], [7.4, 100.2], [-9.6, 7.2], [13.0, 7.2]].map(([u, v]) => [u, v, 'tang', 0.95]),
  [-11.4, 66.9, 'rong', 1.0], [12.8, 66.9, 'rong', 1.0],
  // sân trước cổng
  [-25, -19, 'coThu', 0.8], [-16, -11.5, 'coThu', 0.72], [-9.8, -17.6, 'dai', 1.0], [25, -19.5, 'coThu', 0.78], [17, -12, 'coThu', 0.72], [10, -18.6, 'dai', 1.05],
  // khu Nhập đạo
  ...[[-8.2, 12], [-9.6, 21], [-7.8, 30], [-9.4, 39], [-8.0, 47.4], [-9.2, 57.6], [9.8, 12.4], [11.6, 21.4], [9.6, 30.2], [11.4, 39.2], [10.2, 47], [11.0, 57.8]].map(([u, v], i) => [u, v, 'coThu', 0.8 + ((i * 7) % 5) * 0.05]),
  [-28.4, 9.6, 'coThu', 0.82], [-28.2, 47, 'coThu', 0.9], [-24, 57.4, 'coThu', 0.8], [28.6, 9.6, 'coThu', 0.84], [29, 47.6, 'coThu', 0.86], [26, 57, 'coThu', 0.8],
  // khu Thành đạt
  ...[[-7.8, 74.6], [-9.6, 83.4], [-7.9, 92.2], [9.4, 75], [11.8, 84], [9.6, 92.6]].map(([u, v], i) => [u, v, 'coThu', 0.82 + ((i * 3) % 4) * 0.05]),
  [-28.4, 70.2, 'coThu', 0.82], [28.4, 69.4, 'coThu', 0.8], [27.6, 106, 'coThu', 0.95], [-25.0, 106.2, 'da', 1.0], [-10.8, 106.6, 'dai', 0.95], [11.6, 106.8, 'dai', 1.0],
  // quanh giếng Thiên Quang
  [-36.6, 118.6, 'coThu', 0.8], [-36.8, 129, 'coThu', 0.86], [-36.6, 141, 'coThu', 0.8], [-35.6, 153, 'coThu', 0.86], [34.2, 118.4, 'pho', 1.05], [34.4, 134.4, 'pho', 1.1], [34.8, 152.6, 'pho', 1.1],
  [-19.8, 116.2, 'coThu', 0.56], [-7.2, 150.8, 'bachTan', 0.95], [6.6, 150.8, 'bachTan', 1.0], [-17.6, 152.6, 'coThu', 0.66], [16.6, 152.8, 'coThu', 0.66],
  // khu Đại Thành
  [-34, 166, 'coThu', 0.86], [-33.6, 196.4, 'coThu', 0.86], [-34, 206, 'coThu', 0.9], [-33.4, 216, 'coThu', 0.84], ...[165, 176, 187, 198, 209, 218].map((v, i) => [32.0 + (i % 2) * 0.6, v, 'coThu', 0.78 + (i % 3) * 0.05]),
  [-19.8, 162.4, 'dai', 1.15], [-12.6, 162.4, 'dai', 1.0], [10.6, 162.2, 'dai', 1.0], [18.8, 162.2, 'dai', 1.15], [-20.4, 198, 'coThu', 0.68], [-20.4, 208, 'coThu', 0.72], [-20.4, 216.6, 'pho', 1.0], [19.8, 198, 'coThu', 0.68], [19.8, 208.2, 'coThu', 0.7], [19.9, 216.8, 'pho', 1.0],
  // khu Thái Học
  [-33.2, 227.4, 'coThu', 0.72], [32, 228, 'coThu', 0.76], [12.2, 226.4, 'coThu', 0.74], [-13.6, 226.4, 'coThu', 0.72], [-32.8, 252.4, 'coThu', 0.8],
  ...[263, 273, 283.4, 292.6].map((v, i) => [-37 + (i % 2), v, 'coThu', 0.86]), ...[263, 273.4, 284, 293.6].map((v, i) => [33 + (i % 2), v, 'coThu', 0.86]),
  [-22.8, 260.6, 'cau', 1], [-21.4, 263.6, 'cau', 0.9], [-23.0, 266, 'cau', 1.05], [18.6, 261.4, 'cau', 1], [20.4, 264.4, 'cau', 1.06], [18.9, 267, 'cau', 0.92],
  [-26.8, 285, 'coThu', 0.72], [-27, 293, 'coThu', 0.72], [22.4, 285.8, 'coThu', 0.72], [22.8, 294.8, 'coThu', 0.74], [-15, 296.2, 'pho', 0.95], [-5.4, 296.2, 'pho', 1.0], [4.6, 296.2, 'pho', 0.95], [13, 296.2, 'pho', 1.0],
  // cây phố
  ...Array.from({ length: 12 }, (_, i) => [40.1, -16 + i * 26.5, 'pho', 0.86 + (i % 3) * 0.08]),
  ...Array.from({ length: 21 }, (_, i) => [-47 + ((i * 5) % 7) * 0.8, -18 + i * 15.6 + (((i * 11) % 7) - 3) * 1.5, i % 5 === 4 ? 'pho' : 'coThu', 0.72 + ((i * 3) % 5) * 0.075]),
  [-45, -49.8, 'coThu', 0.72], [-28, -50.2, 'pho', 1.0], [43.6, -49.8, 'pho', 1.05], [-12, 311.6, 'pho', 0.9], [14, 311.6, 'pho', 0.95],
];

export function trees(mats) {
  const g = new THREE.Group(), R = rng(99), sets = new Map();
  g.name = 'trees';
  TREES.forEach(([u, v, kind, s]) => { const i = Math.floor(R() * SPECIES[kind].length), id = kind + i; if (!sets.has(id)) sets.set(id, { make: SPECIES[kind][i], m: [], c: [] }); const e = sets.get(id), t = 0.9 + R() * 0.2; e.m.push(xf(X(u), 0.04, Z(v), R() * TAU, 0, 0, s, s * (0.94 + R() * 0.12), s)); e.c.push(new THREE.Color(t * (0.94 + R() * 0.14), t, t * (0.86 + R() * 0.2))); });
  for (const [id, e] of sets) {
    e.lod = [false, true].map((far) => {
      FAR = far; const { kit, leaf } = e.make(), parts = kit.build(mats).children.map((m) => [m.geometry, m.material]); parts.push([leaf, mats.leaf]); FAR = false;
      return parts.map(([geo, mat]) => {
        const im = new THREE.InstancedMesh(geo, mat, e.m.length); im.name = `cây:${id}${far ? ':xa' : ''}`; im.tint = mat === mats.leaf;
        if (im.tint) im.setColorAt(0, e.c[0]);
        im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im;
      });
    });
    e.at = e.m.map((m) => new THREE.Vector3().setFromMatrixPosition(m).setY(6));
  }
  // chia cây vào bản gần/xa; full = true khi sắp vẽ bóng (cần cả cây ngoài khung nhìn)
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 17);
  g.userData.update = (cam, full) => {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const k = Math.tan((cam.fov * Math.PI) / 360) * 4;
    for (const e of sets.values()) {
      const n = [0, 0];
      e.at.forEach((p, i) => { ball.center.copy(p); if (!full && !fr.intersectsSphere(ball)) return; const q = p.distanceTo(cam.position) * k < 88 ? 0 : 1; for (const im of e.lod[q]) { im.setMatrixAt(n[q], e.m[i]); if (im.tint) im.setColorAt(n[q], e.c[i]); } n[q]++; });
      e.lod.forEach((l, q) => { for (const im of l) { im.count = n[q]; im.visible = n[q] > 0; im.instanceMatrix.needsUpdate = true; if (im.tint) im.instanceColor.needsUpdate = true; } });
    }
  };
  return g;
}

// ------------------------------------------------------------------ hàng rào, bụi cắt tỉa, luống hoa, chậu cảnh, sen súng
const HEDGES = [ // [u0, v0, u1, v1, bề ngang, cao]
  [-1.55, 9, -1.55, 49.2, 0.6, 0.55], [3.35, 9, 3.35, 49.2, 0.6, 0.55], [-1.55, 53.4, -1.55, 58.6, 0.6, 0.55], [3.35, 53.4, 3.35, 58.6, 0.6, 0.55],
  [-1.55, 71.4, -1.55, 99.9, 0.6, 0.55], [3.15, 71.4, 3.15, 99.9, 0.6, 0.55], [-13, 103.95, -7.6, 103.95, 0.55, 0.5], [8, 103.95, 15.9, 103.95, 0.55, 0.5],
  [-5.1, -21.4, -5.1, -7.8, 0.6, 0.6], [5.1, -22.6, 5.1, -9.1, 0.6, 0.6], [-27.4, -7.3, -6.2, -7.3, 0.6, 0.6], [6.2, -8.6, 27.4, -8.6, 0.6, 0.6],
  [-13.1, 8.6, -3.4, 8.6, 0.55, 0.5], [5.4, 8.6, 16.5, 8.6, 0.55, 0.5], [-13.1, 49.4, -13.1, 53.4, 0.5, 0.5],
  [-23, 164.2, -8.2, 164.2, 0.5, 0.5], [6.6, 163.8, 22, 163.8, 0.5, 0.5], [28.5, 161.2, 28.5, 219.6, 0.5, 0.55], [-30.0, 192.4, -30.0, 219.6, 0.5, 0.55],
];
const BEDS = [[-12.6, 9.6, -4.2, 9.6, '#e8483a'], [6.2, 9.6, 15.8, 9.6, '#f2b632'], [-12.4, 104.8, -8.2, 104.8, '#f0a8c0'], [8.6, 104.8, 15.2, 104.8, '#e8483a'], [-26.6, -8.2, -7, -8.2, '#f2b632'], [7, -9.5, 26.6, -9.5, '#e8483a']];
const BALLS = [...[17.5, 24.5, 31.5, 38.5, 45].flatMap((v) => [[-4.9, v, 0.62], [6.7, v, 0.62]]), ...[78, 86, 94].flatMap((v) => [[-4.6, v, 0.62], [6.2, v, 0.62]]), [-6.4, 105.8, 0.7], [6.9, 105.8, 0.7], [-22, -14, 0.8], [-12.5, -20, 0.7], [13, -21, 0.7], [22, -14.5, 0.8], [-26, 40.8, 0.75], [26, 41.8, 0.75], [-12.2, 34.6, 0.6], [14.6, 26, 0.6], [-29, 200.6, 0.7], [30, 192, 0.7], [30.2, 203.6, 0.7]];

export function garden(mats) {
  const k = new Kit('vườn'), L = new Cards(), R = rng(71), D = col('#3a5c22'), G = col('#87a83f'), D2 = col('#30501f'), G2 = col('#7a9a3c');
  const fuzz = (o, n, s, cell = 'small', d = D, l = G) => { const f = V().copy(n).addScaledVector(unit(R), 0.8).normalize(), a = V().crossVectors(f, unit(R)).normalize(), b = V().crossVectors(f, a); L.quad(o, a.multiplyScalar(s), b.multiplyScalar(s), n, cell, _c.lerpColors(d, l, clamp(0.4 + n.y * 0.35 + (R() - 0.5) * 0.5)).clone()); };
  for (const [u0, v0, u1, v1, w, h] of HEDGES) {
    const len = Math.hypot(u1 - u0, v1 - v0), ry = Math.atan2(v1 - v0, u1 - u0), M = xf(X((u0 + u1) / 2), 0, Z((v0 + v1) / 2), ry), m = Math.ceil(len / 1.6);
    k.in(M, () => { for (let i = 0; i < m; i++) k.box('hedge', len / m + 0.02, h * (0.97 + R() * 0.06), w * (0.95 + R() * 0.1), -len / 2 + (len * (i + 0.5)) / m, 0.02, 0, { bevel: 0.09, tint: 0.9 + R() * 0.2 }); });
    const c = Math.round(len * (w + 2 * h) * 13);
    for (let i = 0; i < c; i++) { const x = (R() - 0.5) * len, t = R() * (w + 2 * h), top = t < w, s = t < w + h ? 1 : -1, p = top ? V(x, h + 0.02, t - w / 2) : V(x, R() * h, (s * w) / 2), n = top ? V(0, 1, 0) : V(0, 0.35, s).normalize(); fuzz(p.applyMatrix4(M), n.transformDirection(M), 0.1 + R() * 0.05); }
  }
  for (const [u, v, r] of BALLS) { const p = V(X(u), r * 0.82, Z(v)); k.sph('hedge', r * 0.9, p.x, p.y, p.z, { seg: 14, sy: 0.92 }); for (let i = 0; i < 260; i++) { const d = unit(R); if (d.y < -0.7) continue; fuzz(V(p.x + d.x * r * 0.97, p.y + d.y * r * 0.9, p.z + d.z * r * 0.97), d, 0.1 + R() * 0.05); } }
  for (const [u0, v0, u1, v1, c] of BEDS) { const len = Math.hypot(u1 - u0, v1 - v0), C = col(c), C2 = C.clone().multiplyScalar(0.72); for (let i = 0; i < len * 22; i++) { const t = R(), o = V(X(lerp(u0, u1, t)), 0.14 + R() * 0.12, Z(lerp(v0, v1, t) + (R() - 0.5) * 0.8)); fuzz(o, V((R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5).normalize(), 0.17, 'small'); if (i % 2) fuzz(V(o.x, o.y + 0.14, o.z), UP, 0.13 + R() * 0.05, 'flower', C2, C); } }
  // cỏ dại chân tường và quanh gốc cây
  const tuft = (x, z, s) => { const a = R() * TAU, d = V(Math.cos(a), 0, Math.sin(a)); for (const e of [d, V(-d.z, 0, d.x)]) L.quad(V(x, s * 0.92 + 0.02, z), V().copy(e).multiplyScalar(s), V(0, s, 0), UP, 'grass', _c.lerpColors(D, G, R()).clone()); };
  for (const [u, v, kind, s] of TREES) if (kind !== 'cau') for (let i = 0; i < 7; i++) { const a = R() * TAU, r = (kind === 'da' ? 2.2 : 0.6 + R() * 0.7) * s + 0.2; tuft(X(u) + Math.cos(a) * r, Z(v) + Math.sin(a) * r, 0.13 + R() * 0.1); }
  // chậu cảnh
  for (const [u, v, t, s] of POTS) {
    const x = X(u), z = Z(v), y = 0.04 + 0.46 * s;
    if (t === 'hoa') { clump(L, R, V(x, y + 0.34 * s, z), 0.42 * s, { cell: 'small', size: 0.13 * s, per: 90, dark: D, light: G, squash: 0.9 }); const C = col(['#e8483a', '#f2b632', '#f0a0bd', '#f6efe0'][Math.floor(R() * 4)]); for (let i = 0; i < 14; i++) { const d = unit(R); d.y = Math.abs(d.y); fuzz(V(x + d.x * 0.43 * s, y + (0.36 + d.y * 0.4) * s, z + d.z * 0.43 * s), d, 0.09 * s, 'flower', C, C); } }
    else if (t === 'canh') {
      const a = R() * TAU, dx = Math.cos(a), dz = Math.sin(a), P = spline([[x, y - 0.05, z], [x + dx * 0.18 * s, y + 0.22 * s, z + dz * 0.18 * s], [x - dx * 0.12 * s, y + 0.5 * s, z - dz * 0.12 * s], [x + dx * 0.1 * s, y + 0.95 * s, z + dz * 0.1 * s]], 10);
      k.tube('bark', P, (q) => 0.075 * s * (1 - q * 0.65), { seg: 6 });
      for (let i = 0; i < 5; i++) { const e = P[Math.min(10, 3 + i * 2)], b = a + i * 2.2, r = (i === 4 ? 0.3 : 0.27) * s, o = i === 4 ? V(e.x, e.y + 0.08 * s, e.z) : V(e.x + Math.cos(b) * 0.3 * s, e.y + 0.05 * s, e.z + Math.sin(b) * 0.3 * s); k.tube('bark', [e, V().lerpVectors(e, o, 0.6), o], 0.022 * s, { seg: 4 }); clump(L, R, o, r, { cell: 'small', size: 0.13 * s, per: 22, dark: D2, light: G2, squash: 0.45 }); }
    } else for (let i = 0; i < 8; i++) { const a = i * 2.4, q = (0.1 + (i / 8) * 0.34) * s, h = (0.75 - (i % 3) * 0.16) * s, p = V(x + Math.cos(a) * q, y + h, z + Math.sin(a) * q); k.tube('green', [[x + Math.cos(a) * 0.08, y - 0.06, z + Math.sin(a) * 0.08], [p.x, p.y, p.z]], 0.012, { seg: 4 }); i === 5 || i === 2 ? k.inst('lotus', lotus(), 'lotus', xf(p.x, p.y, p.z, a, 0, 0, 0.8 * s)) : k.inst('lotusLeaf', lotusLeaf(), 'lily', xf(p.x, p.y, p.z, a, 0.25, 0, 0.27 * s)); }
  }
  // súng và sen trong bốn hồ vuông
  PONDS.slice(0, 4).forEach((p, i) => {
    const Q = rng(200 + i), hw = p.w / 2 - 0.9, hd = p.d / 2 - 1.2, spots = Array.from({ length: 7 }, () => [(Q() * 2 - 1) * hw, (Q() * 2 - 1) * hd, 0.9 + Q() * 1.5]);
    for (const [cx, cz, r] of spots) for (let j = 0; j < 17; j++) {
      const a = Q() * TAU, d = Math.sqrt(Q()) * r, x = clamp(cx + Math.cos(a) * d, -hw, hw), z = clamp(cz + Math.sin(a) * d, -hd, hd), s = 0.18 + Q() * 0.2, c = 0.75 + Q() * 0.4;
      k.inst('pad', pad(), 'lily', xf(X(p.u) + x, WATER_Y + 0.015 + j * 0.0012, Z(p.v) + z, Q() * TAU, 0, 0, s), new THREE.Color(c * (0.9 + Q() * 0.25), c, c * 0.8));
      if (j % 6 === 0) k.inst('lotus', lotus(), 'lotus', xf(X(p.u) + x, WATER_Y + 0.1, Z(p.v) + z, a, 0, 0, 0.5 + Q() * 0.3));
      if (i % 2 === 0 && j % 5 === 1) { const h = 0.35 + Q() * 0.5; k.tube('green', [[X(p.u) + x, WATER_Y, Z(p.v) + z], [X(p.u) + x + 0.05, WATER_Y + h, Z(p.v) + z]], 0.014, { seg: 4 }); k.inst('lotusLeaf', lotusLeaf(), 'lily', xf(X(p.u) + x + 0.05, WATER_Y + h, Z(p.v) + z, a, 0.2, 0.1, 0.34 + Q() * 0.14)); }
    }
  });
  const g = k.build(mats), leaf = new THREE.Mesh(L.geometry(), mats.leaf); leaf.castShadow = leaf.receiveShadow = true; leaf.name = 'vườn:lá'; g.add(leaf);
  return g;
}
const pad = () => cached('pad', () => { const n = 18, pts = [[0, 0]]; for (let i = 0; i <= n; i++) { const a = 0.22 + (i / n) * (TAU - 0.44); pts.push([Math.cos(a), Math.sin(a)]); } const g = new THREE.ShapeGeometry(shape(pts)); g.rotateX(-Math.PI / 2); return g; });
const lotusLeaf = () => cached('lotusLeaf', () => { const g = new THREE.CircleGeometry(1, 18, 0, TAU), p = g.attributes.position; g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, r * 0.16 + Math.sin(a * 5) * 0.06 * r); } g.computeVertexNormals(); return g; });
const lotus = () => cached('lotus', () => {
  const pos = [], c = [], A = col('#fff3f0'), B = col('#e5749c');
  for (const [n, tilt, s, off] of [[8, 0.35, 0.3, 0], [8, 0.85, 0.27, 0.39], [5, 1.2, 0.2, 0.1]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + off, m = xf(0, 0, 0, a, 0, 0), P = [[0, 0, 0], [0.4, 0.45, 0.08], [0.4, -0.45, 0.08], [1, 0, 0.3]].map(([x, z, y]) => V(Math.cos(tilt) * x * s - Math.sin(tilt) * y * s * 0.4, Math.sin(tilt) * x * s + y * s * 0.3, z * s * 0.62).applyMatrix4(m));
    for (const [q, w, e] of [[0, 1, 2], [1, 3, 2]]) for (const t of [q, w, e]) { pos.push(P[t].x, P[t].y, P[t].z); const k = _c.lerpColors(A, B, t === 3 ? 1 : t ? 0.45 : 0); c.push(k.r, k.g, k.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
});
