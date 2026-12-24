// 82 bia tiến sĩ: chỗ đặt từng tấm, khối bia và rùa đúng số đo, tấm chữ nhìn xa, tấm chữ nét cao khi lại gần, bấm chọn.
import * as THREE from 'three';
import KHOA from './data/khoa.json';
import { xf, rng, clamp, shape, tubeGeo } from './kit.js';
import { STELE_HOUSES, STELE_PAVILIONS, X, Z } from './layout.js';
import { dang, vien, veMat, viTri, oUV } from './matbia.js';
import { weather, lampLit, MAU_BIA } from './materials.js';

export { KHOA };
const PI = Math.PI, abs = Math.abs, SAN = 0.32, SAN_DINH = 0.62;

// ---------------------------------------------------------------- chỗ đặt
// Bia 1442 và 1448 ở hai đình; 80 bia còn lại xếp theo năm vào tám nhà, đi từ cổng vào: bốn nhà bên trái (tây) rồi bốn nhà bên phải.
const thuTu = [4, 6, 5, 7, 0, 2, 1, 3]; // vị trí trong STELE_HOUSES: dãy trong nam, trong bắc, ngoài nam, ngoài bắc
export const CHO = KHOA.map((d, i) => ({ i, d, g: dang(d) }));
const matRa = (p, x, z) => (p.side > 0 ? [X(p.u) - z, Z(p.v) + x] : [X(p.u) + z, Z(p.v) - x]); // toạ độ trong nhà → sa bàn; mặt nhà quay ra giếng
export const NHA = [...thuTu.map((j, n) => ({ ...STELE_HOUSES[j], j, n, bia: CHO.slice(2 + n * 10, 12 + n * 10) })), ...STELE_PAVILIONS.map((p, j) => ({ ...p, j, n: 8 + j, dinh: true, bia: [CHO[p.side < 0 ? 0 : 1]] }))];
for (const h of NHA) {
  const rong = (b) => Math.max(b.g.w, b.g.rua[1]) / 100, tong = h.bia.reduce((s, b) => s + rong(b), 0), ho = h.dinh ? 0 : (h.d - 0.9 - tong) / (h.bia.length - 1); let x = h.dinh ? -tong / 2 : -(h.d - 0.9) / 2;
  for (const b of h.bia) { const w = rong(b); Object.assign(b, { nha: h, x: x + w / 2, z: h.dinh ? -0.4 : -0.32, y: h.dinh ? SAN_DINH : SAN, ry: h.side > 0 ? -PI / 2 : PI / 2 }); x += w + ho; }
}
for (const b of CHO) {
  const { g } = b, [px, pz] = matRa(b.nha, b.x, b.z), [w, h, t, L, W, H] = [g.w, g.h, g.t, ...g.rua].map((q) => q / 100), y0 = b.y + H;
  Object.assign(b, { p: new THREE.Vector3(px, y0, pz), huong: new THREE.Vector3(b.nha.side > 0 ? -1 : 1, 0, 0), w, h, t, rua: { L, W, H } });
  const a = Math.max(w, W) / 2, [x0, z0] = matRa(b.nha, b.x - a, b.z - L * 0.42), [x1, z1] = matRa(b.nha, b.x + a, b.z + L * 0.58), hop = new THREE.Box3().setFromPoints([new THREE.Vector3(x0, b.y, z0), new THREE.Vector3(x1, y0, z1)]);
  const [x2, z2] = matRa(b.nha, b.x - w / 2, b.z - t / 2), [x3, z3] = matRa(b.nha, b.x + w / 2, b.z + t / 2);
  b.hop = [hop, new THREE.Box3().setFromPoints([new THREE.Vector3(x2, y0, z2), new THREE.Vector3(x3, y0 + h, z3)])];
}
// điểm trên mặt bia: u, v từ 0 đến 1, gốc trên trái (như trên canvas)
export const tren = (b, u, v, z = 0) => { const [x, zz] = matRa(b.nha, b.x + (u - 0.5) * b.w, b.z + b.t / 2 + z); return new THREE.Vector3(x, b.p.y + (1 - v) * b.h, zz); };

// ---------------------------------------------------------------- khối
function khoiBia(b) {
  const { w, h, t, g, i } = b, v = 0.016, geo = new THREE.ExtrudeGeometry(shape(vien(g, 0, 20).map(([x, y]) => [x / 100, y / 100])), { depth: t - v * 2, bevelEnabled: true, bevelSize: v, bevelThickness: v, bevelOffset: -v, bevelSegments: 1 });
  geo.translate(0, 0, v - t / 2);
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = new Float32Array(P.count * 3), R = rng(i * 31 + 9), s = 0.95 + R() * 0.12, am = (R() - 0.5) * 0.03;
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k), y = P.getY(k), truoc = N.getZ(k) > 0.9, canh = abs(N.getZ(k)) < 0.3;
    U.setXY(k, ...(truoc ? oUV(i, x / w + 0.5, y / h) : oUV(82 + (i & 3), canh ? clamp(P.getZ(k) / t + 0.5) * 0.3 + (x > 0 ? 0.35 : 0) : x / w + 0.5, y / h)));
    const q = s * (truoc ? 1 : canh ? 0.94 : 0.88); C.set([q * (1 + am), q, q * (1 - am)], k * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); return geo;
}
// lưới tham số khép kín theo vòng a, mở theo r
function luoi(na, nr, f, day = false) {
  const p = [], ix = []; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) p.push(...f((i / na) * 2 * PI, j / nr));
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + ((i + 1) % na), c = a + na, d = b + na; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (day) { const n = nr * na; for (let i = 1; i < na - 1; i++) ix.push(n, n + i + 1, n + i); } g.setIndex(ix); g.computeVertexNormals(); return g;
}
const cau = (n = 12, m = 8) => new THREE.SphereGeometry(1, n, m), gau = (x, c, s) => Math.exp(-(((x - c) / s) ** 2)), muot = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const E1 = 2.3, sieu = (c, e = E1) => Math.sign(c) * abs(c) ** (2 / e);

// Rùa đội bia: đầu quay về +z, gốc ở mặt sàn ngay dưới tâm tấm bia. m: 0 mai trơn, 1 có sống giữa, 2 mai lục giác.
function rua(kit, b) {
  // vân đá: mai trải phẳng từ trên xuống; đầu, thân, chân chiếu theo hướng của từng mặt tam giác để vân không bị kéo thành sợi
  const k = { add(phang, g, m, { tint }) {
    let h = g.index && !phang ? g.toNonIndexed() : g.clone(); if (m) h.applyMatrix4(m); const P = h.attributes.position, U = new Float32Array(P.count * 2), l = b.i * 0.37;
    if (phang || !g.index) for (let i = 0; i < P.count; i++) { U[i * 2] = P.getX(i) + P.getY(i) * 0.3 + l; U[i * 2 + 1] = P.getZ(i) - P.getY(i) * 0.9; }
    else for (let i = 0; i < P.count; i += 3) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], [ax, ay, az, bx, by, bz] = [P.getX(i + 1) - x, P.getY(i + 1) - y, P.getZ(i + 1) - z, P.getX(i + 2) - x, P.getY(i + 2) - y, P.getZ(i + 2) - z], nx = abs(ay * bz - az * by), ny = abs(az * bx - ax * bz), nz = abs(ax * by - ay * bx);
      for (let j = i; j < i + 3; j++) { U[j * 2] = (nx > ny && nx > nz ? P.getZ(j) + 0.31 : P.getX(j)) + l; U[j * 2 + 1] = ny >= nx && ny >= nz ? P.getZ(j) : P.getY(j) + 0.17; }
    }
    h.setAttribute('uv', new THREE.BufferAttribute(U, 2)); kit.add('rua~', h, null, { tint, uv: 'own' });
  } };
  const { L, W, H } = b.rua, { d, w, t } = b, K = d.k, R = rng(d.y * 3 + 2), muon = d.dy > 1735, a = L * 0.42, bw = W / 2, mau = 0.94 + R() * 0.13, M = k.add, S = 0, T = (q) => ({ tint: q * mau });
  const loe = K === 1 ? 0.16 : K === 2 ? 0.1 : 0.17; // hai thuỳ trước của mai xoè xuống, giữa vồng lên trên cổ
  // điểm trên mặt mai: x, z trong hình bầu dục vuông góc; thuỳ trước vươn ra và rủ xuống, giữa lõm lại và vồng lên chừa chỗ cho đầu
  const len = (x, z) => { const u = abs(x / bw), q = z / a, r = Math.min(1, (u ** E1 + abs(q) ** E1) ** (1 / E1)), F = muot(0.1, 0.85, q / Math.max(0.2, r)) * r * r; return [x, H * (1 - 0.4 * r ** 2.8 + F * (0.32 * gau(x / bw, 0, 0.3) - loe * 1.1 * gau(u, 0.64, 0.26))), z + F * L * (0.055 * gau(u, 0.62, 0.3) - 0.04 * gau(x / bw, 0, 0.2))]; };
  // độ cao mặt mai tại đúng chỗ (x, z) nhìn từ trên xuống: dò ngược phép vươn ra trước của `len`
  const matMai = (x, z) => { let q = z; for (let i = 0; i < 6; i++) q += z - len(x, q)[2]; return len(x, q)[1]; }, diem = (th, r) => len(bw * r * sieu(Math.cos(th)), a * r * sieu(Math.sin(th)));
  // mai: mặt trên, gờ mép dày, mặt dưới thụt vào
  const toi = (g, f) => { const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) C.fill(f(P.getX(i), P.getY(i), P.getZ(i), i), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }; // bóng râm khắc sẵn vào màu đỉnh
  M(1, toi(luoi(36, 11, (th, q) => { const j = Math.round(q * 11); if (j <= 8) return diem(th, (j / 8) ** 0.8); const [x, y, z] = diem(th, 1), c = [0, 0.99, 0.965, 0.84][j - 8]; return [x * c, y - [0, 0.028, 0.05, 0.062][j - 8] * (H / 0.32), z * c]; }), (x, y, z, i) => [1, 1, 1, 1, 1, 1, 1, 1.03, 1.08, 0.86, 0.55, 0.4][(i / 36) | 0]), null, T(1));
  // thân đẽo thô dưới mai
  M(S, toi(luoi(28, 4, (th, q) => { const c = sieu(Math.cos(th), 3), s = sieu(Math.sin(th), 3), g = [0.9, 0.96, 0.97, 0.95, 0.86][Math.round(q * 4)] + (R() - 0.5) * (K === 2 ? 0.06 : 0.03), y = [0.6, 0.42, 0.22, 0.06, 0][Math.round(q * 4)] * H, X = bw * c * g, Z = a * s * g * 1.02; return [X, Math.max(0, Math.min(y, matMai(X, Z) - 0.055 * (H / 0.32))), Z]; }), (x, y) => 0.42 + 0.58 * muot(0.62, 0.2, y / H) - 0.2 * muot(0.12, 0, y / H)), null, T(0.86));
  // bệ kê chân bia trên lưng rùa
  kit.box('rua~', Math.min(w + 0.02, W - 0.02), H * 0.5, t + 0.09, 0, H * 0.5, 0, { bevel: 0.014, ...T(0.97) });
  // hoa văn mai
  const net = (p, r = 0.006, q = 0.66) => { const V = []; for (let i = 0; i < p.length - 1; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * r, nz = ((x1 - x0) / l) * r, P = (x, z) => { const r = ((abs(x) / bw) ** E1 + (abs(z) / a) ** E1) ** (1 / E1), f = r > 0.93 ? 0.93 / r : 1, q = len(x * f, z * f); q[1] += 0.0055; return q; }, [A, B, C, D] = [P(x0 + nx, z0 + nz), P(x1 + nx, z1 + nz), P(x1 - nx, z1 - nz), P(x0 - nx, z0 - nz)]; V.push(...A, ...B, ...C, ...A, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); M(S, g, null, T(q)); };
  if (d.m) { const z1 = a * 0.9, n = 6; k.add(S, tubeGeo(Array.from({ length: n + 1 }, (_, i) => { const z = t / 2 + 0.04 + (z1 - t / 2 - 0.04) * (i / n); const q = len(0, z); q[1] -= 0.002; return q; }), d.m === 1 ? 0.013 : 0.008, 5), null, T(1.05)); }
  if (d.m === 2) {
    const s = W / 8.4, hx = s * 1.5, hz = s * Math.sqrt(3) * 0.86;
    for (let i = -4; i <= 4; i++) for (let j = -6; j <= 6; j++) { const x = i * hx, z = (j + (i & 1 ? 0.5 : 0)) * hz, r = ((abs(x) / bw) ** E1 + (abs(z) / a) ** E1) ** (1 / E1); if (r > 0.9 || abs(z) < t / 2 + 0.05 || (z > 0 && abs(x) < W * 0.09 && z > a * 0.66)) continue; const V = (q) => Array.from({ length: 13 }, (_, n) => { const g = ((n >> 1) * PI) / 3, h = (((n + 1) >> 1) * PI) / 3; return [x + (Math.cos(g) + Math.cos(h)) * s * q * 0.5, z + (Math.sin(g) + Math.sin(h)) * s * q * 0.43]; }); net(V(0.94)); if (z > 0) net(V(0.62), 0.004, 0.72); }
  }
  // đầu liền cổ: khối cầu kéo dài về sau, nặn theo từng đời; `be` là phép nặn, dùng chung cho mắt mũi miệng để chúng luôn nằm trên mặt đá
  const rx = W * [0, 0.166, 0.15, 0.166][K], ry = H * [0, 0.49, 0.64, 0.5][K], rz = [0, 0.22, 0.24, 0.215][K], ngua = K === 2 ? 0.62 : -0.05, dayMat = K === 2 ? rz * 0.68 : rz;
  const hy = Math.hypot(ry * Math.cos(ngua), K === 2 ? dayMat * Math.sin(ngua) : 0) + 0.012, hz = L * 0.58 - (K === 2 ? Math.hypot(ry * Math.sin(ngua), dayMat * Math.cos(ngua)) : rz), sau = hz - a * 0.42;
  const be = (x, y, z) => {
    if (z < 0) return [x * rx * (1 + 0.1 * z * z), y * ry, z * sau]; let q = z;
    if (K === 1) { x *= 1 + 0.1 * muot(0, 0.7, z) * (1 - muot(-0.1, 0.5, y)); q -= 0.13 * gau(y, 0.34, 0.2) * muot(0.45, 0.9, z); y += 0.13 * gau(abs(x), 0.5, 0.26) * muot(-0.2, 0.5, z) * muot(0.1, 0.6, y); } // trán gồ, sống mũi lõm, mõm bè
    if (K === 2) { q = z > 0.5 ? 0.5 + (z - 0.5) * 0.36 : z; } // mặt phẳng như mặt nạ
    if (K === 3) { y -= 0.12 * muot(0.4, 1, z) * muot(-0.1, 0.4, y); x *= 1 - 0.1 * muot(0.5, 1, z); q += 0.07 * gau(x, 0, 0.2) * gau(y, 0.2, 0.18) * muot(0.6, 1, z); } // mõm khoằm
    return [x * rx, y * ry, q * rz];
  };
  const tai = (az, el, r = 1) => be(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).map((q) => q * r);
  const D = xf(0, hy, hz, 0, -ngua), O = (g, m, q) => k.add(S, g, new THREE.Matrix4().multiplyMatrices(D, m), T(q)), ong = (P, r, q, n = 5) => O(tubeGeo(P, r, n), xf(), q), hat = (P, r, q, sx = 1, sy = 1, sz = 1, ry2 = 0, rz2 = 0) => O(cau(9, 7), xf(...P, ry2, 0, rz2, r * sx, r * sy, r * sz), q);
  if (d.y === 1529) { // đầu rùa đã mất, chỗ ấy nay đặt một mảnh bia vỡ
    const g = new THREE.BoxGeometry(0.26, 0.3, 0.34, 2, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 91 + p.getY(i) * 47 + p.getZ(i) * 63) * 0.022; p.setXYZ(i, p.getX(i) * (1 - p.getZ(i) * 0.7) + n, p.getY(i) + n * 0.7, p.getZ(i) + n); } g.computeVertexNormals(); O(g, xf(0, 0, -0.03, 0.35, 0.2, 0.1), 0.92);
  } else {
    const so = cau(26, 18), p = so.attributes.position, C = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], q = (1 - 0.13 * muot(0.1, 0.8, y) * muot(-0.3, 0.4, z) - 0.22 * muot(-0.35, -0.95, y)) * (K === 2 ? 1 - 0.24 * muot(0.02, -0.16, y) * (0.7 + 0.6 * R()) : 1); C.set([q, q, q * (y > 0.3 ? 1.015 : 1)], i * 3); const o = K === 2 && y < -0.05 ? 0.94 + R() * 0.1 : 1; p.setXYZ(i, ...be(x, y, z).map((v) => v * o)); } // đỉnh đầu nhẵn và sẫm vì bao người đã xoa
    so.setAttribute('color', new THREE.BufferAttribute(C, 3)); so.computeVertexNormals(); O(so, xf(), 1.04);
    const mieng = (P, r = 0.0065) => ong(P.map(([u, v]) => tai(u, v, 0.996)), r, 0.4), hai = (f) => { f(-1); f(1); };
    if (K === 1) { // mắt lồi có viền, mũi bè, miệng rộng gợn sóng, hai nanh
      hai((f) => { const m = tai(f * 0.78, 0.5, 0.97); hat(m, 0.03, 0.8); O(new THREE.TorusGeometry(0.036, 0.0075, 5, 14), xf(...tai(f * 0.8, 0.5, 1.0), f * 0.95, -0.35), 0.98); hat(tai(f * 0.17, 0.12, 0.985), 0.014, 0.55, 1, 0.8); O(new THREE.ConeGeometry(0.017, 0.062, 5), xf(...tai(f * 0.74, -0.33, 1.02), f * 0.5, PI), 1.16); });
      ong([tai(-1.15, 0.72), tai(-0.7, 0.86), tai(-0.25, 0.74), tai(0, 0.7), tai(0.25, 0.74), tai(0.7, 0.86), tai(1.15, 0.72)], 0.014, 1.0, 6);
      mieng([[-1.3, -0.38], [-0.95, -0.16], [-0.5, -0.2], [-0.2, -0.1], [0, -0.13], [0.2, -0.1], [0.5, -0.2], [0.95, -0.16], [1.3, -0.38]], 0.0085);
    } else if (K === 2) { // mặt như mặt nạ: mắt lá có mí, sống mũi dài; nửa dưới đẽo thô, vài con có miệng
      hai((f) => { hat(tai(f * 0.5, 0.2, 0.985), 0.034, 0.7, 1, 0.42, 0.4, f * 0.4, f * 0.12); ong([tai(f * 0.86, 0.18), tai(f * 0.5, 0.4), tai(f * 0.12, 0.3)], 0.009, 1.1); ong([tai(f * 0.8, 0.18), tai(f * 0.5, 0.04), tai(f * 0.2, 0.1)], 0.006, 0.7); });
      ong([tai(0, 0.5, 1.0), tai(0, 0.2, 1.02), tai(0, -0.2, 1.04)], (q) => 0.009 + q * 0.009, 1.14, 6); if ([1554, 1598, 1604, 1616, 1631, 1640, 1652].includes(d.y)) mieng([[-0.28, -0.4], [-0.1, -0.42], [0, -0.4], [0.1, -0.42], [0.28, -0.4]], 0.006);
    } else { // mỏ khoằm: khe miệng vồng lên ở giữa, chóp mũi nhọn, mắt nhỏ hai bên
      mieng([[-0.92, -0.24], [-0.62, -0.1], [-0.3, -0.08], [-0.1, 0.06], [0, 0.13], [0.1, 0.06], [0.3, -0.08], [0.62, -0.1], [0.92, -0.24]], 0.008);
      O(new THREE.ConeGeometry(0.022, 0.05, 4), xf(...tai(0, 0.29, 0.985), PI / 4, 0), 0.94); hai((f) => { hat(tai(f * 0.72, 0.62, 0.985), 0.019, 0.78); hat(tai(f * 0.16, 0.34, 0.996), 0.007, 0.5); });
    }
    if (K === 3) for (const [z0, r] of [[0.2, 1.05], [0.34, 1.1]]) k.add(S, new THREE.TorusGeometry(1, 0.06, 5, 18, PI), xf(0, hy * 0.8, hz - sau * z0, 0, 0, 0, rx * r, ry * 1.06 * r, 0.22), T(0.93)); // nếp da cổ
  }
  // chân: đời đầu nép hai bên mai, 1653 chỉ đẽo khối, đời sau hai chân trước xoè ngón cạnh đầu
  const chan = (x, z, huong2, dai, ngon, r = W * 0.085) => {
    const c = Math.cos(huong2), s = Math.sin(huong2), Q = (o, l, y) => [x + s * l + c * o, y, z + c * l - s * o];
    k.add(S, tubeGeo([Q(0, -dai * 0.9, H * 0.3), Q(0, -dai * 0.1, H * 0.26), Q(0, dai * 0.6, H * 0.15), Q(0, dai, 0.03)], (q) => r * (1.0 - 0.3 * q), 9), null, T(0.93)); k.add(S, cau(10, 7), xf(...Q(0, dai * 0.86, 0.034), huong2, 0, 0, r * 0.98, 0.046, 0.085), T(0.95));
    for (let i = 0; i < ngon; i++) { const o = (i - (ngon - 1) / 2) / ngon, g = huong2 + o * 0.7; k.add(S, cau(7, 5), xf(...Q(o * r * 2.0, dai + 0.05 - abs(o) * 0.05, 0.026), g, 0.1, 0, (r * 0.86) / ngon + 0.004, 0.026, 0.06), T(0.98)); }
  };
  if (K !== 2) for (const f of [-1, 1]) { K === 1 ? chan(f * bw * 0.8, a * 0.36, f * 0.95, 0.17, 4) : chan(f * bw * (muon ? 0.66 : 0.72), a * 0.72, f * (muon ? 0.42 : 0.62), 0.2, muon || [1721, 1700].includes(d.y) ? 5 : 3, W * 0.095); chan(f * bw * 0.76, -a * 0.56, f * 2.3, 0.15, 3, W * 0.075); }
}
// đặt cả bia và rùa vào bộ dựng hình của nhà bia thứ j (theo STELE_HOUSES) hoặc đình bia
export function datBia(k, j, dinh = false) {
  for (const b of NHA.find((h) => h.j === j && !!h.dinh === dinh).bia) k.in(xf(b.x, b.y, b.z), () => { rua(k, b); k.add('bia', khoiBia(b), xf(0, b.rua.H, 0), { uv: 'own' }); });
}

// ---------------------------------------------------------------- bia đang xem
// Vài tấm chữ nét cao dùng luân phiên (bia đang xem và hai bia bên cạnh), vẽ dần từng khung hình nên không làm khựng máy.
export function makeBia(root, renderer, nho, nhaBia) {
  const net = !nho && devicePixelRatio > 1.4, PX = net ? 2048 : 1536, nhom = new THREE.Group(), trong = new THREE.PlaneGeometry(0.01, 0.01); root.add(nhom);
  const tam = Array.from({ length: nho ? 1 : net ? 2 : 3 }, () => {
    const mat = lampLit(weather(new THREE.MeshLambertMaterial({ color: MAU_BIA, emissive: '#ffffff', emissiveIntensity: 0.1, transparent: true, opacity: 0, map: new THREE.Texture(), emissiveMap: new THREE.Texture() }), { vary: 0.05, streak: 0.1 }));
    const mesh = new THREE.Mesh(trong, mat); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 2; nhom.add(mesh); return { mesh, mat, i: -1, ve: null, xong: false, luc: 0 };
  });
  const oc = document.createElement('canvas'); oc.width = 96; oc.height = 256; { const x = oc.getContext('2d'); x.lineJoin = 'round'; for (const [l, m] of [[16, 'rgba(255,196,84,.14)'], [10, 'rgba(255,200,90,.3)'], [5, 'rgba(255,212,112,1)']]) { x.strokeStyle = m; x.lineWidth = l; x.beginPath(); x.roundRect(14, 14, 68, 228, 12); x.stroke(); } }
  const khung = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(oc), { colorSpace: THREE.SRGBColorSpace }), color: new THREE.Color(1.6, 1.5, 1.3), transparent: true, depthWrite: false })); khung.visible = false; khung.renderOrder = 3; khung.frustumCulled = false; nhom.add(khung);
  const vt = new Map(), viTriCua = (i) => { if (!vt.has(i)) vt.set(i, viTri(KHOA[i]).ten.map((t) => t.khung)); return vt.get(i); };
  let dang = -1, luot = 0, soi = null; const ha = nhaBia.map(() => 0); // ha: phần đã hạ của hàng cột trước từng nhà
  const cua = (i) => tam.find((t) => t.i === i);
  function xin(i) { // giành một tấm cho bia i, bỏ tấm lâu không dùng nhất
    let t = cua(i); if (t) { t.luc = ++luot; return t; }
    t = tam.reduce((a, b) => (b.luc < a.luc ? b : a)); const b = CHO[i], { g } = b, c = document.createElement('canvas'); c.width = PX; c.height = Math.round((PX * g.h) / g.w); const x = c.getContext('2d'); x.scale(PX / g.w, PX / g.w);
    if (t.mesh.geometry !== trong) t.mesh.geometry.dispose(); t.mat.map.dispose();
    const geo = new THREE.ShapeGeometry(shape(vien(g, 1.6, 24).map(([p, q]) => [p / 100, q / 100]))), P = geo.attributes.position, U = geo.attributes.uv; for (let k = 0; k < P.count; k++) U.setXY(k, P.getX(k) / b.w + 0.5, P.getY(k) / b.h);
    Object.assign(t, { i, xong: false, luc: ++luot, c, ve: veMat(x, KHOA[i], true) }); t.mesh.geometry = geo; t.mesh.position.copy(b.p).addScaledVector(b.huong, b.t / 2 + 0.0015); t.mesh.rotation.y = b.ry; t.mat.opacity = 0; t.mesh.visible = false; return t;
  }
  function chon(i) { dang = i; if (i < 0) return; if (!nho) for (const j of [i - 1, i + 1]) if (KHOA[j] && tam.length > (j < i ? 2 : 1)) xin(j); xin(i); }
  // làm thêm một phần việc; trả về true nếu hình đã đổi
  function buoc(han, dt) {
    let doi = false; const t = [cua(dang), ...tam].find((q) => q?.ve), nha = dang >= 0 && !CHO[dang].nha.dinh ? CHO[dang].nha.j : -1;
    nhaBia.forEach((g, j) => { const to = j === nha ? 1 : 0; if (ha[j] === to) return; ha[j] = to ? Math.min(1, ha[j] + dt / 700) : Math.max(0, ha[j] - dt / 700); g.userData.truoc.position.y = -3.4 * muot(0, 1, ha[j]); g.userData.truoc.visible = ha[j] < 1; renderer.shadowMap.needsUpdate = doi = true; });
    if (t && (dang >= 0 || t.i === dang)) { const t0 = performance.now(); let r; do r = t.ve.next(); while (!r.done && performance.now() - t0 < han); if (r.done) { const m = new THREE.CanvasTexture(t.c); Object.assign(m, { colorSpace: THREE.SRGBColorSpace, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }); m.needsUpdate = true; t.mat.map = t.mat.emissiveMap = m; t.ve = null; t.xong = true; t.c = null; t.mesh.visible = true; } doi = true; }
    for (const q of tam) if (q.xong && q.mat.opacity < 1) { q.mat.opacity = Math.min(1, q.mat.opacity + dt / 320); doi = true; }
    if (khung.visible && khung.userData.t < 1) { const u = (khung.userData.t = Math.min(1, khung.userData.t + dt / 700)); khung.material.opacity = 0.75 + 0.25 * Math.cos(u * PI * 4) * (1 - u); const s = 1 + 0.35 * (1 - u) ** 3; khung.scale.set(khung.userData.w * s, khung.userData.h * s, 1); doi = true; }
    return doi;
  }
  function sang(i, j) { // khung vàng quanh tên thứ j trên bia i
    soi = i >= 0 && j != null ? [i, j] : null; khung.visible = !!soi; if (!soi) return; const b = CHO[i], [u0, v0, u1, v1] = viTriCua(i)[j];
    khung.position.copy(tren(b, (u0 + u1) / 2, (v0 + v1) / 2, 0.006)); khung.rotation.y = b.ry; Object.assign(khung.userData, { t: 0, w: (u1 - u0) * b.w * 1.36, h: (v1 - v0) * b.h * 1.14 }); khung.scale.set(khung.userData.w, khung.userData.h, 1);
  }
  const a = new THREE.Vector3();
  return { chon, buoc, sang, khungTen: viTriCua, get soi() { return soi; }, get dang() { return dang; }, san: () => cua(dang)?.xong ?? true, anhSang: (e) => tam.forEach((t) => (t.mat.emissiveIntensity = e)), hienKhi: (d) => { nhom.visible = d < 60; }, tam,
    // bia hoặc nhà bia mà tia nhìn chạm vào trước; bo: bỏ qua mọi thứ gần hơn khoảng này (phần đang được cắt mở)
    cham(ray, bo = 0) {
      let kq = null, gan = 1e9; const gap = (h) => { const p = ray.intersectBox(h, a); return p ? p.distanceTo(ray.origin) : Infinity; };
      for (const b of CHO) for (const h of b.hop) { const d = gap(h); if (d > bo && d < gan) { gan = d; kq = { i: b.i, d, p: a.clone() }; } }
      for (const n of NHA) { const d = gap(n.mai); if (d > bo && d < gan) { gan = d; kq = { nha: n, d }; } } return kq;
    },
    tenTai(i, p) { const b = CHO[i], [ux, uz] = [p.x - b.p.x, p.z - b.p.z], u = (b.nha.side > 0 ? uz : -uz) / b.w + 0.5, v = 1 - (p.y - b.p.y) / b.h; if (abs(ux) > b.t) return -1; return viTriCua(i).findIndex(([x0, y0, x1, y1]) => u > x0 && u < x1 && v > y0 && v < y1); } };
}
// hộp mái của từng nhà, để biết mái có che bia khi bấm
for (const h of NHA) { const s = h.dinh ? 4.1 : 2.8, l = h.d / 2 + (h.dinh ? 0.9 : 0.35), y = h.dinh ? 3.4 : 3.15; h.mai = new THREE.Box3(new THREE.Vector3(X(h.u) - s, y, Z(h.v) - l), new THREE.Vector3(X(h.u) + s, y + 2.2, Z(h.v) + l)); }
