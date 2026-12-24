// Kiểm tra src/data/khoa.json: số khoa, số người, can chi, niên hiệu, trường bắt buộc, liên kết.
// Chạy: node scripts/check-data.mjs
import { readFileSync } from 'node:fs';
const D = JSON.parse(readFileSync(new URL('../src/data/khoa.json', import.meta.url), 'utf8'));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  ✗', m); } };
const phan = (t, f) => { const b = bad; f(); console.log(bad === b ? '✓' : '✗', t); };
const nguoi = D.flatMap((d) => d.g.flatMap((g) => g[2].map((p, i) => ({ d, hang: g[0], i, p }))));

phan('82 khoa xếp theo năm, 1.307 lượt người', () => {
  ok(D.length === 82, `có ${D.length} khoa`); ok(nguoi.length === 1307, `có ${nguoi.length} người`);
  D.forEach((d, i) => { ok(d.n === i + 1, `${d.y}: số thứ tự ${d.n}`); ok(!i || d.y > D[i - 1].y, `${d.y}: sai thứ tự năm`); });
  ok(D[0].y === 1442 && D[81].y === 1779, 'khoa đầu 1442, khoa cuối 1779');
});
phan('số người mỗi hạng khớp số khắc trên bia', () => { for (const d of D) for (const [h, n, l] of d.g) ok(n === l.length, `${d.y} hạng ${h}: bia ghi ${n}, có ${l.length}`); });

const CAN = 'Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý'.split(' '), CHI = 'Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split(' '), HC = [...'甲乙丙丁戊己庚辛壬癸'], HI = [...'子丑寅卯辰巳午未申酉戌亥'];
const SO = (n) => (n === 1 ? '元' : (n > 9 ? (n > 19 ? '二三四'[(n / 10 | 0) - 2] : '') + '十' : '') + (n % 10 ? '一二三四五六七八九'[n % 10 - 1] : ''));
phan('can chi tính theo lịch khớp năm, cả chữ Việt lẫn chữ Hán', () => {
  for (const d of D) { const a = (d.y - 4) % 10, b = (d.y - 4) % 12; ok(d.cc === `${CAN[a]} ${CHI[b]}`, `${d.y}: ${d.cc}`); ok(d.h.includes(HC[a] + HI[b]), `${d.y}: nhan đề ${d.h} thiếu ${HC[a] + HI[b]}`); }
});
// năm đầu và năm cuối của từng niên hiệu
const NH = { 'Đại Bảo': [1440, 1442, '大寶'], 'Thái Hòa': [1443, 1453, '太和'], 'Quang Thuận': [1460, 1469, '光順'], 'Hồng Đức': [1470, 1497, '洪德'], 'Cảnh Thống': [1498, 1504, '景統'], 'Hồng Thuận': [1509, 1516, '洪順'], 'Quang Thiệu': [1516, 1522, '光紹'], 'Minh Đức': [1527, 1529, '明德'], 'Thuận Bình': [1549, 1556, '順平'], 'Chính Trị': [1558, 1571, '正治'], 'Gia Thái': [1573, 1577, '嘉泰'], 'Quang Hưng': [1578, 1599, '光興'], 'Hoằng Định': [1600, 1619, '弘定'], 'Vĩnh Tộ': [1619, 1629, '永祚'], 'Đức Long': [1629, 1635, '德隆'], 'Dương Hòa': [1635, 1643, '陽和'], 'Phúc Thái': [1643, 1649, '福泰'], 'Khánh Đức': [1649, 1653, '慶德'], 'Thịnh Đức': [1653, 1658, '盛德'], 'Vĩnh Thọ': [1658, 1662, '永壽'], 'Cảnh Trị': [1663, 1671, '景治'], 'Dương Đức': [1672, 1674, '陽德'], 'Vĩnh Trị': [1676, 1680, '永治'], 'Chính Hòa': [1680, 1705, '正和'], 'Vĩnh Thịnh': [1705, 1720, '永盛'], 'Bảo Thái': [1720, 1729, '保泰'], 'Vĩnh Khánh': [1729, 1732, '永慶'], 'Long Đức': [1732, 1735, '龍德'], 'Vĩnh Hựu': [1735, 1740, '永佑'], 'Cảnh Hưng': [1740, 1786, '景興'] };
phan('niên hiệu, năm niên hiệu và nhan đề chữ Hán khớp năm thi', () => {
  for (const d of D) {
    const r = NH[d.nh]; if (!r) { ok(false, `${d.y}: niên hiệu lạ ${d.nh}`); continue; }
    ok(d.y >= r[0] && d.y <= r[1], `${d.y} ngoài khoảng ${d.nh}`); ok(d.y - r[0] + 1 === d.nt, `${d.y}: ${d.nh} ${d.nt}`);
    const n = d.y === 1610 ? 12 : d.nt; ok(d.h.startsWith(r[2] + SO(n) + '年'), `${d.y}: nhan đề ${d.h}, đợi ${r[2]}${SO(n)}年`); // bia 1610 khắc năm 12
    ok(/記$/.test(d.h), `${d.y}: nhan đề không kết bằng 記`);
  }
});
phan('đủ vua, người soạn, ngày dựng, kiểu bia; năm dựng không trước năm thi', () => {
  for (const d of D) { for (const k of ['v', 'so', 'd', 'dy', 'k']) ok(d[k], `${d.y}: thiếu ${k}`); ok(d.dy >= d.y && d.dy <= 1780, `${d.y}: dựng năm ${d.dy}`); ok(d.k === (d.dy <= 1536 ? 1 : d.dy === 1653 ? 2 : 3), `${d.y}: kiểu ${d.k} mà dựng ${d.dy}`); }
  ok(D.filter((d) => d.k === 1).length === 14 && D.filter((d) => d.k === 2).length === 25 && D.filter((d) => d.k === 3).length === 43, 'số bia mỗi kiểu 14/25/43');
});
phan('số đo hợp lý', () => {
  for (const d of D) { if (d.s) ok(d.s[0] >= 125 && d.s[0] <= 215 && d.s[1] >= 85 && d.s[1] <= 142 && (d.s[2] === 0 || (d.s[2] >= 14 && d.s[2] <= 33)), `${d.y}: bia ${d.s}`); if (d.r) ok(d.r[0] >= 120 && d.r[0] <= 240 && d.r[1] >= 90 && d.r[1] <= 150 && d.r[2] >= 18 && d.r[2] <= 52, `${d.y}: rùa ${d.r}`); }
  ok(D.filter((d) => !d.s).length <= 2, `thiếu số đo: ${D.filter((d) => !d.s).map((d) => d.y)}`);
});
phan('mỗi người có tên, chữ Hán đúng số chữ, quê; năm sinh hợp lý', () => {
  for (const { d, p } of nguoi) {
    const [ten, han, que, , nam] = p, t = `${d.y} ${ten}`;
    ok(/^(\p{Lu}[\p{Ll}]*)( \p{Lu}[\p{Ll}]*){1,3}$/u.test(ten), `${t}: tên lạ`); ok([...han].length === ten.split(' ').length && /^\p{Script=Han}+$/u.test(han), `${t}: chữ Hán ${han}`); ok(que.length > 5 && !/\d/.test(que), `${t}: quê "${que}"`);
    if (nam) { const m = /^(\d{4}|\?)(?:–(\d{4}))?$/.exec(nam); ok(m, `${t}: năm "${nam}"`); if (m && m[1] !== '?') { const a = d.y - m[1] + 1; ok(a >= 14 && a <= 80, `${t}: đỗ năm ${a} tuổi`); if (m[2]) ok(m[2] >= d.y && m[2] - m[1] <= 105, `${t}: mất ${m[2]}`); } }
    for (const s of p.slice(0, 7)) ok(typeof s === 'string' && !/\s\s|^\s|\s$|undefined|null|\[\d/.test(s), `${t}: chuỗi lạ "${s}"`);
  }
});
phan('không ai bị lặp trong cùng một khoa', () => { // khoa 1502 có hai người thật cùng tên Nguyễn Văn Hiến, khác quê
  for (const d of D) { const s = new Set(); for (const g of d.g) for (const p of g[2]) { const k = p[1] + (d.y === 1502 ? p[2] : ''); ok(!s.has(k), `${d.y}: trùng ${p[0]} ${p[1]}`); s.add(k); } }
});
phan('liên kết họ hàng và người soạn trỏ đúng người', () => {
  const lay = (k) => { const [y, i] = k.split('/').map(Number), d = D.find((e) => e.y === y); return d?.g.flatMap((g) => g[2])[i]; }; let n = 0;
  const giong = (p, t) => p && (p[0] === t || p[7]?.k?.includes(t));
  for (const { d, p } of nguoi) for (const [, t, k] of p[7]?.q ?? []) if (k) { n++; ok(giong(lay(k), t), `${d.y} ${p[0]}: ${t} → ${k} là ${lay(k)?.[0]}`); }
  for (const d of D) for (const [t, k] of d.so) if (k) { n++; const p = lay(k); ok(p && +k.slice(0, 4) <= d.dy, `${d.y}: người soạn ${t} → ${k}`); }
  console.log(`  ${n} liên kết`);
});
const tr = D.filter((d) => d.q); console.log(`  câu trích: ${tr.length}, dài nhất ${Math.max(...tr.map((d) => d.q.length))} ký tự; người có năm sinh: ${nguoi.filter((x) => x.p[4]).length}; có chức quan: ${nguoi.filter((x) => x.p[6]).length}; có chuyện: ${nguoi.filter((x) => x.p[7]?.c).length}`);
console.log(bad ? `HỎNG ${bad} chỗ` : 'Dữ liệu đạt'); process.exit(bad ? 1 : 0);
