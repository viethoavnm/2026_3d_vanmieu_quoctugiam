import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { X, Z, BASE, PONDS } from './layout.js';
import { buildWorld } from './world.js';
import { makeLighting, makeStage } from './lighting.js';
import { makePost } from './post.js';
import { shared } from './materials.js';
import { makeUI } from './ui.js';
import { makeBia, CHO, tren } from './bia.js';
import { makeTraCuu } from './tracuu.js';
import { makeThoiTiet, KIEU } from './thoitiet.js';
import { makeDao } from './dao.js';
import { WATER_Y } from './site.js';

// nhường một nhịp để trình duyệt vẽ dòng "Đang dựng sa bàn…" trước khi dựng hình
await new Promise((r) => setTimeout(r, 40));

const canvas = document.getElementById('scene'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) {
  // không có WebGL 2 thì thay sa bàn bằng phần giới thiệu có sẵn trong trang
  document.getElementById('gioithieu').prepend(document.querySelector('h1')); document.body.dataset.khong3d = '';
  for (const id of ['scene', 'names', 'intro', 'bia', 'tools', 'plan', 'load']) document.getElementById(id).remove();
  throw e;
}
renderer.toneMapping = THREE.NoToneMapping; // tông màu do post.js đảm nhiệm
renderer.info.autoReset = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const light = makeLighting(renderer, scene), stage = makeStage(scene), post = makePost(renderer), world = buildWorld();
scene.add(world.root);
const camera0 = () => { const c = new THREE.PerspectiveCamera(60, 1, 1, 2000); c.position.set(0, 900, 0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; };

const camera = new THREE.PerspectiveCamera(28, 1, 1, 2500);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: Math.PI * 0.492, minDistance: 11, maxDistance: 1900, screenSpacePanning: false, zoomToCursor: true });

// Thời tiết: ?troi=mua (quang, may, suong, gio, mua, dong, tanh) để giữ yên một kiểu trời, không có thì tự đổi ngẫu nhiên. ?bay=0 để máy quay đứng yên từ đầu
const troi = makeThoiTiet({ renderer, scene, light, stage, post, world, calm }), thamSo = new URLSearchParams(location.search), dat0 = thamSo.get('troi'), tuBay = !calm && thamSo.get('bay') !== '0';
scene.add(troi.nhom); if (KIEU[dat0]) troi.chon(dat0, 0); else if (!calm) troi.doi(['quang', 'quang', 'may', 'suong', 'gio', 'mua', 'tanh'][Math.floor(Math.random() * 7)], 0); troi.het();
// bản đồ độ cao: mặt sân để người đi bước lên thềm, mái nhà và ngọn cây để máy quay tránh
world.update(camera0(), true); const an = [world.life, troi.nhom];
world.dan.datSan(troi.doCao({ x0: X(BASE.u0) - 32, x1: X(BASE.u1) + 32, z0: Z(BASE.v1), z1: Z(BASE.v0), o: 0.25, tran: 1.55, an: [...an, world.wood] })); const cao = troi.doCao({ x0: -260, x1: 260, z0: -300, z1: 300, o: 1, tran: 69, an });

// ------------------------------------------------------------------ góc nhìn
export const VIEWS = {
  overview: { pos: [327, 298, 196], target: [2, 0, 4] },
  vanMieuMon: { pos: [23, 15, Z(-62)], target: [0, 4, Z(-3)] },
  daiTrungMon: { pos: [1.0, 7.6, Z(25)], target: [1.3, 2.9, Z(63)] },
  khueVan: { pos: [22, 15, Z(152)], target: [0, 4.2, Z(114)] },
  thienQuang: { pos: [47, 38, Z(88)], target: [1, -2, Z(133)] },
  daiThanh: { pos: [52, 40, Z(138)], target: [0, 0.5, Z(187)] },
  thaiHoc: { pos: [-58, 42, Z(212)], target: [-1, 1.5, Z(261)] },
  top: { pos: [0.1, 780, 0], target: [0, 0, 0] },
  front: { pos: [26, 17, Z(-78)], target: [0, 4, Z(4)] },
};
const vec = (a) => new THREE.Vector3(...a);
// màn hình hẹp thì lùi máy ra; toàn cảnh màn hình dọc nhìn theo trục Nam – Bắc
function resolve(v) {
  let o = typeof v === 'string' ? VIEWS[v] : v; const q = tra.vung(), a = (q.r - q.l) / innerHeight;
  if (v === 'overview' && a < 1) o = innerWidth > 760 ? { pos: [68, 753, 525], target: [0, 0, 0] } : { pos: [80, 898, 630], target: [0, 0, 0] };
  const t = vec(o.target), p = vec(o.pos), k = typeof v !== 'string' ? 1 : v === 'overview' ? (a < 1 ? Math.max(1, 0.44 / a, innerWidth > 760 ? 0 : (0.6 * innerHeight) / Math.max(120, tra.che ? q.b - q.t : innerHeight - 330)) : Math.max(1, 1.78 / a)) : Math.min(2.4, Math.max(1, 1.6 / a) ** 0.8);
  return { target: t, pos: p.sub(t).multiplyScalar(k).add(t), fov: o.fov ?? 28 };
}
let flight = null;
function setView(v) { flight = null; const o = resolve(v); dat(o); }
function dat(o) { camera.fov = o.fov; camera.position.copy(o.pos); controls.target.copy(o.target); controls.update(); }

// Bay theo quỹ đạo quanh điểm nhìn, nhấc cao dần ở giữa chặng để không xuyên qua mái nhà
// nang: vồng cao thêm bao nhiêu mét ở giữa chặng; xong: việc làm khi tới nơi; thoang: hàm thử thêm xem chỗ bay qua có trống không
function flyTo(o, { ms, nang = 0, xong, thoang } = {}) {
  if (calm) { flight = null; dat(o); xong?.(); return; }
  const S = (p, t) => new THREE.Spherical().setFromVector3(p.clone().sub(t)), a = S(camera.position, controls.target), b = S(o.pos, o.target), gap = controls.target.distanceTo(o.target);
  b.theta = a.theta + Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
  const f = { t0: performance.now(), ms: ms ?? 1500 + Math.min(1300, gap * 6 + Math.abs(b.theta - a.theta) * 260), a, b, from: controls.target.clone(), to: o.target, hump: Math.min(0.55, gap / 260), fov: [camera.fov, o.fov], nang, xong };
  const p = new THREE.Vector3(), t = new THREE.Vector3(), walls = ui.boxes.filter((x) => !x.containsPoint(camera.position) && !x.containsPoint(o.pos));
  const free = () => { for (let e = 0.03; e < 1; e += 0.03) { along(f, e, p, t); if (walls.some((x) => x.containsPoint(p)) || (thoang && !thoang(p))) return false; } return true; };
  while (f.hump < 1.6 && !free()) f.hump += 0.1;
  flight = f;
}
const cancel = () => { if (!flight?.xong) flight = null; dao.nghi(); };
canvas.addEventListener('pointerdown', cancel); canvas.addEventListener('wheel', cancel, { passive: true });
const L = THREE.MathUtils.lerp, orb = new THREE.Spherical();
// vị trí máy (pos) và điểm nhìn (target) tại phần e của chặng bay
function along(f, e, pos, target) {
  const up = Math.sin(Math.PI * e) * f.hump; target.lerpVectors(f.from, f.to, e);
  orb.set(Math.exp(L(Math.log(f.a.radius), Math.log(f.b.radius), e)) * (1 + up * 0.7) + Math.sin(Math.PI * e) * f.nang, L(f.a.phi, f.b.phi, e) * (1 - Math.min(0.55, up * 0.3 + (Math.sin(Math.PI * e) * f.nang) / 60)), L(f.a.theta, f.b.theta, e)); pos.setFromSpherical(orb).add(target);
}
function step(now) {
  const f = flight, t = Math.min(1, Math.max(0, now - f.t0) / f.ms), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  along(f, e, camera.position, controls.target); camera.fov = L(...f.fov, e);
  if (t >= 1) { flight = null; f.xong?.(); }
}
const go = (id) => flyTo(resolve(id));
// bấm vào một công trình: giữ hướng nhìn hiện tại, tiến lại gần
function goNear(box) {
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), d = THREE.MathUtils.clamp(Math.hypot(s.x, s.z) * 2.5 + 12, 34, 120), dir = camera.position.clone().sub(controls.target).setY(0).normalize(), k = Math.min(2, Math.max(1, 1.5 / camera.aspect));
  c.y = s.y * 0.36; flyTo({ target: c, pos: c.clone().addScaledVector(dir, d * k * 0.86).setY(c.y + d * k * 0.5), fov: 28 });
}

// ------------------------------------------------------------------ xem một tấm bia
// Máy đứng trước bia, bảng tra cứu ở bên trái (điện thoại: ở dưới). Phần che phía trước được cắt mở bằng mặt cắt gần của máy quay, trả lại dần khi lùi ra.
const bia = makeBia(world.root, renderer, innerWidth <= 760, world.nhaBia), GOC = { minDistance: 0.5, maxDistance: 1900, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI * 0.492, screenSpacePanning: false, enabled: true };
let xem = -1, cho = null, cat = 0; const tam2 = { x: 0, y: 0 };
const tieu = () => innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(14)); // cách máy 1 m thì 1 m ứng với bao nhiêu điểm ảnh
const tam3 = new THREE.Vector3(), goc8 = (h) => Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? h.max.x : h.min.x, i & 2 ? h.max.y : h.min.y, i & 4 ? h.max.z : h.min.z));
// chỗ đứng gần nhất theo hướng n mà hộp của bia và rùa nằm giữa, lọt khung w × h điểm ảnh
function vuaKhung(b, n, w, h, k) {
  const P = b.hop.flatMap(goc8), r = new THREE.Vector3(n.z, 0, -n.x).normalize(), u = new THREE.Vector3().crossVectors(n, r), t = b.p.clone().setY(b.y + (b.rua.H + b.h) / 2); let d = 6;
  for (let v = 0; v < 30; v++) {
    let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9]; for (const p of P) { tam3.subVectors(p, t); const s = k / Math.max(0.5, d - tam3.dot(n)), x = tam3.dot(r) * s, y = tam3.dot(u) * s; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    t.addScaledVector(r, ((x0 + x1) / 2) * (d / k)).addScaledVector(u, ((y0 + y1) / 2) * (d / k)); const q = Math.max((x1 - x0) / w, (y1 - y0) / h), c = d; d = Math.max(3.4, d * (1 + (q - 1) * 0.8)); if (Math.abs(d - c) < 0.002) break;
  }
  return { t, d };
}
const nhoNhin = new Map();
function nhinBia(i, ten = -1) {
  const q = tra.vung(), khoa = [i, ten, q.l, q.t, q.r, q.b, innerWidth, innerHeight].join(); let o = nhoNhin.get(khoa); if (o) return o;
  if (nhoNhin.size > 200) nhoNhin.clear(); nhoNhin.set(khoa, (o = tinhNhin(i, ten, q))); return o;
}
function tinhNhin(i, ten, q) {
  const b = CHO[i], w = q.r - q.l, h = q.b - q.t, k = tieu(), g = Math.atan2(b.huong.x, b.huong.z), xa = ten < 0, yaw = xa ? 0.13 : 0.05, len = xa ? 0.1 : 0.02;
  const n = new THREE.Vector3(Math.sin(g + yaw) * Math.cos(len), Math.sin(len), Math.cos(g + yaw) * Math.cos(len)); let t, d;
  if (xa) ({ t, d } = vuaKhung(b, n, 0.92 * w, 0.865 * h, k));
  else { const [u0, v0, u1, v1] = bia.khungTen(i)[ten]; t = tren(b, (u0 + u1) / 2, (v0 + v1) / 2); d = Math.max(1.3, ((v1 - v0) * b.h * k) / (0.3 * h)); }
  return { target: t, pos: n.multiplyScalar(d).add(t), fov: 28, d };
}
const tha = () => { Object.assign(controls, GOC); };
function khoa() { // tới nơi thì giữ máy quanh mặt bia
  if (xem < 0) return; const b = CHO[xem], g = Math.atan2(b.huong.x, b.huong.z), d = nhinBia(xem).d;
  Object.assign(controls, { enabled: true, minDistance: 0.9, maxDistance: d * 1.9 + 3, minAzimuthAngle: g - 1.05, maxAzimuthAngle: g + 1.05, minPolarAngle: 0.95, maxPolarAngle: 1.57, screenSpacePanning: true });
}
function xemBia(i, bay = true) {
  const cu = xem, o = nhinBia(i); if (cu < 0) cho = flight?.xong ? cho : { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov };
  xem = i; bia.chon(i); bia.sang(-1); tha(); controls.enabled = false;
  if (!bay) { flight = null; dat(o); khoa(); return; }
  const gap = controls.target.distanceTo(o.target); flyTo(o, { ms: cu < 0 ? 2100 : 650 + Math.min(1500, gap * 42), nang: cu >= 0 && gap > 14 ? gap * 0.5 : 0, xong: khoa });
}
function roiBia(bay = true) {
  if (xem < 0) return; xem = -1; bia.chon(-1); bia.sang(-1); tha(); flight = null; dao.nghi();
  if (bay) flyTo(cho && cho.pos.distanceTo(cho.target) > 11 ? cho : resolve('thienQuang'), { ms: 1700 });
}
const tra = makeTraCuu({
  chon: xemBia, roi: roiBia, sang: (i, j) => bia.sang(i, j),
  toiTen(i, j) { bia.sang(i, j); controls.enabled = false; flyTo(nhinBia(i, j), { ms: 900, xong: khoa }); },
  doiVung() { if (xem < 0) { if (camera.position.distanceTo(controls.target) > 330 || flight) flyTo(resolve('overview'), { ms: 700 }); return; } if (!flight) flyTo(nhinBia(xem, bia.soi && controls.getDistance() < 2.4 ? bia.soi[1] : -1), { ms: 500, xong: khoa }); },
});
const dao = makeDao({ camera, controls, flyTo, dung: () => { if (!flight?.xong) flight = null; }, toanCanh: () => resolve('overview'), cao, troi, batSan: tuBay });
const tay = (f) => (...q) => { dao.nghi(); f(...q); }; // người xem tự điều khiển thì máy quay thôi tự dạo một lúc
const ui = makeUI({ camera, controls, canvas, go: tay(go), goNear: tay(goNear), troi, dao, tuBay, post, bia, tra, doiKhung: () => { if (xem >= 0) flyTo(nhinBia(xem, bia.soi && controls.getDistance() < 2.4 ? bia.soi[1] : -1), { ms: 600, xong: khoa }); } });

// đặt tâm chiếu vào giữa vùng trống, tránh bảng và mặt bằng
function tamNhin(dt) {
  const q = tra.vung(), nho = innerWidth <= 760, an = 'an' in document.body.dataset, x = (q.l + q.r - innerWidth) / 2, y = an ? 0 : tra.che === 'khoa' || (tra.che && nho) ? (q.t + q.b - innerHeight) / 2 : -Math.round(nho ? 78 : Math.min(70, innerHeight * 0.075)), k = calm || !dt ? 1 : 1 - Math.exp(-dt / 150);
  tam2.x += (x - tam2.x) * k; tam2.y += (y - tam2.y) * k; if (Math.abs(x - tam2.x) + Math.abs(y - tam2.y) < 0.3) Object.assign(tam2, { x, y });
  camera.setViewOffset(innerWidth, innerHeight, -tam2.x, -tam2.y, innerWidth, innerHeight);
}
// mặt cắt gần: tiến tới sát trước đầu rùa, nhưng không bao giờ cắt vào mặt sân
function matCat(d) {
  const f = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), q = tra.vung(), th = Math.atan((q.b - innerHeight / 2 - tam2.y) / f), g = Math.asin(THREE.MathUtils.clamp((camera.position.y - controls.target.y) / d, -1, 1)) + th;
  const san = g > 0.02 ? ((camera.position.y - 0.36) / Math.sin(g)) * Math.cos(th) * 0.97 : 1e4; return L(Math.max(0.4, d * 0.04), Math.max(0.3, Math.min(d - 1.75, san)), cat);
}

// ------------------------------------------------------------------ độ phân giải tự điều chỉnh theo sức máy
const STEPS = [0.6, 0.75, 0.9, 1, 1.25, 1.5, 2], top = () => Math.max(3, STEPS.findLastIndex((s) => s <= devicePixelRatio + 0.01));
const res = { i: Math.min(4, top()), cap: 9, auto: true, n: 0, sum: 0, hold: 30 };
function resize() { renderer.setPixelRatio(res.fixed ?? STEPS[res.i]); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; tamNhin(0); }
const quality = (r) => { res.auto = false; res.fixed = r; resize(); };
function adapt(dt) {
  if (!res.auto || dt > 250) return; if (res.hold-- > 0) return;
  res.sum += dt; if (++res.n < 45) return;
  const avg = res.sum / res.n, up = Math.min(top(), res.cap); res.n = res.sum = 0;
  if (avg > 21.5 && res.i > 0) { res.cap = --res.i; res.hold = 20; resize(); } else if (avg < 17.6 && res.i < up) { res.i++; res.hold = 20; resize(); }
}
addEventListener('resize', () => { const was = camera.aspect < 1; resize(); if (xem >= 0) { if (!flight) { dat(nhinBia(xem)); khoa(); } } else if (was !== camera.aspect < 1 && camera.position.distanceTo(controls.target) > 330) setView('overview'); });
resize(); setView('overview');

// ------------------------------------------------------------------ vòng lặp
const HO = PONDS, lim = { x: [X(BASE.u0), X(BASE.u1)], z: [Z(BASE.v1), Z(BASE.v0)] }, before = new THREE.Vector3();
let last = performance.now(), still = last, odd = 0, stats = {}, guong = WATER_Y;
let truoc = last;
function frame(now = performance.now()) {
  const dt = Math.min(100, now - truoc); truoc = now;
  dao.buoc(now, dt, !!flight, xem >= 0 || (!!tra.che && !('an' in document.body.dataset))); if (flight) step(now); controls.update(); tamNhin(dt);
  const t = controls.target, b = xem >= 0 && !flight ? CHO[xem] : null, K = (v, [a, z]) => THREE.MathUtils.clamp(v, a, z) - v, m = b && b.w / 2 + 0.3;
  const dx = K(t.x, b ? [b.p.x - 0.4, b.p.x + 0.4] : lim.x), dz = K(t.z, b ? [b.p.z - m, b.p.z + m] : lim.z), dy = K(t.y, b ? [b.y + 0.1, b.p.y + b.h] : [-3, 14]);
  if (dx || dz || dy) { t.x += dx; t.z += dz; t.y += dy; camera.position.x += dx; camera.position.z += dz; camera.position.y += dy; }
  const d = camera.position.distanceTo(t);
  // near/far bám theo khoảng cách để bộ đệm sâu không bị z-fighting khi nhìn xa
  if (xem >= 0 && !flight && d > controls.maxDistance - 0.05) tra.moDanhSach({ tapTrung: false, bay: false });
  if (xem < 0) controls.minDistance = flight ? 0.5 : Math.min(11, d); // đang bay hoặc vừa rời bia thì không đẩy máy ra đột ngột
  const dd = xem >= 0 ? nhinBia(xem).d : 1, mo = xem < 0 ? 0 : 1 - THREE.MathUtils.smoothstep(d, dd * 1.3 + 1, dd * 1.8 + 3); cat += (mo - cat) * (calm ? 1 : 1 - Math.exp(-dt / 140)); if (Math.abs(mo - cat) < 0.004) cat = mo;
  camera.near = matCat(d); camera.far = d + 1100; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  if (before.distanceToSquared(camera.position) > 1e-6) { still = now; before.copy(camera.position); }
  world.khachBia.forEach((g, j) => { const hien = !(xem >= 0 && cat > 0.45 && CHO[xem].p.x > 0 === !!j); if (g.visible !== hien) { g.visible = hien; renderer.shadowMap.needsUpdate = true; } }); // khách đứng trước dãy bia đang xem thì tạm ẩn
  if (bia.buoc(5, dt)) still = now; bia.hienKhi(d);
  shared.uTime.value = calm ? 0 : now / 1000;
  const giay = calm ? 0 : dt / 1000, phia = xem >= 0 && cat > 0.45 ? Math.sign(CHO[xem].p.x) : 0, expo = troi.buoc(camera, { dt: giay, focus: d, nhin: t, doc: xem >= 0 }); world.dan.buoc(giay, troi.p, light.sun.userData.dir, phia, calm);
  post.grade.expo.value = expo * (1 + (0.95 - 0.3 * Math.min(3.6, shared.uNight.value)) * cat);
  const sh = light.fit(t, d, camera.fov); world.update(camera, sh); if (sh) renderer.shadowMap.needsUpdate = true;
  // sân ướt thì soi gương ở mặt sân; đứng gần hồ thì soi ở mặt nước
  const uotSan = troi.p.uot > 0.02, muc = uotSan && !HO.some((h) => Math.abs(t.x - X(h.u)) < h.w / 2 + 7 && Math.abs(t.z - Z(h.v)) < h.d / 2 + 9) ? 0.06 : WATER_Y; guong = !uotSan || Math.abs(muc - guong) < 0.01 ? muc : guong + (muc - guong) * Math.min(1, dt / 350);
  renderer.info.reset(); world.reflect(renderer, scene, camera, guong, [troi.nhom]); post.render(scene, camera, d);
  stats = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  ui.update(d, !!flight);
}
renderer.setAnimationLoop((now) => {
  const dt = now - last; last = now;
  if (now - still > (calm ? 5000 : 20000) && dt < 25 && (odd ^= 1)) return; // không ai động vào và máy quay đứng yên lâu thì vẽ cách khung cho đỡ tốn máy
  if (now - still < 5000) adapt(dt);
  frame(now);
});

tra.theoDiaChi(true); frame(); ui.ready();
if (!calm && xem < 0) { const o = resolve('overview'); camera.position.sub(controls.target).multiplyScalar(1.22).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.32).add(controls.target); flyTo(o, { ms: 3200 }); if (tuBay) dao.moDau(7); }

window.__app = { THREE, dan: world.dan, renderer, scene, camera, controls, world, post, light, ui, troi, dao, cao, setView: tay(setView), setTime: (t) => { ui.time(t); troi.het(); }, setTroi: (k) => { troi.chon(k, 0); troi.het(); }, go: tay(go), goNear: tay(goNear), resolve, quality, VIEWS, frame, tra, bia, CHO, nhinBia, stats: () => stats, get xem() { return xem; }, get bay() { return !!flight; }, get cat() { return cat; }, ready: true };
