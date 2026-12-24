// Mặt bia tiến sĩ: nền đá, vòm trán, diềm hoa dây, nhan đề, văn ký và tên người đỗ.
// Mọi thứ vẽ bằng xentimét, gốc ở góc trên bên trái. Cùng một hàm vẽ cho tấm nhìn xa (gộp 82 bia) và tấm nhìn gần.
import * as THREE from 'three';
import { rng, clamp } from './kit.js';
import KHOA from './data/khoa.json';
import VAN from './data/vanky.json';

const PI = Math.PI, abs = Math.abs;
export const CHU = '"Kaiti TC","STKaiti","Kaiti SC","BiauKai","DFKai-SB","KaiTi","AR PL UKai TW","Songti TC","Noto Serif CJK TC","Noto Serif TC","Source Han Serif TC","PMingLiU","SimSun",serif';
const HANG = '一二三', SO = (n) => (n > 9 ? (n > 19 ? '二三四五六'[(n / 10 | 0) - 2] : '') + '十' : '') + (n % 10 ? '一二三四五六七八九'[n % 10 - 1] : '');

// ---------------------------------------------------------------- dáng bia
// ba kiểu: 1 = 1484–1536, 2 = 1653, 3 = 1717–1780. Bia thiếu số đo lấy trung bình của kiểu.
const TB = { 1: [[154, 110, 18], [174, 110, 32]], 2: [[164, 113, 22], [163, 117, 27]], 3: [[188, 121, 24], [185, 129, 33]] };
export function dang(d) {
  const R = rng(d.y * 7 + 1), [s, r] = [d.s ?? TB[d.k][0], d.r ?? TB[d.k][1]], [h, w] = s;
  return { k: d.k, h, w, t: s[2] || TB[d.k][0][2], rua: r, vom: h * ([0, 0.122, 0.2, 0.172][d.k] + (R() - 0.5) * 0.03) };
}
// độ cao tương đối của vòm tại u = 0 (đỉnh) … 1 (vai): cung tròn; kiểu 2 pha thêm dáng nhọn
function vom(g, u) {
  const a = g.w / 2, v = g.vom, r = (a * a + v * v) / (2 * v), tron = (Math.sqrt(Math.max(0, r * r - u * u * a * a)) - r + v) / v;
  if (g.k !== 2) return tron;
  const e = 0.3; return tron * 0.35 + 0.65 * (1 - (Math.hypot(u, e) - e) / (Math.hypot(1, e) - e));
}
// viền bia lùi vào trong `lui` cm: gốc giữa đáy, y hướng lên, đi từ chân trái qua vòm sang chân phải
export function vien(g, lui = 0, n = 22) {
  const a = g.w / 2 - lui, H = g.h - lui, v = g.vom * (a / (g.w / 2)), P = [[-a, lui]];
  for (let i = 0; i <= n; i++) { const x = -a + (2 * a * i) / n; P.push([x, H - v + v * vom(g, abs(x) / a)]); }
  P.push([a, lui]); return P;
}

// ---------------------------------------------------------------- bố cục chữ
export function boCuc(d) {
  const g = dang(d), { w, h, k } = g, b = w * [0, 0.056, 0.094, 0.084][k], V = VAN[d.y] ?? {};
  const nd = { y0: k === 1 ? h * 0.148 : g.vom + h * 0.012, cao: h * [0, 0.07, 0.066, 0.06][k] };
  const P = { x0: b + 1.4, x1: w - b - 1.4, y0: nd.y0 + nd.cao + 1.6, y1: h - b - (k === 1 ? 1 : 1.6) }, W = P.x1 - P.x0, H = P.y1 - P.y0;
  // phần tên: mỗi hạng một cột đề, tên xếp thành tầng, đọc từ phải sang trái
  const N = d.g.reduce((s, e) => s + e[2].length, 0), T = N <= 4 ? 1 : N <= 12 ? 2 : N <= 26 ? 3 : N <= 44 ? 4 : 5;
  const cot = d.g.reduce((s, e) => s + (e[0] ? 1 : 0) + Math.ceil(e[2].length / T), 0);
  const thuong = W / (d.cot ?? [0, 46, 42, d.dy > 1735 ? 24 : 36][k]), pt = Math.min(clamp(thuong * 1.45, 3.1, 5.6), (W * 0.52) / cot), ct = Math.min(pt * 0.84, H / T / 6.4), xT = P.x0 + pt * cot;
  // phần văn: bia có nguyên văn thì thu cột cho vừa số chữ
  const ky = V.k ?? [], vai = ky.length || [d.so?.length, d.nx, d.vc, d.tr, d.kc].filter(Boolean).length, le = vai + (V.d ? 1 : 0) + 1;
  let p = thuong; const R = () => Math.floor(H / (p * 1.05)), C = () => Math.floor((P.x1 - xT) / p + 0.15);
  if (V.v) while ((C() - le - ky.filter((s) => s.length > R() - 3).length) * R() < [...V.v].length && p > 1) p *= 0.985;
  return { ...g, b, nd, P, T, pt, ct, xT, p, hang: R(), soCot: C(), ky, vai, V, N };
}

export const coVan = (d) => !!VAN[d.y]?.v; // khoa này có nguyên văn chữ Hán hay không

// chỗ của từng cột đề hạng và từng tên; `khung` là ô chữ nhật quanh tên, tính theo phần của mặt bia (0…1, gốc trên trái)
export function viTri(d, B = boCuc(d)) {
  const { P, w, h, T, pt, ct, k } = B, H = P.y1 - P.y0, ht = H / T, dau = [], ten = []; let x = B.xT - pt / 2;
  for (const [hang, n, ds] of d.g) {
    if (hang) { // lối viết đề hạng của từng thời
      const cd = d.l === 1 ? ['', '制科出身', d.y === 1577 ? '制科出身' : '同制科出身'][hang] : ['', '進士及第', '進士出身', '同進士出身'][hang], so = hang === 1 && d.dh?.length === 1 ? `第${{ T: '一', B: '二', H: '三' }[d.dh]}名` : `${SO(n)}名`, g = `第${HANG[hang - 1]}甲`;
      const L = [...(d.y === 1565 ? g + so : k === 1 ? `${g}${so}賜${cd}` : `賜${g}${cd}${so}`)]; dau.push({ x, L, z: Math.min(ct * 0.92, H / L.length / 1.12) }); x -= pt;
    }
    ds.forEach((ng, j) => {
      const L = [...ng[1]], z = L.length > 3 ? ct * 0.8 : ct, y = P.y0 + ht * (j % T) + ct * 0.15; ten.push({ x, y, z, L, khung: [(x - pt / 2) / w, (y - ct * 0.12) / h, (x + pt / 2) / w, (y + z * 1.06 * L.length + ct * 0.08) / h] });
      if (j % T === T - 1 && j < ds.length - 1) x -= pt;
    });
    x -= pt;
  }
  return { dau, ten };
}

// ---------------------------------------------------------------- nét chạm
let nhieu = null;
function tamNhieu() { // tấm nhiễu xám lặp được, dùng làm vân đá
  if (nhieu) return nhieu;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), R = rng(77), O = [4, 8, 16, 32, 64, 128].map((f) => ({ f, a: Float32Array.from({ length: f * f }, R) }));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = 0, s = 0; for (let o = 0; o < O.length; o++) { const { f, a } = O[o], k = [0.8, 1, 0.8, 0.6, 0.6, 0.7][o], X = (i / n) * f, Y = (j / n) * f, xi = X | 0, yi = Y | 0, u = X - xi, w = Y - yi, U = u * u * (3 - 2 * u), Q = w * w * (3 - 2 * w), q = (p, r) => a[(r % f) * f + (p % f)]; v += k * ((q(xi, yi) * (1 - U) + q(xi + 1, yi) * U) * (1 - Q) + (q(xi, yi + 1) * (1 - U) + q(xi + 1, yi + 1) * U) * Q); s += k; }
    const g = clamp(((v / s - 0.5) * 2.6 + 0.5) * 255, 0, 255), p = (j * n + i) * 4; im.data[p] = im.data[p + 1] = im.data[p + 2] = g; im.data[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return (nhieu = c);
}
const DUC = ['rgba(20,25,29,.5)', 'rgba(226,232,230,.42)', 'rgba(152,160,161,.9)']; // tối, sáng, thân nét nổi
// nét nổi: bóng đổ dưới phải, gờ sáng trên trái, rồi thân nét
function noi(c, net, dac, w, e, mau = DUC) {
  c.lineCap = c.lineJoin = 'round';
  [[e, e, w * 1.25], [-e * 0.75, -e * 0.75, w], [0, 0, w]].forEach(([x, y, l], i) => { c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = mau[i]; c.lineWidth = l; if (net) c.stroke(net); if (dac) c.fill(dac); c.restore(); });
}
// nét chìm: gờ sáng lệch dưới phải, lòng nét tối
function chim(c, net, w, e, a = 0.72) { c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.save(); c.translate(e, e); c.strokeStyle = 'rgba(235,240,236,.42)'; c.stroke(net); c.restore(); c.strokeStyle = `rgba(20,24,28,${a})`; c.stroke(net); }
function chu(c, s, x, y, co, e, a = 0.86) { c.fillStyle = 'rgba(238,242,238,.45)'; c.fillText(s, x + e, y + e); c.fillStyle = `rgba(14,17,20,${a})`; c.fillText(s, x, y); }

// nét tượng trưng cho chữ chưa có nguyên văn: vài nét rời theo bố cục trái–phải hoặc trên–dưới, cố ý không thành chữ
function netMo(p, x, y, u, R) {
  const G = (a, b, c, d) => { p.moveTo(x + a * u, y + b * u); p.lineTo(x + c * u, y + d * u); }, j = () => (R() - 0.5) * 0.22, t = R();
  if (t < 0.55) { // trái – phải
    const m = -0.2 + j(); G(-0.55 + j(), -0.95, -0.6 + j(), 0.9); if (R() < 0.7) G(-1, -0.4 + j(), m - 0.05, -0.5 + j()); if (R() < 0.7) G(-1, 0.35 + j(), m - 0.1, 0.15 + j());
    for (const b of [-0.75, -0.2, 0.35, 0.85]) if (R() < 0.62) G(m + 0.1 + abs(j()), b + j() * 0.5, 0.95 + j() * 0.6, b - 0.04 + j() * 0.5); G(0.35 + j(), -0.95 + abs(j()), 0.32 + j(), 0.2 + R() * 0.7); if (R() < 0.5) G(0.3, 0.2, 0.95, 0.9);
  } else { // trên – dưới
    G(-0.7 + j(), -0.75 + j() * 0.5, 0.75 + j(), -0.8 + j() * 0.5); if (R() < 0.7) G(-0.95 + j(), -0.2 + j() * 0.6, 0.95 + j(), -0.24 + j() * 0.6); G(j() * 1.6, -1, j() * 1.6, -0.15);
    if (R() < 0.5) { G(-0.55, 0.15, -0.6 + j(), 0.9); G(0.5, 0.15, 0.55 + j(), 0.9); G(-0.55, 0.5 + j(), 0.5, 0.48 + j()); } else { G(-0.1, 0.1, -0.85 + j(), 0.95); G(0.1, 0.1, 0.9 + j(), 0.92); }
  }
}
// chữ nổi của nhan đề
const NHAN = [[0.045, 'rgba(8,11,14,.82)'], [-0.03, 'rgba(14,18,22,.5)'], [-0.012, 'rgba(240,244,240,.7)'], [0, 'rgba(188,194,190,1)']]; // độ lệch, màu
// Mặt bia nhìn xa in chữ từ tấm mẫu, mỗi chữ chỉ vẽ phông một lần. Riêng tên người chỉ cỡ 8 điểm ảnh, không đọc được, nên dùng 32 mẫu nét: vẽ phông cho hơn 800 chữ khác nhau làm trang mở chậm thấy rõ.
const mauChu = new Map();
function taoMau() {
  const R = rng(41), dau = KHOA.map((d) => viTri(d).dau.map((t) => t.L.join('')).join('')).join('');
  for (const [ten, mau, dam, co, chu] of [['d', 'rgba(16,20,24,.6)', 800, 10, dau], ['t', 'rgba(12,16,20,.8)', 0, 10, '']]) {
    const C = [...new Set(chu)], n = C.length || 32, o = Math.round(co * 1.3), cot = 16, c = document.createElement('canvas'), x = c.getContext('2d'), tam = (i) => [((i % cot) + 0.5) * o, (((i / cot) | 0) + 0.5) * o]; c.width = cot * o; c.height = Math.ceil(n / cot) * o;
    if (dam) { x.font = `${dam} ${co}px ${CHU}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = mau; C.forEach((s, i) => x.fillText(s, ...tam(i))); }
    else { const p = new Path2D(); for (let i = 0; i < n; i++) netMo(p, ...tam(i), co * 0.42, R); x.strokeStyle = mau; x.lineWidth = co * 0.105; x.stroke(p); }
    mauChu.set(ten, { c, o, cot, co, o1: C.length ? new Map(C.map((s, i) => [s, i])) : { get: (s) => s.codePointAt(0) % n } });
  }
}
function inMau(c, ten, s, x, y, z) { const { c: m, o, cot, co, o1 } = mauChu.get(ten), i = o1.get(s), k = (z * o) / co; c.drawImage(m, (i % cot) * o, ((i / cot) | 0) * o, o, o, x - k / 2, y - k / 2, k, k); }
const noiDiem = (c, P, dong) => { P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (dong) c.closePath(); };
function duong(P) { // tham số hoá đường gấp khúc theo chiều dài
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { L: S.at(-1), at(s) { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const l = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / l, [a, b] = [P[i - 1], P[i]], tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, ty]; } };
}
function xoay(p, x, y, r, a0, vong, chieu, n = 16) { for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + chieu * vong * 2 * PI * t, q = r * (1 - 0.84 * t); const X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; i ? p.lineTo(X, Y) : p.moveTo(X, Y); } }
function la(p, x, y, a, l, b = 0.32) { const c = Math.cos(a), s = Math.sin(a), X = x + c * l, Y = y + s * l; p.moveTo(x, y); p.quadraticCurveTo(x + c * l * 0.45 - s * l * b, y + s * l * 0.45 + c * l * b, X, Y); p.quadraticCurveTo(x + c * l * 0.45 + s * l * b, y + s * l * 0.45 - c * l * b, x, y); }
function lua(p, x, y, a, l, b, f) { const c = Math.cos(a), s = Math.sin(a), q = l * 0.5 * f, X = x + c * l - s * q, Y = y + s * l + c * q; p.moveTo(x + s * b, y - c * b); p.quadraticCurveTo(x + c * l * 0.6 + s * b * 0.9, y + s * l * 0.6 - c * b * 0.9, X, Y); p.quadraticCurveTo(x + c * l * 0.35 - s * (b + q * 0.5), y + s * l * 0.35 + c * (b + q * 0.5), x - s * b, y + c * b); p.closePath(); }
function tron(p, x, y, r) { p.moveTo(x + r, y); p.arc(x, y, r, 0, 2 * PI); }
function bong(p, x, y, r, n, a = 0) { for (let i = 0; i < n; i++) { const t = a + (i / n) * 2 * PI; p.moveTo(x, y); p.ellipse(x + Math.cos(t) * r * 0.6, y + Math.sin(t) * r * 0.6, r * 0.44, r * 0.3, t, 0, 2 * PI); } }
function chimDau(p, x, y, s, f) { // chim: mình, cánh, đuôi, đầu
  p.moveTo(x + s, y); p.ellipse(x, y, s, s * 0.46, f * 0.25, 0, 2 * PI); tron(p, x + f * s * 0.95, y - s * 0.5, s * 0.34); la(p, x + f * s * 1.2, y - s * 0.52, f > 0 ? 0.15 : PI - 0.15, s * 0.5, 0.2);
  la(p, x - f * s * 0.7, y + s * 0.05, f > 0 ? PI - 0.35 : 0.35, s * 1.5, 0.2); la(p, x - f * s * 0.7, y + s * 0.1, f > 0 ? PI + 0.05 : -0.05, s * 1.35, 0.18); la(p, x + f * s * 0.1, y - s * 0.2, f > 0 ? -PI * 0.68 : -PI * 0.32, s * 1.15, 0.34);
}
// dây leo uốn sóng quanh một đường tâm, mỗi nhịp một cuộn lá, xen hoa hoặc chim
function dayLeo(D, { nhip, bien, r, hoa = 3, canh = 6, vat = 0, may = 0, R, min = 1 }) {
  const net = new Path2D(), dac = new Path2D(), n = Math.max(2, Math.round(D.L / nhip)), b = D.L / n, m = min ? 8 : 4;
  for (let i = 0; i <= n * m; i++) { const s = (i / m) * b, [x, y, tx, ty] = D.at(s), o = Math.sin((s / b) * PI) * bien; i ? net.lineTo(x - ty * o, y + tx * o) : net.moveTo(x - ty * o, y + tx * o); }
  for (let i = 0; i < n; i++) {
    const [x, y, tx, ty] = D.at((i + 0.5) * b), f = i % 2 ? -1 : 1, o = -f * bien * 0.5, X = x - ty * o, Y = y + tx * o, a = Math.atan2(ty, tx);
    if (vat && i % 7 === 3) { chimDau(dac, X, Y, r * 0.95, tx * f > 0 || (abs(tx) < 0.3 && f > 0) ? 1 : -1); continue; }
    if (hoa && i % hoa === 1) { bong(dac, X, Y, r * 1.05, canh, i); tron(dac, X, Y, r * 0.3); }
    else xoay(net, X, Y, r, a + PI * 0.5 * f, may ? 1.5 : 1.15, f, min ? 14 : 7);
    if (!min) continue;
    if (!may) for (const q of [-0.85, -0.28, 0.28, 0.85]) la(dac, X - ty * -f * r * 0.85, Y + tx * -f * r * 0.85, a - f * (PI / 2) + q, r * (0.85 + 0.3 * R()), 0.34);
    for (const q of [-0.42, 0, 0.42]) la(dac, x - ty * f * bien * 1.02, y + tx * f * bien * 1.02, a + f * (PI / 2) + q * 2, r * (may ? 0.75 : 0.95), 0.34); // chùm lá phía ngoài bụng sóng
    const [u, z, gx, gy] = D.at(i * b); for (const g of [-1, 1]) la(dac, u, z, Math.atan2(gy, gx) + g * 1.25, r * 1.15, 0.26);
  }
  return [net, dac];
}
const mayCuon = (p, x, y, s, f, n = 14) => { xoay(p, x, y, s, f > 0 ? PI : 0, 1.35, f, n); xoay(p, x + f * s * 1.25, y + s * 0.35, s * 0.7, f > 0 ? PI : 0, 1.2, f, n); xoay(p, x - f * s * 1.05, y + s * 0.5, s * 0.55, f > 0 ? 0 : PI, 1.1, -f, n); p.moveTo(x - f * s * 1.6, y + s); p.quadraticCurveTo(x, y + s * 1.5, x + f * s * 1.6, y + s * 1.05); p.quadraticCurveTo(x + f * s * 2.6, y + s * 0.6, x + f * s * 3.4, y + s * 1.2); };

// rồng chầu: thân uốn từ đầu (gần mặt trời) ra đuôi (góc vòm); tran(x) là mép trên của trán bia
function rong(x0, x1, day, tran, s, laHoa) {
  const net = new Path2D(), dac = new Path2D(), vay = new Path2D(), f = Math.sign(x1 - x0), n = 30, T = [], D = [];
  const tim = (t) => { const x = x0 + (x1 - x0) * t, cao = Math.max(2, day - tran(x)), y = day - cao * 0.5 + Math.sin(t * 2 * PI * 1.45 + 0.6) * cao * 0.23; return [x, y]; };
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = tim(t), [a, b] = tim(Math.max(0, t - 0.02)), [c, d] = tim(Math.min(1, t + 0.02)), l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l, ny = (c - a) / l, w = s * (0.62 + 0.5 * Math.sin(Math.min(1, t * 2.6) * PI * 0.5)) * (1 - t * 0.86);
    T.push([x + nx * w * 0.5, y + ny * w * 0.5]); D.push([x - nx * w * 0.5, y - ny * w * 0.5]);
    if (i && i < n - 2) { vay.moveTo(x + nx * w * 0.42, y + ny * w * 0.42); vay.quadraticCurveTo(x + f * w * 0.3, y, x - nx * w * 0.42, y - ny * w * 0.42); const up = ny < 0 ? 1 : -1; la(dac, x + nx * w * 0.42 * up, y + ny * w * 0.42 * up, Math.atan2(ny * up, nx * up) + f * 0.5, s * (0.75 - t * 0.4), laHoa ? 0.42 : 0.22); }
  }
  noiDiem(dac, [...T, ...D.reverse()], true);
  const [hx, hy] = tim(0), q = s * 0.82; // đầu: hàm há về phía mặt trời, sừng và bờm hất ra sau
  dac.moveTo(hx + q, hy); dac.ellipse(hx, hy - q * 0.1, q, q * 0.72, 0, 0, 2 * PI); la(dac, hx - f * q * 0.4, hy - q * 0.32, f > 0 ? PI + 0.18 : -0.18, q * 1.7, 0.3); la(dac, hx - f * q * 0.4, hy + q * 0.35, f > 0 ? PI - 0.32 : 0.32, q * 1.25, 0.24);
  for (const [a, l] of [[-0.75, 2.2], [-0.42, 2.5]]) { net.moveTo(hx + f * q * 0.2, hy - q * 0.5); net.quadraticCurveTo(hx + f * q * l * 0.5, hy - q * (1.5 + a), hx + f * q * l, hy + a * q * 1.6); }
  for (const a of [0.1, 0.5, 0.9]) la(dac, hx + f * q * 0.5, hy + q * (a - 0.2), f > 0 ? a : PI - a, q * 1.5, 0.18);
  for (const t of [0.26, 0.62]) { const [x, y] = tim(t), z = s * (1.5 - t); net.moveTo(x, y); net.lineTo(x - f * z * 0.5, y + z * 0.8); net.lineTo(x - f * z * 1.1, y + z * 0.7); for (const a of [-0.5, 0, 0.5]) { net.moveTo(x - f * z * 1.05, y + z * 0.7); net.lineTo(x - f * z * (1.55 - abs(a) * 0.2), y + z * (0.7 + a)); } }
  return [net, dac, vay];
}
function lan(x, y, s, f) { // kỳ lân (bia 1580)
  const net = new Path2D(), dac = new Path2D();
  dac.ellipse(x, y, s * 1.5, s * 0.7, 0, 0, 2 * PI); tron(dac, x - f * s * 1.75, y - s * 0.75, s * 0.62); la(dac, x - f * s * 1.6, y - s * 1.1, f > 0 ? -PI * 0.42 : -PI * 0.58, s * 1.3, 0.14); la(dac, x + f * s * 1.35, y - s * 0.2, f > 0 ? -0.9 : PI + 0.9, s * 1.8, 0.3);
  for (const u of [-1.05, -0.55, 0.6, 1.1]) { net.moveTo(x + u * s, y + s * 0.4); net.lineTo(x + u * s - f * s * 0.18, y + s * 1.35); net.lineTo(x + u * s - f * s * 0.5, y + s * 1.4); }
  for (let i = 0; i < 4; i++) la(dac, x - f * s * (1.35 - i * 0.1), y - s * (0.95 - i * 0.28), f > 0 ? 0.1 + i * 0.3 : PI - 0.1 - i * 0.3, s * 0.9, 0.24);
  return [net, dac];
}

// ---------------------------------------------------------------- vẽ trọn một mặt bia
// c đã được đặt tỉ lệ sao cho 1 đơn vị = 1 cm. gan = true: đủ chữ và hoa văn; false: bản rút gọn cho tấm nhìn xa.
// Là hàm sinh để chia việc ra nhiều khung hình.
export function* veMat(c, d, gan = true) {
  const B = boCuc(d), { w, h, k, b, nd, P } = B, R = rng(d.y * 13 + 5), v = VAN[d.y] ?? {}, X = (P) => P.map(([x, y]) => [x + w / 2, h - y]);
  const D = (lui, n) => { const p = new Path2D(); noiDiem(p, X(vien(B, lui, n)), true); return p; };
  // nền đá xám xanh
  const sac = [[147, 155, 158], [148, 154, 151], [153, 157, 157], [145, 152, 157]][(R() * 4) | 0].map((q) => q + (R() - 0.5) * 3.5);
  c.fillStyle = `rgb(${sac})`; c.fillRect(0, 0, w, h);
  if (!d.tron) yield* cham(); // d.tron: chỉ lấy nền đá trơn cho lưng và cạnh bia
  phuVan(); if (d.tron) return; if (gan) yield;
  yield* khacChu();

  function* cham() {
  // trán bia và diềm: nền lõm tối hơn, hoa văn nổi
  const sau = [0, 0.08, 0.2, 0.22][k], trong = X(vien(B, b)), tran = (x) => { const u = clamp(abs(x - w / 2) / (w / 2 - b), 0, 1); return b + B.vom * ((w / 2 - b) / (w / 2)) * (1 - vom(B, u)); };
  const day = nd.y0 - 0.8, vung = new Path2D(); noiDiem(vung, [[b, day], ...trong.slice(1, -1).filter(([, y]) => y < day), [w - b, day]], true);
  c.fillStyle = `rgba(22,28,34,${sau})`; const vanh = new Path2D(); noiDiem(vanh, X(vien(B, k === 1 ? 1.8 : 1.1)), true); noiDiem(vanh, trong, true); if (d.tt !== '') c.fill(vanh, 'evenodd'); if (k > 1) c.fill(vung);
  const tam = X(vien(B, b * (k === 1 ? 0.66 : 0.55), gan ? 40 : 16)), diem = duong(tam), chan = duong([[b * 1.3, h - b * 0.5], [w - b * 1.3, h - b * 0.5]]);
  const o = { 1: { nhip: 7.5, bien: b * 0.17, r: b * 0.21, hoa: 4, canh: 5 }, 2: { nhip: 8.6, bien: b * 0.2, r: b * 0.27, hoa: 3, canh: 7 }, 3: { nhip: d.dy > 1735 ? 8 : 9, bien: b * 0.19, r: b * 0.26, hoa: d.dy > 1735 ? 0 : 4, canh: 6, may: d.dy > 1735 ? 1 : 0 } }[k];
  const mauNoi = k === 1 ? ['rgba(18,22,26,.4)', 'rgba(232,237,233,.34)', 'rgba(142,149,149,.75)'] : DUC;
  for (const L of [diem, chan]) { const [net, dac] = dayLeo(L, { ...o, vat: d.c, R, min: gan ? 1 : 0 }); noi(c, net, dac, [0, 0.42, 0.95, 0.85][k], [0, 0.16, 0.34, 0.32][k], mauNoi); if (gan) yield; }
  // các đường gờ của khung
  const go = (p, l) => { chim(c, p, l, l * 0.7, k === 1 ? 0.5 : 0.6); }; go(D(k === 1 ? 1.8 : 1.1), 0.3); if (k === 1) go(D(2.6), 0.18); go(D(b), k === 1 ? 0.28 : 0.42); if (k > 1) go(D(b + 0.9), 0.22);

  // trán: mặt trời, mây, rồng… tuỳ từng bia
  const tt = d.tt ?? 'msr', cx = w / 2, hT = day - b, rM = Math.min(hT * (k === 1 ? 0.24 : 0.23), w * 0.062), yM = b + hT * (k === 1 ? 0.52 : 0.5), lw = [0, 0.4, 0.7, 0.66][k], e = [0, 0.16, 0.3, 0.3][k];
  if (/[mlrRk]/.test(tt)) {
    const net = new Path2D(), dac = new Path2D(), W = w / 2 - b, day2 = day - 1;
    const cho = /[rRlk]/.test(tt) ? [[0.2, 0.86], [0.31, 0.1], [0.46, 0.2], [0.5, 0.86], [0.62, 0.14], [0.72, 0.84], [0.8, 0.3], [0.1, 0.92], [0.92, 0.6]] : [[0.27, 0.34], [0.36, 0.8], [0.47, 0.5], [0.57, 0.14], [0.6, 0.86], [0.7, 0.46], [0.84, 0.66], [0.4, 0.1], [0.1, 0.9], [0.22, 0.02]];
    for (const f of [-1, 1]) for (const [u, t] of cho) { const x = cx + f * u * W, y0 = tran(x) + 1.2, y = y0 + (day2 - y0) * t; if (day2 - y0 > 3) mayCuon(net, x, y, (k === 1 ? 1.25 : 1.5) * (1 - u * 0.25), f, gan ? 14 : 6); }
    noi(c, net, dac, lw * 0.75, e * 0.8, mauNoi);
    if (/[rRl]/.test(tt)) for (const f of [-1, 1]) for (const [a, z, dy] of tt.includes('R') ? [[0.2, 0.62, 0], [0.62, 0.95, 0]] : [[0.24, 0.93, 0]]) {
      const [n2, d2, vay] = rong(cx + f * a * W, cx + f * z * W, day2 - dy, (x) => tran(x) + 1, k === 1 ? 2.2 : 3.7, tt.includes('l')); noi(c, n2, d2, lw * 0.9, e, DUC); if (gan) { c.strokeStyle = 'rgba(24,30,34,.4)'; c.lineWidth = 0.18; c.stroke(vay); yield; }
    }
    if (tt.includes('k')) for (const f of [-1, 1]) { const [n2, d2] = lan(cx + f * W * 0.46, day2 - 5.4, 3, f); noi(c, n2, d2, lw, e, DUC); }
  }
  if (/[sn]/.test(tt)) {
    const net = new Path2D(), dac = new Path2D(), n = 22, cuc = tt.includes('C'), ngoc = tt.includes('n'), r = ngoc ? rM * 0.62 : rM;
    c.fillStyle = 'rgba(22,28,34,.22)'; c.beginPath(); c.arc(cx, yM, r * 1.25, 0, 2 * PI); c.fill();
    if (cuc) bong(dac, cx, yM, r * 1.75, 16); else for (let i = 0; i < n; i++) { const a = -PI / 2 + ((i + 0.5) / n - 0.5) * PI * 1.9, f = Math.cos(a) > 0 ? -1 : 1, l = r * (i % 2 ? 0.95 : 0.6) * (1 + 0.5 * abs(Math.cos(a))) * (ngoc ? 1.6 : 1); lua(dac, cx + Math.cos(a) * r * 1.14, yM + Math.sin(a) * r * 1.14, a, l, r * 0.13, f); }
    tron(net, cx, yM, r); tron(net, cx, yM, r * 0.72); noi(c, net, dac, lw, e, DUC); const loi = new Path2D(); tron(loi, cx, yM, r * 0.62); noi(c, null, loi, 0, e * 0.8, ['rgba(18,22,26,.5)', 'rgba(232,237,233,.6)', 'rgba(158,164,161,1)']);
    if (tt.includes('S')) { const s = new Path2D(); for (let i = -3; i <= 3; i++) la(s, cx + i * r * 0.5, yM + r * 1.9, -PI / 2 + i * 0.22, r * 0.95, 0.4); noi(c, null, s, 0, e, DUC); }
    if (tt.includes('o')) { const s = new Path2D(), m = new Path2D(); for (const f of [-1, 1]) { let L = null; for (let i = 0; i < 6; i++) { const a = -1.15 + i * 0.44, x = cx + f * (r * 1.95 + Math.cos(a) * r * 0.75), y = yM + Math.sin(a) * r * 1.5; tron(s, x, y, 0.5); if (L) { m.moveTo(...L); m.lineTo(x, y); } L = [x, y]; } } noi(c, m, s, 0.18, 0.18, DUC); }
  }
  if (gan) yield;

  // nhan đề: băng ngang, đọc từ phải sang trái, chữ nổi trên nền lõm
  const T = [...d.h], x0 = b + 1.4, x1 = w - b - 1.4, bc = (x1 - x0) / T.length, co = Math.min(nd.cao * 0.8, bc * 0.96);
  c.fillStyle = `rgba(16,21,26,${k === 1 ? 0.2 : 0.24})`; c.fillRect(x0 - 0.8, nd.y0, x1 - x0 + 1.6, nd.cao); { const p = new Path2D(); p.rect(x0 - 0.8, nd.y0, x1 - x0 + 1.6, nd.cao); go(p, 0.26); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); let tx = 1, ty = 1;
  if (gan) c.font = `900 ${co}px ${CHU}`; else { const m = c.getTransform(); tx = m.a; ty = m.d; c.setTransform(1, 0, 0, 1, m.e, m.f); c.font = `900 ${Math.round(co * tx)}px ${CHU}`; } // nhìn xa: cỡ chữ tròn điểm ảnh để các bia dùng chung nét đã vẽ
  T.forEach((s, i) => { const x = x1 - bc * (i + 0.5), y = nd.y0 + nd.cao * 0.53; for (const [l, m] of NHAN) { c.fillStyle = m; c.fillText(s, (x + l * co) * tx, (y + l * co) * ty); } }); c.restore();

  // lòng bia: bia muộn khoét khung sâu, bia cuối thế kỷ 18 khuyết góc
  if (k === 3) {
    const m = d.dy > 1735 ? 1.5 : 0.8, [a, z, s, t] = [P.x0 - 1.2, P.x1 + 1.2, P.y0 - 1.1, P.y1 + 1], canh = (p, mau) => { c.fillStyle = mau; c.beginPath(); noiDiem(c, p, true); c.fill(); };
    canh([[a, s], [z, s], [z - m, s + m], [a + m, s + m]], 'rgba(14,18,22,.62)'); canh([[a, s], [a + m, s + m], [a + m, t - m], [a, t]], 'rgba(14,18,22,.44)'); canh([[a, t], [a + m, t - m], [z - m, t - m], [z, t]], 'rgba(236,240,236,.42)'); canh([[z, s], [z, t], [z - m, t - m], [z - m, s + m]], 'rgba(236,240,236,.24)');
    if (d.dy > 1765) for (const [gx, gy, ax, ay] of [[a, s, 1, 1], [z, s, -1, 1], [a, t, 1, -1], [z, t, -1, -1]]) { c.fillStyle = `rgb(${sac})`; c.fillRect(Math.min(gx, gx + ax * 4), Math.min(gy, gy + ay * 4), 4, 4); const p = new Path2D(); p.moveTo(gx + ax * 4, gy); p.lineTo(gx + ax * 4, gy + ay * 4); p.lineTo(gx, gy + ay * 4); go(p, 0.4); }
  } else { const p = new Path2D(); p.rect(P.x0 - 0.7, P.y0 - 0.7, P.x1 - P.x0 + 1.4, P.y1 - P.y0 + 1.4); go(p, 0.26); }
  yield;

  }

  function phuVan() {
  // phủ vân đá lên cả hoa văn: loang nhẹ, hạt mịn, mảng mòn ngả vàng ở giữa, vệt nước chảy, bẩn đọng ở mép
  const van = c.createPattern(tamNhieu(), 'repeat');
  for (const [cm, a, op] of gan ? [[170, 0.36, 'soft-light'], [61, 0.24, 'soft-light'], [19, 0.13, 'soft-light'], [4.3, 0.1, 'overlay']] : [[130, 0.34, 'soft-light'], [34, 0.3, 'soft-light']]) { const u = cm / 256; c.save(); c.globalAlpha = a; c.globalCompositeOperation = op; c.scale(u, u); c.translate(-R() * 256, -R() * 256); c.fillStyle = van; c.fillRect(0, 0, w / u + 512, h / u + 512); c.restore(); }
  let q = c.createRadialGradient(w * (0.4 + R() * 0.3), h * (0.5 + R() * 0.2), 5, w * 0.5, h * 0.58, h * 0.42); q.addColorStop(0, `rgba(206,190,164,${0.1 + R() * 0.14})`); q.addColorStop(1, 'rgba(206,190,164,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h);
  for (const [a, z, m] of [[0, h * 0.26, 0.14], [h, h * 0.84, 0.24], [0, h * 0.05, 0.12]]) { q = c.createLinearGradient(0, a, 0, z); q.addColorStop(0, `rgba(34,40,46,${m})`); q.addColorStop(1, 'rgba(34,40,46,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }
  if (gan) for (const [mau, n] of [['rgba(24,30,34,.3)', 420], ['rgba(238,241,236,.26)', 260]]) { // lỗ rỗ, vết sứt rải ngẫu nhiên, không lặp
    const p = new Path2D(); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = 0.05 + R() ** 4 * 0.42; p.moveTo(x + r, y); p.ellipse(x, y, r, r * (0.5 + R() * 0.5), R() * PI, 0, 2 * PI); } c.fillStyle = mau; c.fill(p);
  }
  for (let i = 0; i < 16; i++) { const x = R() * w, l = 1 + R() * 5, y = R() * h * 0.4, t = R() < 0.6 ? '30,36,40' : '226,229,224'; q = c.createLinearGradient(0, y, 0, y + h * 0.7); q.addColorStop(0, `rgba(${t},0)`); q.addColorStop(0.2, `rgba(${t},${0.04 + R() * 0.07})`); q.addColorStop(1, `rgba(${t},0)`); c.fillStyle = q; c.fillRect(x, y, l, h * 0.7); }
  }

  function* khacChu() {

  // văn ký: cột đứng từ phải sang trái. Bia có nguyên văn thì khắc đúng chữ, bia khác chỉ vạch nét tượng trưng
  const p = B.p, cv = p * 0.86, dc = p * 1.05, nS = [], cot = (i) => P.x1 - p * (i + 0.5), yc = (j) => P.y0 + dc * (j + 0.55);
  const daiCot = []; // cột nét tượng trưng: [cột, hàng đầu, hàng cuối]
  let i = 1, dem = 0;
  if (gan) {
    c.font = `600 ${cv}px ${CHU}`; [...d.h].slice(0, B.hang).forEach((s, j) => chu(c, s, cot(0), yc(j), cv, 0.09));
    if (v.v) for (const s of v.v) { chu(c, s, cot(i), yc(dem), cv, 0.08, 0.8); if (++dem >= B.hang) { dem = 0; i++; if (i % 4 === 0) yield; } }
    if (dem) i++;
    for (const s of B.ky) { const L = [...s], z = Math.max(0, Math.min(3, B.hang - L.length)); L.forEach((e, j) => { const q = Math.floor(j / (B.hang - z)); chu(c, e, cot(i + q), yc(z + j - q * (B.hang - z)), cv, 0.08, 0.8); }); i += Math.ceil(L.length / (B.hang - z)); }
  }
  const cuoi = B.soCot - (v.d ? 1 : 0), an = v.v && gan ? 0 : cuoi - (v.v && gan ? 0 : B.vai);
  if (!(v.v && gan)) { const n0 = v.v ? Infinity : (d.chu ?? 1e4) - B.N * 9; let n = 0; for (let j = gan ? 1 : 0; j < an; j++) { const a = R() < 0.18 ? 1 : 0, z = R() < 0.16 ? Math.floor(B.hang * (0.35 + R() * 0.55)) : B.hang; if (n < n0 || j < an * 0.75) daiCot.push([j, a, z]); n += z - a; } for (let j = Math.max(1, an); j < cuoi; j++) daiCot.push([j, Math.floor(B.hang * 0.12), Math.floor(B.hang * (0.5 + R() * 0.4))]); }
  if (gan) {
    const s = new Path2D(), u = cv * 0.38;
    for (const [j, a, z] of daiCot) for (let r = a; r < z; r++) netMo(s, cot(j) + (R() - 0.5) * u * 0.15, yc(r), u, R);
    chim(c, s, cv * 0.062, cv * 0.045, 0.58); yield;
    if (v.d) { c.font = `600 ${cv}px ${CHU}`; const L = [...v.d], z = Math.max(0, Math.min(4, B.hang - L.length)); L.forEach((s, j) => chu(c, s, cot(v.v ? Math.min(i, B.soCot - 1) : cuoi), yc(z + j), cv, 0.09)); }
  } else { // nhìn xa: mỗi cột là một vạch đứt
    c.lineCap = 'butt'; const vach = Array.from({ length: 14 }, (_, i) => dc * (i & 1 ? 0.2 + R() * 0.24 : 0.5 + R() * 0.4)); c.setLineDash(vach); for (const [j, a, z] of daiCot) for (const [o, l] of [[-0.2, 0.3], [0.2, 0.34]]) { c.strokeStyle = `rgba(24,29,34,${0.2 + R() * 0.2})`; c.lineWidth = cv * l; c.lineDashOffset = R() * 40; c.beginPath(); c.moveTo(cot(j) + o * cv, yc(a) - cv * 0.4); c.lineTo(cot(j) + o * cv, yc(z)); c.stroke(); } c.setLineDash([]);
  }

  // danh sách người đỗ
  const { dau, ten } = viTri(d, B), zq = B.ct * 0.44;
  for (const { x, z, L } of dau) {
    if (gan) { c.font = `800 ${z}px ${CHU}`; L.forEach((s, j) => chu(c, s, x, P.y0 + z * 1.12 * (j + 0.6), z, 0.1, 0.95)); }
    else L.forEach((s, j) => inMau(c, 'd', s, x, P.y0 + z * 1.12 * (j + 0.6), z));
  }
  for (let i = 0; i < ten.length; i++) {
    const { x, y, z, L } = ten[i];
    if (gan) {
      c.font = `800 ${z}px ${CHU}`; L.forEach((s, m) => chu(c, s, x, y + z * 1.06 * (m + 0.5), z, 0.12, 1));
      const que = [...(v.q?.[i] ?? '')], y2 = y + z * 1.06 * L.length + B.ct * 0.3; // quê viết chữ nhỏ thành hai hàng
      if (que.length) { c.font = `600 ${zq}px ${CHU}`; const m = Math.ceil(que.length / 2); que.forEach((s, r) => chu(c, s, x + (r < m ? 1 : -1) * zq * 0.54, y2 + zq * 1.04 * ((r % m) + 0.5), zq, 0.06, 0.82)); }
      else { const s = new Path2D(); for (const f of [1, -1]) for (let r = 0; r < 3; r++) netMo(s, x + f * zq * 0.54, y2 + zq * 1.04 * (r + 0.5), zq * 0.4, R); chim(c, s, zq * 0.07, zq * 0.05, 0.6); }
      if (i % 8 === 7) yield;
    } else L.forEach((s, m) => inMau(c, 't', s, x, y + z * 1.06 * (m + 0.5), z));
  }
  }
}
// vẽ hết một lượt
export function veHet(c, d, gan) { for (const _ of veMat(c, d, gan)); }

// ---------------------------------------------------------------- tấm chữ nhìn xa: 82 mặt bia và 4 mảng đá trơn trên một canvas
const COT = 16, DONG = 6;
export function tamXa(nho = false) {
  const c = document.createElement('canvas'), W = (c.width = nho ? 2048 : 4096), H = (c.height = W / 2), cw = W / COT, ch = H / DONG, x = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); x.fillStyle = '#939a9c'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; if (!mauChu.size) taoMau();
  for (let n = 0; n < 86; n++) { const d = n < 82 ? KHOA[n] : { ...KHOA[n - 60], tron: true }, g = dang(d); x.save(); x.beginPath(); x.rect((n % COT) * cw, ((n / COT) | 0) * ch, cw, ch); x.clip(); x.translate((n % COT) * cw, ((n / COT) | 0) * ch); x.scale(cw / g.w, ch / g.h); veHet(x, d, false); x.restore(); }
  return t;
}
export const oUV = (n, u, v) => [((n % COT) + 0.015 + u * 0.97) / COT, 1 - (((n / COT) | 0) + 0.015 + (1 - v) * 0.97) / DONG];
