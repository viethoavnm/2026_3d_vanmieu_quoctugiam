// Giao diện: chú thích từng khu, mặt bằng thu nhỏ bấm được, đổi buổi, tên công trình nổi trên sa bàn.
import * as THREE from 'three';
import { X, Z, V0, BASE, WALLS, PONDS, B, STELE_HOUSES, STELE_PAVILIONS, PILLARS } from './layout.js';
import { KHOA } from './bia.js';
import { KIEU } from './thoitiet.js';
import { nhanBia, nguoi } from './tracuu.js';

export const PLACES = [
  { id: 'overview', name: 'Toàn cảnh', text: 'Văn Miếu dựng năm 1070 dưới thời vua Lý Thánh Tông. Sáu năm sau, vua Lý Nhân Tông lập Quốc Tử Giám ngay phía sau. Cả khu trải theo một trục từ Nam lên Bắc, đi qua năm lớp sân.' },
  { id: 'vanMieuMon', name: 'Văn Miếu Môn', range: [-53, 30], text: 'Cổng tam quan hai tầng, tầng trên treo chuông. Phía trước là bốn trụ nghi môn và hai bia Hạ Mã: ngày xưa ai qua đây cũng phải xuống ngựa.' },
  { id: 'daiTrungMon', name: 'Đại Trung Môn', range: [30, 90], text: 'Cổng thứ hai, ba gian lợp ngói mũi hài. Hai cửa nhỏ hai bên mang tên Thành Đức và Đạt Tài.' },
  { id: 'khueVan', name: 'Khuê Văn Các', range: [90, 118], text: 'Gác gỗ trên bốn trụ gạch, do Tổng trấn Bắc Thành Nguyễn Văn Thành cho dựng năm 1805. Bốn mặt có cửa tròn toả tia, gợi hình sao Khuê, vì sao chủ về văn chương.' },
  { id: 'thienQuang', name: 'Giếng Thiên Quang', range: [118, 158], text: 'Hai bên giếng là 82 bia tiến sĩ đặt trên lưng rùa đá, ghi các khoa thi từ năm 1442 đến 1779. UNESCO đã công nhận là di sản tư liệu thế giới.' },
  { id: 'daiThanh', name: 'Đại Thành', range: [158, 222], text: 'Khu thờ chính. Đại Bái Đường nhìn ra sân tế, phía sau là Thượng Điện thờ Khổng Tử, hai bên là Đông Vu và Tây Vu.' },
  { id: 'thaiHoc', name: 'Thái Học', range: [222, 315], text: 'Khởi công năm 1999 trên nền cũ của Quốc Tử Giám, gồm Tiền Đường, Hậu Đường, Tả Vu, Hữu Vu, lầu chuông và lầu trống.' },
];

// [tên, u, v, cao, bề ngang, bề sâu, hiện ở toàn cảnh]
export const NAMES = [
  ['Nghi môn', -0.7, -26.5, 9.6, 11, 1.4], ['Bia Hạ Mã', 24, -29.4, 4.6, 5, 3], ['Bia Hạ Mã', -24, -29.4, 4.6, 5, 3], ['Văn Miếu Môn', 0, 0, 14, 9, 8, 1], ['Đại Trung Môn', 1.5, 63.2, 8.6, 10, 7, 1],
  ['Cửa Thành Đức', 18.2, 62.6, 5, 2.6, 1.4], ['Cửa Đạt Tài', -14.4, 63.4, 5, 2.6, 1.4], ['Khuê Văn Các', 0.2, 111.1, 13.4, 9, 9, 1], ['Bí Văn Môn', 17.5, 112.9, 4.6, 3.4, 1.6], ['Súc Văn Môn', -15.7, 112.9, 4.6, 3.4, 1.6],
  ['Giếng Thiên Quang', 1.2, 132.2, 0.6, 27, 26, 1], ['Bia tiến sĩ', 26.6, 134.2, 8, 13, 42, 1], ['Bia tiến sĩ', -28, 134.6, 8, 13, 40], ['Đại Thành Môn', -0.9, 158.8, 8.4, 12, 7], ['Đông Vu', 19.4, 177.3, 7.8, 8, 25], ['Tây Vu', -20.1, 177.9, 7.8, 8, 25],
  ['Đại Bái Đường', -0.2, 195, 11.6, 29, 10.4, 1], ['Thượng Điện', -0.1, 208.9, 11.4, 29, 13.8], ['Cửa Thái Học', 0, 221.8, 7, 8.4, 4.8], ['Tả Vu', 19.4, 244.1, 8.8, 10, 27], ['Hữu Vu', -21.8, 242.9, 8.8, 10, 27],
  ['Tiền Đường', -1.6, 265.5, 12.4, 32, 13], ['Hậu Đường', -2, 284.4, 17.6, 36.6, 16, 1], ['Lầu Chuông', -27.1, 274.4, 11, 7.4, 7.4], ['Lầu Trống', 23.2, 274.6, 11, 7.4, 7.4],
];

const el = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

export function makeUI({ camera, controls, canvas, go, goNear, troi, dao, tuBay, post, bia, tra, doiKhung }) {
  // ---------------------------------------------------------------- mặt bằng: Bắc quay sang phải, Đông quay xuống dưới
  const box = { x: BASE.v0 - 3, y: BASE.u0 - 3, w: BASE.v1 - BASE.v0 + 6, h: BASE.u1 - BASE.u0 + 6 };
  const map = document.createElement('div'), row = document.createElement('div'); map.id = 'map'; row.id = 'places'; el('plan').prepend(map, row);
  const s = svg('svg', { viewBox: `${box.x} ${box.y} ${box.w} ${box.h}`, 'aria-hidden': true }, map), R = (cls, u, v, w, d, r = 0) => svg('rect', { class: cls, x: v - d / 2, y: u - w / 2, width: d, height: w, rx: r }, s);
  svg('rect', { class: 'edge', x: BASE.v0, y: BASE.u0, width: BASE.v1 - BASE.v0, height: BASE.u1 - BASE.u0, rx: 1.5 }, s);
  svg('path', { class: 'wall', d: WALLS.map((w) => 'M' + w.pts.map(([u, v]) => `${v} ${u}`).join('L')).join('') }, s);
  for (const p of PONDS) R('pond', p.u, p.v, p.w, p.d, 0.6);
  for (const b of [...Object.values(B), ...STELE_HOUSES, ...STELE_PAVILIONS]) if (b.w) R('roof', b.u, b.v, b.w, b.d, 0.4);
  for (const p of PILLARS) svg('circle', { class: 'roof', cx: p.v, cy: p.u, r: 0.9 }, s);
  const mark = svg('g', {}, s); svg('path', { class: 'cone', d: 'M0 0L34 -15A37 37 0 0 1 34 15Z' }, mark); svg('circle', { class: 'cam', r: 3.4 }, mark);

  const links = {}, hot = (id, on) => links[id].forEach((b) => b.classList.toggle('hot', on));
  for (const p of PLACES) {
    const mk = (parent, label) => { const b = document.createElement('button'); label ? (b.textContent = p.name) : b.setAttribute('aria-label', p.name); b.onclick = () => go(p.id); b.onpointerenter = () => hot(p.id, true); b.onpointerleave = () => hot(p.id, false); parent.append(b); (links[p.id] ??= []).push(b); return b; };
    if (p.range) { const b = mk(map); b.tabIndex = -1; b.style.left = `${((p.range[0] - box.x) / box.w) * 100}%`; b.style.width = `${((p.range[1] - p.range[0]) / box.w) * 100}%`; }
    mk(row, true);
  }

  // ---------------------------------------------------------------- chú thích khu đang xem
  const cap = el('caption'), head = cap.querySelector('button'); let active = null, timer = 0;
  head.onclick = () => head.setAttribute('aria-expanded', head.getAttribute('aria-expanded') !== 'true');
  function show(id) {
    if (id === active) return; active = id; const p = PLACES.find((q) => q.id === id), first = !cap.querySelector('p').textContent;
    for (const k in links) links[k].forEach((b) => { b.classList.toggle('on', k === id); if (b.parentNode === row) b.toggleAttribute('aria-current', k === id); });
    const b = links[id].at(-1); if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
    const set = () => { head.textContent = p.name; cap.querySelector('p').textContent = p.text; cap.classList.remove('swap'); };
    clearTimeout(timer); if (first) set(); else { cap.classList.add('swap'); timer = setTimeout(set, 220); }
  }

  // ---------------------------------------------------------------- nút bật tắt
  const press = (b, on) => b.setAttribute('aria-pressed', on);
  function time(name) { document.body.dataset.time = name; for (const b of el('time').children) press(b, b.dataset.time === name); troi.datBuoi(name); }
  for (const b of el('time').children) b.onclick = () => time(b.dataset.time);
  const state = { names: false, dof: true, bay: tuBay }, apply = { names: () => {}, dof: (v) => (post.params.dof = v ? 1 : 0), bay: (v) => dao.bat(v) };
  function toggle(k, v = !state[k]) { state[k] = v; press(document.querySelector(`[data-toggle='${k}']`), v); apply[k](v); }
  for (const b of el('toggles').children) b.onclick = () => toggle(b.dataset.toggle);

  press(document.querySelector("[data-toggle='bay']"), state.bay);

  // thời tiết: hộp chọn thật nằm trong suốt bên trên, phía dưới ghi kiểu trời đang có
  const oTroi = el('troi'), chonTroi = oTroi.querySelector('select'), tenTroi = oTroi.querySelector('b'); for (const [k, q] of Object.entries(KIEU)) chonTroi.add(new Option(q.ten, k));
  chonTroi.onchange = () => troi.chon(chonTroi.value, 3.5); troi.nghe((k, tuDoi) => { tenTroi.textContent = KIEU[k].ten; oTroi.classList.toggle('ngau', tuDoi); chonTroi.value = tuDoi ? 'ngau' : k; });

  // ẩn hết các bảng, chỉ chừa nút này ở góc; để yên vài giây thì nút cũng mờ đi
  const anHien = el('anhien'); let hen = 0;
  const ro = () => { if (!('an' in document.body.dataset)) return; document.body.dataset.an = 'ro'; clearTimeout(hen); hen = setTimeout(() => (document.body.dataset.an = 'mo'), 3000); };
  function an(v = !('an' in document.body.dataset)) {
    clearTimeout(hen); if (v) { document.body.dataset.an = 'ro'; ro(); } else delete document.body.dataset.an;
    anHien.firstChild.textContent = v ? 'Hiện giao diện' : 'Ẩn giao diện'; panels = []; doiKhung();
  }
  anHien.onclick = () => an(); for (const k of ['pointermove', 'pointerdown', 'keydown']) addEventListener(k, ro, { passive: true });
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'h' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input, select, textarea')) an(); });

  // ---------------------------------------------------------------- tên công trình trên sa bàn
  const host = el('names'), tags = NAMES.map(([name, u, v, h, w, d, main]) => { const e = document.createElement('span'); e.textContent = name; host.append(e); return { name, e, main, at: new THREE.Vector3(X(u), h, Z(v)), box: new THREE.Box3(new THREE.Vector3(X(u) - w / 2, 0, Z(v) - d / 2), new THREE.Vector3(X(u) + w / 2, h, Z(v) + d / 2)), size: 0 }; }).sort((a, b) => !!b.main - !!a.main);
  const tip = document.createElement('span'); tip.className = 'tip'; host.append(tip);
  const q = new THREE.Vector3(), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hitAt = new THREE.Vector3();
  // vật dưới con trỏ: tấm bia (và tên trên mặt bia đang xem), nhà bia, hoặc công trình
  function duoi(ev) {
    const t = pick(ev), s = bia.cham(ray.ray, camera.near), gan = t && !t.name.startsWith('Bia tiến sĩ') ? t.box.containsPoint(camera.position) ? 1e9 : (ray.ray.intersectBox(t.box, hitAt) ?? camera.position).distanceTo(camera.position) : 1e9;
    if (s && s.d < gan + (s.i != null ? 1 : 0)) {
      if (s.i != null) { const j = s.i === tra.dang ? bia.tenTai(s.i, s.p) : -1; return { i: s.i, j, nhan: j >= 0 ? `${nguoi(s.i, j).p[0]}${nguoi(s.i, j).dh ? `, ${nguoi(s.i, j).dh.toLowerCase()}` : ''}` : s.i === tra.dang ? '' : nhanBia(s.i) }; }
      if (tra.dang < 0) { const [a, z] = [s.nha.bia[0].i, s.nha.bia.at(-1).i]; return { box: new THREE.Box3(new THREE.Vector3(X(s.nha.u) - 5, 0, Z(s.nha.v) - 8), new THREE.Vector3(X(s.nha.u) + 5, 6, Z(s.nha.v) + 8)), nhan: a === z ? `Bia khoa ${KHOA[a].y}` : `Bia các khoa ${KHOA[a].y} – ${KHOA[z].y}` }; }
    }
    return t && tra.dang < 0 ? { box: t.box, nhan: t.name } : null;
  }
  const pick = (ev) => { mouse.set((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2); ray.setFromCamera(mouse, camera); let best = null, bd = 1e9; for (const t of tags) if (ray.ray.intersectBox(t.box, hitAt)) { const d = hitAt.distanceTo(camera.position) + (t.name.startsWith('Giếng') ? 40 : 0); if (d < bd) { bd = d; best = t; } } return best; };
  let down = null, hover = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; tip.classList.remove('show'); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; hover = duoi(e); const co = !!hover?.nhan; canvas.classList.toggle('hit', co); tip.classList.toggle('show', co); if (co) { tip.textContent = hover.nhan; tip.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)}px, ${Math.min(e.clientY + 16, innerHeight - 34)}px)`; } });
  canvas.addEventListener('pointerleave', () => tip.classList.remove('show'));
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const t = duoi(e); if (t?.i != null) tra.mo(t.i, t.j); else if (t) goNear(t.box); } down = null; });

  const blocked = (g) => { const r = ray.ray; r.origin.copy(camera.position); r.direction.copy(g.at).sub(camera.position); const far = r.direction.length() - 1.5; r.direction.normalize(); return tags.some((t) => t !== g && t.box.max.y > 2 && r.intersectBox(t.box, hitAt) && hitAt.distanceTo(camera.position) < far); };
  let tick = 0, panels = [];
  function update(dist, flying) {
    const t = controls.target, a = Math.atan2(t.x - camera.position.x, camera.position.z - t.z);
    const K = THREE.MathUtils.clamp, c = camera.position;
    mark.setAttribute('transform', `translate(${K(V0 - c.z, box.x + 3, box.x + box.w - 3).toFixed(1)} ${K(c.x, box.y + 3, box.y + box.h - 3).toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(1)})`);
    mark.style.display = dist > 330 ? 'none' : '';
    if (tick++ % 12 === 0 && !flying) { const v = V0 - t.z; show(dist > 330 ? 'overview' : PLACES.find((p) => p.range && v >= p.range[0] && v < p.range[1])?.id ?? 'overview'); }
    if (tick % 24 === 1 || !panels.length) panels = ['intro', 'tools', 'troi', 'plan', 'bia'].map(el).filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
    const placed = [];
    for (const g of tags) {
      let on = state.names && tra.dang < 0 && (g.main || dist < 260);
      if (on) { q.copy(g.at).project(camera); const x = (q.x * 0.5 + 0.5) * innerWidth; let y = (0.5 - q.y * 0.5) * innerHeight; if (y < 58) { q.copy(g.at).setY(g.at.y * 0.45).project(camera); if ((0.5 - q.y * 0.5) * innerHeight > 110) y = 58; } g.size ||= g.e.offsetWidth; const w = g.size / 2 + 5; on = q.z < 1 && x > w && x < innerWidth - w && y > 40 && y < innerHeight && !panels.some((r) => x + w > r.left && x - w < r.right && y > r.top - 4 && y - 46 < r.bottom) && g.at.distanceTo(camera.position) < Math.max(230, dist * 1.6) && !blocked(g) && !placed.some((r) => { const dx = Math.abs(r[0] - x), dy = y - r[1]; return (dx < r[2] + w && Math.abs(dy) < 30) || (dy > 0 && dy < 46 && dx < w) || (dy < 0 && dy > -46 && dx < r[2]); }); if (on) { placed.push([x, y, w]); g.e.style.transform = `translate(${(x - g.size / 2).toFixed(1)}px, ${(y - 42).toFixed(1)}px)`; } }
      if (g.on !== on) { g.on = on; g.e.classList.toggle('show', on); }
    }
  }
  return { update, show, toggle, time, an, state, boxes: tags.map((t) => t.box.clone().expandByScalar(1.5)), ready: () => el('load').classList.add('done') };
}
