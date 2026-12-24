// Dựng dữ liệu khối nhà quanh di tích từ OpenStreetMap (© OpenStreetMap contributors, ODbL).
//   node scripts/khu-pho.mjs <tệp Overpass .json> [--ve=<mặt bằng.svg>]
// Truy vấn Overpass, vùng 21.0236,105.8300,21.0348,105.8416, "out body geom":
//   way[building]; relation[building]; way[highway]; way[natural=water]; relation[natural=water]; way[leisure]; way[landuse];
// Nhà có trong OSM giữ đúng dấu chân. Ô phố OSM chưa vẽ nhà thì chèn nhà ống ước lượng, bám theo mặt đường.
import { readFileSync, writeFileSync } from 'node:fs';
import { BASE, PHO } from '../src/layout.js';
import { rng, lerp, clamp } from '../src/kit.js';

const [tep] = process.argv.slice(2).filter((a) => !a.startsWith('--')), ve = process.argv.find((a) => a.startsWith('--ve='))?.slice(5);
const R = rng(1070), D2R = Math.PI / 180, RE = 6378137;

// ---------------------------------------------------------------- phép chiếu: cùng hệ (u, v) với layout.js
const O = { lat: 21.0285, lon: 105.8357, x: -19.0615, y: -94.9166 }, goc = 20.2957 * D2R, c = Math.cos(goc), s = Math.sin(goc);
const uv = (p) => { const x = (p.lon - O.lon) * D2R * RE * Math.cos(O.lat * D2R) - O.x, y = (p.lat - O.lat) * D2R * RE - O.y; return [x * c - y * s, x * s + y * c]; };

// ---------------------------------------------------------------- phạm vi
const HO = 1.6, XA = [70, 235]; // khe chừa quanh khu dựng chi tiết, quãng khối nhà thấp dần rồi hết
const K = BASE;
const cach = ([u, v]) => Math.hypot(Math.max(K.u0 - u, 0, u - K.u1), Math.max(K.v0 - v, 0, v - K.v1)); // khoảng cách tới khu dựng chi tiết
const tam = (g) => { const a = g.map((p) => p[0]), b = g.map((p) => p[1]); return [(Math.min(...a) + Math.max(...a)) / 2, (Math.min(...b) + Math.max(...b)) / 2]; };
const dt = (g) => g.reduce((q, p, i) => { const n = g[(i + 1) % g.length]; return q + p[0] * n[1] - n[0] * p[1]; }, 0) / 2;
// Chiều cao hiện trên mô hình: sát khu di tích thì hạ xuống để nhìn được vào trong và không đổ bóng lên sân, ra xa thì chìm dần xuống sàn
function cao(h, g) {
  const gan = Math.min(...g.map(cach)), t = clamp((cach(tam(g)) - XA[0]) / (XA[1] - XA[0]));
  return Math.min(h, 2.8 + 0.75 * gan) * (1 - t * t * (3 - 2 * t));
}

// ---------------------------------------------------------------- đọc OSM
const duong = [], nha = [], ho = [], vuon = [], cam = [];
const RONG = { primary: 14, secondary: 11, secondary_link: 8, tertiary: 9, residential: 5.5, service: 4, pedestrian: 4, footway: 2, path: 2 };
for (const e of JSON.parse(readFileSync(tep, 'utf8')).elements) {
  const t = e.tags ?? {}, vong = e.type === 'way' ? [e.geometry] : (e.members ?? []).filter((m) => m.geometry && m.role !== 'inner').map((m) => m.geometry);
  for (const g of vong) {
    if (!g) continue; const p = g.map(uv); if (!p.some((q) => cach(q) < XA[1] + 40)) continue;
    const kin = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.01; if (kin) p.pop();
    if (t.building) { if (kin && cach(tam(p)) > 0 && t.building !== 'roof') nha.push({ p, t }); }
    else if (t.highway) { if (RONG[t.highway] && !t.tunnel && !t.bridge) duong.push({ p: kin ? [...p, p[0]] : p, w: RONG[t.highway], nho: RONG[t.highway] <= 2 }); }
    else if (t.natural === 'water') ho.push(p);
    else if (t.leisure === 'park' || t.leisure === 'garden') vuon.push(p);
    else if (/pitch|stadium|sports_centre|swimming_pool/.test(t.leisure) || /forest|railway|cemetery|recreation_ground/.test(t.landuse)) cam.push(p);
  }
}

// ---------------------------------------------------------------- lưới ô nửa mét đánh dấu chỗ đã có gì
const q = 2, L = XA[1] + 30, W = Math.ceil((K.u1 - K.u0 + 2 * L) * q), H = Math.ceil((K.v1 - K.v0 + 2 * L) * q), o = new Uint8Array(W * H);
const I = (u) => (u - K.u0 + L) * q, J = (v) => (v - K.v0 + L) * q;
function to(g, val = 1) { // tô đa giác theo dòng quét
  const P = g.map(([u, v]) => [I(u), J(v)]), a = Math.max(0, Math.floor(Math.min(...P.map((p) => p[1])))), b = Math.min(H - 1, Math.ceil(Math.max(...P.map((p) => p[1]))));
  for (let j = a; j <= b; j++) {
    const y = j + 0.5, x = []; P.forEach((p, i) => { const n = P[(i + 1) % P.length]; if (p[1] > y !== n[1] > y) x.push(p[0] + ((y - p[1]) / (n[1] - p[1])) * (n[0] - p[0])); });
    x.sort((m, n) => m - n); for (let k = 0; k + 1 < x.length; k += 2) for (let i = Math.max(0, Math.round(x[k])); i < Math.min(W, Math.round(x[k + 1])); i++) o[j * W + i] = val;
  }
}
const dai = (a, b, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[0] - a[0]) / l) * r, y = ((b[1] - a[1]) / l) * r; return [[a[0] - x + y, a[1] - y - x], [b[0] + x + y, b[1] + y - x], [b[0] + x - y, b[1] + y + x], [a[0] - x - y, a[1] - y + x]]; };
const via = (w) => w / 2 + (w >= 9 ? 3 : w > 4 ? 1.2 : 0.4); // nửa lòng đường cộng vỉa hè
for (const d of duong) for (let i = 1; i < d.p.length; i++) to(dai(d.p[i - 1], d.p[i], via(d.w)));
for (const p of Object.values(PHO)) for (let i = 1; i < p.length; i++) to(dai(p[i - 1], p[i], 13)); // hai phố lớn cùng vỉa hè
for (const g of [...ho, ...vuon, ...cam]) to(g);
for (const n of nha) { to(n.p); n.p.forEach((a, i) => to(dai(a, n.p[(i + 1) % n.p.length], 0.8))); }
to([[K.u0 - HO, K.v0 - HO], [K.u1 + HO, K.v0 - HO], [K.u1 + HO, K.v1 + HO], [K.u0 - HO, K.v1 + HO]]);

// ---------------------------------------------------------------- nhà có thật trong OSM
const TANG = 3.4, khoi = [], them = (p, h) => { const z = cao(h, p); if (z > 0.7) khoi.push([z, dt(p) < 0 ? p.reverse() : p]); };
function catKhe(p) { // bỏ phần lấn vào khe trống
  const m = tam(p), canh = [[m[0] - K.u1, 0, 1, K.u1 + HO], [K.u0 - m[0], 0, -1, K.u0 - HO], [m[1] - K.v1, 1, 1, K.v1 + HO], [K.v0 - m[1], 1, -1, K.v0 - HO]].sort((a, b) => b[0] - a[0])[0], [, k, d, m0] = canh, r = [];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], x = (a[k] - m0) * d, y = (b[k] - m0) * d; if (x >= 0) r.push(a); if (x >= 0 !== y >= 0) r.push([lerp(a[0], b[0], x / (x - y)), lerp(a[1], b[1], x / (x - y))]); });
  return r;
}
let coCao = 0;
for (const { p, t } of nha) {
  const S = Math.abs(dt(p)), g = catKhe(p); if (g.length < 3 || Math.abs(dt(g)) < 6) continue;
  const that = parseFloat(t.height) || parseFloat(t['building:levels']) * TANG + 1; if (that) coCao++;
  them(g, that || (t.building === 'stadium' ? 13 : S < 25 ? 3.4 : S < 160 ? TANG * (3 + Math.floor(R() * 3)) : TANG * (2.6 + R() * 2.2)));
}
const soThat = khoi.length;

// ---------------------------------------------------------------- nhà ống chèn vào ô phố còn trống
const trong = (g) => { // hình chữ nhật g có nằm trọn trên đất trống không
  const [a, b, , d] = g, nu = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * q), nv = Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) * q);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const x = 0.04 + (0.92 * i) / nu, y = 0.04 + (0.92 * j) / nv, u = I(a[0] + (b[0] - a[0]) * x + (d[0] - a[0]) * y) | 0, v = J(a[1] + (b[1] - a[1]) * x + (d[1] - a[1]) * y) | 0; if (u < 0 || v < 0 || u >= W || v >= H || o[v * W + u]) return false; }
  return true;
};
const truc = duong.filter((d) => !d.nho).sort((a, b) => b.w - a.w);
for (let hang = 0, lui = 0; hang < 7; hang++, lui += hang % 2 ? 14.5 : 16.5) for (const d of truc) for (let i = 1; i < d.p.length; i++) for (const ben of [1, -1]) {
  const [a, b] = [d.p[i - 1], d.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 4) continue;
  const x = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y = [-x[1] * ben, x[0] * ben];
  for (let k = 0.3; k < l - 3; ) {
    const w = R() < 0.14 ? lerp(9, 13, R()) : lerp(4.2, 7.4, R()), s0 = via(d.w) + lui + (hang ? 0 : R() * 0.7); let sau = hang ? lerp(9, 13.5, R()) : lerp(11, 14, R()), g;
    const lo = () => { const P = (m, n) => [a[0] + x[0] * m + y[0] * n, a[1] + x[1] * m + y[1] * n]; return [P(k, s0), P(k + w, s0), P(k + w, s0 + sau), P(k, s0 + sau)]; };
    while (!trong((g = lo())) && sau > 7) sau -= 2;
    if (cach(tam(g)) > XA[1] || !trong(g)) { k += 1.5; continue; }
    const tang = hang ? 2 + Math.floor(R() * 3) : d.w >= 9 ? 3 + Math.floor(R() * 4) : 2 + Math.floor(R() * 4);
    if (R() > 0.035) them(g.slice(), TANG * tang + R() * 1.4);
    to(g); k += w;
  }
}

// ---------------------------------------------------------------- ghi ra: số nguyên theo đề-xi-mét, đỉnh sau ghi hiệu với đỉnh trước
const N = (x) => Math.round(x * 10), ma = (p) => { let a = 0, b = 0; return p.flatMap(([u, v]) => { const r = [N(u) - a, N(v) - b]; a = N(u); b = N(v); return r; }); };
const gan = (p, m) => p.some((x) => cach(x) < m), out = {
  nha: khoi.map(([h, p]) => [N(h), ...ma(p)]), that: soThat,
  duong: duong.filter((d) => !d.nho && gan(d.p, XA[1])).map((d) => [N(d.w), ...ma(d.p)]),
  ho: ho.filter((p) => cach(tam(p)) > 0 && gan(p, 150)).map(ma), vuon: vuon.filter((p) => gan(p, 150) && Math.abs(dt(p)) > 400 && Math.abs(dt(p)) < 60000).map(ma),
};
const json = JSON.stringify(out); writeFileSync(new URL('../src/data/khupho.json', import.meta.url), json);
console.log(`${khoi.length} khối: ${soThat} từ OSM (${coCao} có chiều cao thật), ${khoi.length - soThat} chèn thêm; ${out.duong.length} đoạn đường, ${out.ho.length} hồ, ${out.vuon.length} vườn; ${(json.length / 1024).toFixed(0)} KB`);
if (ve) {
  const f = (g) => g.map(([u, v]) => `${(v - K.v0 + 260).toFixed(1)},${(u - K.u0 + 260).toFixed(1)}`).join(' '), mau = (h) => `hsl(0 0% ${Math.round(82 - h * 2.4)}%)`;
  writeFileSync(ve, `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1270" viewBox="0 0 900 635"><rect width="900" height="635" fill="#efe9dd"/>${vuon.map((g) => `<polygon points="${f(g)}" fill="#cfe8bd"/>`).join('')}${ho.map((g) => `<polygon points="${f(g)}" fill="#6db3e8"/>`).join('')}${khoi.map(([h, g], i) => `<polygon points="${f(g)}" fill="${mau(h)}" stroke="${i < soThat ? '#c22' : '#333'}" stroke-width=".35"/>`).join('')}<rect x="260" y="260" width="${K.v1 - K.v0}" height="${K.u1 - K.u0}" fill="none" stroke="red"/></svg>`);
}
