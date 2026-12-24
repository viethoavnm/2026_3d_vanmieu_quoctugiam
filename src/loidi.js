// Mạng lối đi bộ và tuyến xe, vạch theo mặt bằng (u: Đông, v: Bắc). Mỗi nút: [u, v, bề rộng cho phép lệch sang mỗi bên].
import { PHO } from './layout.js';

export const NUT = {
  // vỉa hè bờ hồ, vạch sang đường, sân trước cổng
  h0: [-78, -48.4, 0.8], h1: [-0.4, -48.2, 0.8], h2: [79, -52.5, 0.8], z0: [-0.4, -46.9, 1.6], z1: [-0.2, -31.6, 0.12], s0: [-0.4, -30, 0.7],
  p0: [-0.7, -26.5, 1.1], p1: [-0.6, -24.6, 0.9], p2: [-0.3, -14, 2.4], p3: [-0.2, -6, 0.6], fT1: [-30, -24.6, 0.8], fT2: [-30, -5.4, 0.7], fD1: [29.4, -25, 0.7], fD2: [29.4, -6, 0.6],
  m0: [0, -4.2, 0.4], m1: [0, 4.2, 0.4], a0: [0.2, 6.1, 0.4], aT: [-14.3, 5.3, 0.3], aD: [17.3, 5.3, 0.3], aD1: [17.3, 16.6, 0.12], aD2: [17.3, 41.6, 0.12],
  // khu Nhập Đạo, Đại Trung Môn
  b0: [0.9, 9, 1.1], b1: [0.9, 30, 1.2], b2: [0.9, 51.3, 0.9], cT: [-10.4, 51.3, 1.6], cD: [13.8, 51.3, 1.6], bD: [17.6, 51.3, 0.4], bT: [-14.3, 51.3, 0.3], d0: [1.45, 58, 0.7], d1: [1.45, 68.3, 0.7],
  gT0: [-14.4, 61.8, 0.3], gT1: [-14.4, 65, 0.3], gD0: [18.15, 61, 0.3], gD1: [18.15, 64.4, 0.3], eT: [-14.3, 69.5, 0.4], e0: [0.9, 69.5, 0.8], eD: [18, 69.5, 0.5],
  // sang Khuê Văn Các
  f0: [0.9, 74, 1.1], f1: [2, 98.4, 0.2], f2: [3.6, 102.3, 0.3], f1b: [2.3, 100.9, 0.15], f3: [-4.2, 103.6, 0.25], e1: [-14.2, 74.6, 0.22], e2: [-14.2, 100, 0.22], xT: [-14.6, 102, 0.5], xD: [17.9, 102, 0.5], k0: [0.5, 104.8, 0.4], k3: [0.2, 117.5, 0.3],
  gB0: [17.5, 111, 0.3], gB1: [17.8, 115, 0.3], gS0: [-15.7, 111, 0.3], gS1: [-15.7, 115, 0.4],
  // quanh giếng Thiên Quang
  rT1: [-16.4, 117.6, 0.6], rT2: [-16.8, 132, 2], rT3: [-16.4, 146.9, 0.4], rD1: [17.9, 118, 0.4], rD2: [17.3, 134, 0.8], rD3: [18.1, 146.9, 0.3], n0: [-0.9, 147, 0.5], n1: [-0.95, 153.6, 1], n4: [-0.95, 163.8, 1],
  yD1: [18.7, 155.8, 0.5], yD2: [25, 156, 0.3], yD3: [25.1, 160.4, 0.4], yD4: [25.7, 176, 1], yD5: [25.7, 205, 1], yD6: [25.6, 219.6, 0.6], yD7: [25.6, 224.6, 0.3], yD8: [23.6, 227.6, 0.5],
  yT0: [-20.2, 150.4, 0.5], yT1: [-20.9, 155.9, 0.4], yT2: [-26.4, 156.2, 0.3], yT3: [-26.6, 161, 0.4], yT4: [-26.8, 176, 1], yT5: [-26.6, 205, 0.9], yT6: [-28, 219.8, 0.4], yT7: [-28.2, 224.6, 0.3], yT8: [-24, 227.2, 0.5],
  // sân Đại Bái
  q0: [-0.9, 167, 1.6], qT1: [-9, 167.4, 1.4], qT2: [-9, 181.9, 1.2], qT3: [-9.4, 186, 0.8], qD1: [9, 167.4, 1.4], qD2: [9, 181.9, 1.2], qD3: [9.4, 186, 0.8],
  // sân Thái Học
  sD1: [22.6, 220.6, 0.4], sD2: [14.8, 218.4, 0.6], sT1: [-22.6, 220.6, 0.4], sT2: [-14.8, 218.4, 0.6], t0: [0, 217, 0.4], t3: [0, 226.6, 1.2],
  wT: [-9.6, 229, 1], wD: [8.2, 229.2, 1], wG: [-4.4, 240, 2.4], wT2: [-9.8, 253.6, 1.2], wD2: [8.4, 253.6, 1],
  // vỉa hè phố Văn Miếu và mặt Bắc
  v0: [5.2, -30.9, 0.2], v1: [7.6, -31.86, 0.06], v2: [33.4, -31.9, 0.06], v3: [37, -29.6, 0.7], v4: [38.1, -14, 0.6], v5: [38.2, 60, 0.6], v6: [37.1, 70, 0.5], v7: [37.1, 82, 0.5], v8: [38.6, 112, 0.5], v9: [39.05, 158, 0.25], v10: [39.5, 222, 0.1], v11: [39.6, 299, 0.1], v12: [38.6, 305.4, 0.8], v13: [0, 305.6, 1.2], v14: [-51, 305.8, 1],
};
export const NOI = `h0 h1 h2|h1 z0|z1 s0 p0 p1 p2 p3 m0 m1 a0 b0 b1 b2 d0 d1 e0 f0 f1 f1b f2 k0 k3|p1 fT1 fT2 p3|p1 fD1 fD2 p3|a0 aT bT gT0 gT1 eT e1 e2 xT gS0 gS1 rT1|a0 aD aD1 aD2 bD gD0 gD1 eD xD gB0 gB1 rD1|cT b2 cD bD|eT e0 eD|xT f3 k0|f2 xD
  k3 rT1 rT2 rT3 n0 rD3 rD2 rD1 k3|n0 n1 n4 q0|q0 qT1 qT2 qT3|q0 qD1 qD2 qD3|qT2 qD2|rD3 yD1 yD2 yD3 yD4 yD5 yD6 yD7 yD8 wD|rT3 yT0 yT1 yT2 yT3 yT4 yT5 yT6 yT7 yT8 wT|yD6 sD1 sD2 t0 sT2 sT1 yT6|t0 t3 wT wT2 wD2 wD t3|t3 wG wT2|wG wD2
  s0 v0 v1 v2 v3 v4 v5 v6 v7 v8 v9 v10 v11 v12 v13 v14`.split(/[|\n]/).flatMap((d) => { const a = d.trim().split(/\s+/); return a.slice(1).map((b, i) => [a[i], b]); });
export const VACH = ['z0', 'z1']; // đoạn sang đường: chờ xe dừng mới qua
export const RA = ['h0', 'h2', 'v14']; // đầu mút ngoài phố: tới gần thì mờ dần, rồi quay vào từ một đầu khác
export const MANG = { nut: NUT, canh: [...NOI, VACH] };

// Hai tuyến xe đi bên phải: 0 từ phía Tây theo phố Quốc Tử Giám, rẽ lên phố Văn Miếu rồi ra Nguyễn Thái Học về phía Đông; 1 ngược lại. lech: ô tô 0, xe máy 1
const TIM_U = 45.9, OTO = [1.9, 1.75], XM = [4.3, 3.2];
export function tuyen(chieu, lech) {
  const [a, b] = lech ? XM : OTO, d = chieu ? -1 : 1, T = [[-114, -36.2], ...PHO.tay.slice(0, 3).reverse(), [TIM_U, -39.4], [TIM_U, 317.5], [57, 318], [116, 321.7]], n = T.length;
  // đẩy từng đoạn tim đường sang làn, rồi bo tròn các góc
  const D = T.slice(1).map((q, i) => { const p = T[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], w = d * (i === 4 ? b : a); return { t, p: [p[0] + t[1] * w, p[1] - t[0] * w], l }; });
  const G = T.map((_, i) => { if (!i) return D[0].p; const f = D[i - 1], g = D[i]; if (!g) return [f.p[0] + f.t[0] * f.l, f.p[1] + f.t[1] * f.l]; const x = f.t[0] * g.t[1] - f.t[1] * g.t[0], s = ((g.p[0] - f.p[0]) * g.t[1] - (g.p[1] - f.p[1]) * g.t[0]) / x; return Math.abs(x) < 1e-6 ? g.p : [f.p[0] + f.t[0] * s, f.p[1] + f.t[1] * s]; });
  const doan = []; let dai = 0, cu = G[0]; const them = (l, tai) => { if (l > 1e-6) doan.push({ s: dai, l, tai }); dai += l; };
  const thang = (p, q, t) => them(Math.hypot(q[0] - p[0], q[1] - p[1]), (s) => [p[0] + t[0] * s, p[1] + t[1] * s, Math.atan2(t[1], t[0])]);
  for (let i = 1; i < n; i++) {
    const f = D[i - 1], g = D[i]; if (!g) { thang(cu, G[i], f.t); break; }
    const h = Math.atan2(f.t[1], f.t[0]), re = Math.atan2(f.t[0] * g.t[1] - f.t[1] * g.t[0], f.t[0] * g.t[0] + f.t[1] * g.t[1]), k = Math.sign(re), r = Math.abs(re) < 0.5 ? 40 : k * d > 0 ? (lech ? 8.6 : 7) : lech ? 2.2 : 4, m = r * Math.tan(Math.abs(re) / 2), v = [G[i][0] - f.t[0] * m, G[i][1] - f.t[1] * m];
    thang(cu, v, f.t); them(r * Math.abs(re), (s) => { const e = h + (k * s) / r; return [v[0] + (Math.sin(e) - Math.sin(h)) * r * k, v[1] - (Math.cos(e) - Math.cos(h)) * r * k, e]; }); cu = [G[i][0] + g.t[0] * m, G[i][1] + g.t[1] * m];
  }
  // vị trí và hướng (0 = Đông, π/2 = Bắc) tại quãng s tính từ đầu phía Tây
  const o = (s) => { let i = doan.length - 1; while (i && doan[i].s > s) i--; return doan[i].tai(s - doan[i].s); }, q = (u) => { let x = 0, y = dai / 2; while (y - x > 1e-3) { const m = (x + y) / 2; if (o(m)[0] < u) x = m; else y = m; } return x; };
  return { dai, tai: (s) => { if (!chieu) return o(s); const p = o(dai - s); return [p[0], p[1], p[2] + Math.PI]; }, vach: chieu ? [dai - q(3.4), dai - q(-4)] : [q(-4.6), q(2.6)] }; // vach: quãng của vạch dừng và chỗ hết vạch sang đường
}
