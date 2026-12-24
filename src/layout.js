// Mặt bằng Văn Miếu – Quốc Tử Giám.
// Vị trí và kích thước lấy từ OpenStreetMap (© OpenStreetMap contributors, ODbL),
// đã xoay về trục chính của di tích, gốc đặt tại Văn Miếu Môn.
//   u: sang Đông (mét)   v: lên Bắc (mét)
// Trong cảnh three.js: x = u, z = V0 - v, tức mặt tiền phía Nam quay về +z.

export const V0 = 132; // tâm giếng Thiên Quang là gốc toạ độ của cảnh
export const X = (u) => u;
export const Z = (v) => V0 - v;

// phần dựng chi tiết; ra ngoài là khu phố xám, cùng một mặt phẳng
export const BASE = { u0: -52, u1: 53.2, v0: -53, v1: 315 };
export const SAN = -0.34; // nền khu phố: thấp hơn mặt đường một gang để các lớp vườn, đường, hồ xếp chồng lên mà không chớp hình
// tim hai phố chạy tiếp ra ngoài phần chi tiết: Quốc Tử Giám sang Tây và sang Đông, Nguyễn Thái Học phía Bắc
export const PHO = { tay: [[-52, -39.4], [-69, -38.6], [-92, -37.2], [-114, -36.2], [-130, -35.4]], dong: [[50, -39.4], [58, -40], [72, -42], [91, -45], [112, -48], [189, -61], [242, -70], [256, -72]], bac: [[-112, 309], [-89, 310], [-71, 311], [-53, 312], [-44, 312.4], [30, 316.8], [45.9, 317.5], [57, 318], [185, 326], [207, 327]] };

// kind: brick (gạch vồ) | white (lan can trắng) | stucco (tường vữa) | low (tường thấp mặt tiền)
export const WALLS = [
  // tường bao
  { kind: 'low', h: 1.1, pts: [[-32.7, -26.5], [-6.2, -26.5]] },
  { kind: 'low', h: 1.1, pts: [[4.8, -26.5], [30.8, -26.5]] },
  { kind: 'low', h: 1.1, pts: [[-32.7, -26.5], [-31.8, -2.6]] },
  { kind: 'low', h: 1.1, pts: [[30.8, -26.5], [31.7, -2.6]] },
  { kind: 'brick', h: 2.2, pts: [[-31.8, -2.6], [-31.0, 63.4], [-31.5, 112.9]] },
  { kind: 'brick', h: 2.2, pts: [[31.7, -2.6], [34.2, 62.6], [36.1, 112.7], [37.2, 157.8], [38.7, 222.4]] },
  { kind: 'brick', h: 2.2, pts: [[-40.4, 112.9], [-39.3, 158.6], [-38.5, 191], [-38.3, 222.2]] },
  { kind: 'brick', h: 2.2, pts: [[-38.3, 231], [-37.9, 257.7], [-42.0, 257.8], [-40.7, 297.6], [-30.0, 298.6], [36.4, 303.6], [38.4, 300.4], [39.0, 231]] },
  // tường ngăn giữa các khu
  { kind: 'brick', h: 2.0, pts: [[-31.8, -2.6], [-7.4, -2.6]] },
  { kind: 'brick', h: 2.0, pts: [[7.4, -2.6], [31.7, -2.6]] },
  { kind: 'white', h: 1.7, pts: [[-31.0, 63.4], [-15.6, 63.4]] },
  { kind: 'white', h: 1.7, pts: [[-13.2, 63.4], [-3.6, 63.2]] },
  { kind: 'white', h: 1.7, pts: [[6.6, 63.2], [17.0, 62.6]] },
  { kind: 'white', h: 1.7, pts: [[19.4, 62.6], [34.2, 62.4]] },
  { kind: 'brick', h: 2.3, pts: [[-40.4, 112.9], [-17.4, 112.9]] },
  { kind: 'brick', h: 2.3, pts: [[-14.0, 112.9], [-3.0, 112.9]] },
  { kind: 'brick', h: 2.3, pts: [[3.4, 112.9], [15.9, 112.9]] },
  { kind: 'brick', h: 2.3, pts: [[19.1, 112.9], [36.1, 112.7]] },
  { kind: 'stucco', h: 2.0, pts: [[-39.3, 158.6], [-27.9, 158.6]] },
  { kind: 'stucco', h: 2.0, pts: [[-25.1, 158.6], [-6.6, 158.6]] },
  { kind: 'stucco', h: 2.0, pts: [[4.8, 158.4], [23.6, 158.1]] },
  { kind: 'stucco', h: 2.0, pts: [[26.4, 158.0], [37.2, 157.8]] },
  { kind: 'hall', h: 4.2, pts: [[-14.6, 190.2], [-14.7, 215.8]] },
  { kind: 'hall', h: 4.2, pts: [[14.3, 190.1], [14.4, 215.7]] },
  { kind: 'stucco', h: 2.4, pts: [[-38.3, 222.2], [-29.9, 222.2]] },
  { kind: 'stucco', h: 2.4, pts: [[-26.7, 222.2], [-4.2, 222.1]] },
  { kind: 'stucco', h: 2.4, pts: [[4.2, 222.1], [24.3, 222.1]] },
  { kind: 'stucco', h: 2.4, pts: [[27.5, 222.1], [38.7, 222.4]] },
];

export const PONDS = [
  { id: 'aoTay1', u: -20.8, v: 28.2, w: 10.8, d: 22.2 },
  { id: 'aoDong1', u: 23.6, v: 29.0, w: 10.8, d: 22.2 },
  { id: 'aoTay2', u: -20.9, v: 87.4, w: 11.3, d: 22.9 },
  { id: 'aoDong2', u: 26.2, v: 86.8, w: 11.3, d: 22.9 },
  { id: 'thienQuang', u: 1.2, v: 132.2, w: 27.0, d: 25.9 },
];

// w: bề ngang theo trục Đông–Tây, d: bề sâu theo trục Bắc–Nam (tính tới mép mái)
export const B = {
  vanMieuMon: { u: 0, v: 0, w: 8.3, d: 7.7 },
  taMon: { u: 6.2, v: -2.5, w: 2.5, d: 1.8 },
  huuMon: { u: -6.2, v: -2.5, w: 2.5, d: 1.8 },
  daiTrungMon: { u: 1.5, v: 63.2, w: 9.8, d: 6.4 },
  thanhDuc: { u: 18.2, v: 62.6, w: 2.4, d: 1.1 },
  datTai: { u: -14.4, v: 63.4, w: 2.4, d: 1.1 },
  khueVanCac: { u: 0.2, v: 111.1, w: 6.4, d: 6.4 },
  biVan: { u: 17.5, v: 112.9, w: 3.2, d: 1.3 },
  sucVan: { u: -15.7, v: 112.9, w: 3.2, d: 1.3 },
  kimThanh: { u: 25.0, v: 158.05 },
  ngocChan: { u: -26.5, v: 158.6 },
  cuaDong: { u: 25.9, v: 222.1 },
  cuaTay: { u: -28.3, v: 222.2 },
  daiThanhMon: { u: -0.9, v: 158.8, w: 11.4, d: 6.6 },
  dongVu: { u: 19.4, v: 177.3, w: 7.4, d: 24.6 },
  tayVu: { u: -20.1, v: 177.9, w: 7.6, d: 24.4 },
  daiBai: { u: -0.2, v: 195.0, w: 29.0, d: 10.4 },
  phuongDinh: { u: 0.1, v: 201.0, w: 4.3, d: 2.4 },
  thuongDien: { u: -0.1, v: 208.9, w: 29.0, d: 13.8 },
  nhaTay: { u: -33.9, v: 181.4, w: 7.4, d: 18.4 },
  cuaThaiHoc: { u: 0, v: 221.8, w: 8.4, d: 4.8 },
  taVu: { u: 19.4, v: 244.1, w: 10.2, d: 27.0 },
  huuVu: { u: -21.8, v: 242.9, w: 10.2, d: 27.0 },
  tienDuong: { u: -1.6, v: 265.5, w: 31.8, d: 13.2 },
  ongMuong: { u: -1.6, v: 274.2, w: 9.3, d: 5.0 },
  hauDuong: { u: -2.0, v: 284.4, w: 36.6, d: 16.0 },
  lauChuong: { u: -27.1, v: 274.4, w: 7.4, d: 7.3 },
  lauTrong: { u: 23.2, v: 274.6, w: 7.4, d: 7.3 },
  phuDong1: { u: 31.5, v: 237.2, w: 6.3, d: 6.8 },
  phuDong2: { u: 31.6, v: 250.1, w: 6.3, d: 11.6 },
  phuTay: { u: -34.2, v: 238.4, w: 5.3, d: 12.9 },
};

// nhà bia tiến sĩ: mỗi bên bốn dãy và một đình bia ở giữa
export const STELE_HOUSES = [
  { u: 23.4, v: 121.9, w: 5.0, d: 16.5, side: 1 },
  { u: 29.0, v: 121.9, w: 5.0, d: 16.5, side: 1 },
  { u: 23.7, v: 146.5, w: 5.0, d: 16.0, side: 1 },
  { u: 29.3, v: 146.5, w: 5.0, d: 16.0, side: 1 },
  { u: -25.2, v: 123.3, w: 5.0, d: 16.2, side: -1 },
  { u: -30.7, v: 123.5, w: 5.0, d: 16.2, side: -1 },
  { u: -24.8, v: 146.0, w: 5.0, d: 14.4, side: -1 },
  { u: -30.3, v: 146.2, w: 5.0, d: 14.4, side: -1 },
];
export const STELE_PAVILIONS = [
  { u: 24.4, v: 134.3, w: 6.4, d: 6.5, side: 1 },
  { u: -26.1, v: 135.2, w: 6.6, d: 6.8, side: -1 },
];

// trụ nghi môn trước cổng
export const PILLARS = [
  { u: -5.6, v: -26.5, h: 6.2, big: false },
  { u: -3.0, v: -26.5, h: 8.4, big: true },
  { u: 1.6, v: -26.5, h: 8.4, big: true },
  { u: 4.2, v: -26.5, h: 6.2, big: false },
];
