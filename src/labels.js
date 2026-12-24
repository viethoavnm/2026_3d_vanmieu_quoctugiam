// Chữ Hán trên hoành phi, câu đối và bia: vẽ chung vào một tấm canvas rồi cắt theo UV.
import * as THREE from 'three';
import { xf } from './kit.js';

const FONT = '"Songti TC","Songti SC","STSong","Noto Serif CJK TC","Noto Serif TC","PMingLiU",serif';
const STONE = { bg: '#a9a294', fg: '#38322a', line: '#7d7669' }, RED = { bg: '#7a1a12', fg: '#e9c063', line: '#c4942f' }, WHITE = { bg: '#d8d2c4', fg: '#2a2622', line: '#b5ae9f' }, PINK = { bg: '#c0a49c', fg: '#3b3836', line: '#6f6a64' };
// Hoành phi viết từ phải sang trái như ngoài di tích. Chỉ khắc những chữ đã đối chiếu được với ảnh chụp hoặc trang của Ban quản lý di tích.
const LIST = {
  vmm: ['文廟門', 'h', STONE], dtm: ['大中門', 'h', RED], kvc: ['奎文閣', 'h', RED], dthm: ['大成門', 'h', RED],
  thanhDuc: ['成德', 'h', WHITE], datTai: ['達才', 'h', WHITE], biVan: ['賁文', 'h', WHITE], sucVan: ['蓄文', 'h', WHITE],
  thaiHoc: ['太學門', 'h', RED], suBieu: ['萬世師表', 'h', PINK],
  vmL: ['大國不易教不變俗且尊崇之亦信斯文原有用', 'v', WHITE], vmR: ['吾儒要通經要識時無拘固也尚思聖訓永相敦', 'v', WHITE],
  kvL: ['奎星天朗人文闡', 'v', RED], kvR: ['璧水春深道脈長', 'v', RED],
  biaL: ['宮牆外望道彌尊', 'v', WHITE], biaR: ['科甲中來名不朽', 'v', WHITE], haMa: ['下馬', 'v', STONE],
};
const uv = {};
let tex = null;

function atlas() {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), q = 96;
  g.fillStyle = '#888'; g.fillRect(0, 0, S, S);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let x = 4, y = 4, row = 0;
  for (const [id, [text, dir, st]] of Object.entries(LIST)) {
    const n = text.length, small = n > 10, cell = small ? 62 : q, w = dir === 'h' ? n * cell + 56 : cell + 26, h = dir === 'h' ? cell + 44 : n * cell + 40;
    if (x + w > S - 4) { x = 4; y += row + 8; row = 0; }
    g.fillStyle = st.bg; g.fillRect(x, y, w, h);
    g.strokeStyle = st.line; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    g.fillStyle = st.fg; g.font = `700 ${Math.round(cell * 0.86)}px ${FONT}`;
    [...text].forEach((ch, i) => (dir === 'h' ? g.fillText(ch, x + w - 28 - cell * (i + 0.5), y + h / 2 + 2) : g.fillText(ch, x + w / 2, y + 20 + cell * (i + 0.5) + 2)));
    uv[id] = [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S, w / h];
    x += w + 8; row = Math.max(row, h);
  }
  // bảng giới thiệu ở nhà bia: tên bảng và các dòng chữ nhỏ
  const w = 400, h = 512; if (x + w > S - 4) { x = 4; y += row + 8; }
  g.fillStyle = '#655a4e'; g.fillRect(x, y, w, h); g.fillStyle = '#efe4c6'; g.font = '700 27px system-ui, sans-serif'; g.fillText('BIA TIẾN SĨ', x + w / 2, y + 36);
  for (let i = 0, yy = y + 72; yy < y + h - 24; i++, yy += i % 4 ? 13 : 23) for (let p = x + (i % 4 ? 22 : 44), end = x + w * (i % 4 === 3 ? 0.55 : 0.94), j = 0; p < end; j++) { const n = 8 + ((i * 31 + j * 47) % 25); g.fillRect(p, yy, Math.min(n, end - p), 5); p += n + 6; }
  uv.bang = [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S, w / h];
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
}
export function labelMaterial() {
  if (!tex) atlas();
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
// dán nhãn cao h, tâm tại (x, y, z), mặt quay theo ry; w tự tính theo tỷ lệ nếu bỏ trống
export function label(k, id, h, x, y, z, ry = 0, w = null) {
  if (!tex) atlas();
  const [u0, v0, u1, v1, ratio] = uv[id], g = new THREE.PlaneGeometry(w ?? h * ratio, h), a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, u0 + (u1 - u0) * a.getX(i), v0 + (v1 - v0) * a.getY(i));
  k.add('label', g, xf(x, y, z, ry), { uv: 'own' });
  return w ?? h * ratio;
}
