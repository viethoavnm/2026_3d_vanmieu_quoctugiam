// Lắp toàn bộ sa bàn và quản lý mức chi tiết theo khoảng cách máy quay.
import * as THREE from 'three';
import { X, Z, B, STELE_HOUSES, STELE_PAVILIONS, PILLARS } from './layout.js';
import { makeMaterials, shared } from './materials.js';
import * as H from './buildings.js';
import { ground, walls } from './site.js';
import { makeWater } from './water.js';
import { people } from './people.js';
import { street } from './street.js';
import { bakeLamps } from './lighting.js';
import { siteProps, pots } from './props.js';
import { trees, garden } from './plants.js';
import { khuPho } from './khupho.js';
import { dongDan } from './dongdan.js';

const E = -Math.PI / 2, W = Math.PI / 2; // hướng mặt trước của dãy phía Đông (nhìn sang Tây) và dãy phía Tây

export function buildWorld() {
  const mats = makeMaterials(), root = new THREE.Group(), lod = [];
  const put = (k, p, ry = 0, y = 0, s = 1) => {
    const g = k.build(mats);
    g.position.set(X(p.u), y, Z(p.v)); g.rotation.y = ry; g.scale.setScalar(s);
    root.add(g); lod.push(g);
    if (k.truoc) { g.userData.truoc = k.truoc.build(mats); g.add(g.userData.truoc); }
    return g;
  };
  root.add(ground().build(mats));
  for (const k of [walls(), siteProps(), pots()]) { const g = k.build(mats); root.add(g); lod.push(g); }
  const water = makeWater(), life = new THREE.Group();
  const wood = trees(mats);
  const { zones, dung } = people(), khach = zones.map((k) => k.build(mats)), khachBia = khach.slice(6), dan = dongDan(mats, dung); life.add(...khach, street().build(mats), dan.nhom);
  const pho = khuPho();
  root.add(wood, garden(mats), life, water.mesh, pho);

  put(H.tuTru(mats, PILLARS.map((p) => ({ x: p.u + 0.7, z: 0, h: p.h, big: p.big }))), { u: -0.7, v: -26.5 });
  put(H.vanMieuMon(mats), B.vanMieuMon);
  put(H.sideGate(mats), B.taMon); put(H.sideGate(mats), B.huuMon);
  put(H.daiTrungMon(mats), B.daiTrungMon);
  for (const [b, text] of [[B.thanhDuc, 'thanhDuc'], [B.datTai, 'datTai']]) put(H.archGate(mats, { w: 2.3, h: 3.1, d: 0.9, aw: 1.25, ah: 2.45, top: 'cuonThu', door: false, text }), b);
  put(H.khueVanCac(mats), B.khueVanCac);
  for (const [b, text] of [[B.biVan, 'biVan'], [B.sucVan, 'sucVan']]) put(H.archGate(mats, { top: 'cuon', text }), b);
  // 82 bia: tám nhà mỗi nhà 10 tấm, hai đình mỗi đình một tấm
  const nhaBia = STELE_HOUSES.map((s, i) => put(H.steleHouse(mats, s.d, i), s, s.side > 0 ? E : W));
  STELE_PAVILIONS.forEach((s, i) => put(H.stelePavilion(mats, i), s, s.side > 0 ? E : W));
  put(H.daiThanhMon(mats), B.daiThanhMon);
  for (const b of [B.kimThanh, B.ngocChan]) put(H.archGate(mats, { w: 2.8, h: 2.9, d: 1.0, aw: 1.4, ah: 2.35, top: 'mai', key: 'stuccoOld' }), b);
  put(H.sideHall(mats, B.dongVu.d, 1), B.dongVu, E); put(H.sideHall(mats, B.tayVu.d, 2), B.tayVu, W);
  put(H.daiBai(mats), B.daiBai); put(H.phuongDinh(mats), B.phuongDinh); put(H.thuongDien(mats), B.thuongDien);
  put(H.thaiHocMon(mats), B.cuaThaiHoc);
  for (const b of [B.cuaDong, B.cuaTay]) put(H.archGate(mats, { w: 2.8, h: 2.9, d: 1.0, aw: 1.4, ah: 2.35, top: 'mai', key: 'stuccoOld' }), b);
  put(H.taVu(mats, 1), B.taVu, E); put(H.taVu(mats, 2), B.huuVu, W);
  put(H.tienDuong(mats), B.tienDuong); put(H.ongMuong(mats), { u: B.ongMuong.u, v: 274.6 }); put(H.hauDuong(mats), B.hauDuong);
  put(H.tower(mats, 'lauChuong'), B.lauChuong); put(H.tower(mats, 'lauTrong'), B.lauTrong);
  put(H.utility(mats, B.nhaTay.w, B.nhaTay.d, 1), B.nhaTay, W); put(H.utility(mats, B.phuTay.w, B.phuTay.d, 2), B.phuTay, W);
  put(H.utility(mats, B.phuDong2.w, B.phuDong2.d, 3), B.phuDong2, E); put(H.utility(mats, B.phuDong1.w, B.phuDong1.d, 4), B.phuDong1, E);
  put(H.haMa(mats), { u: -24, v: -29.4 }); put(H.haMa(mats), { u: 24, v: -29.4 });

  root.updateMatrixWorld(true);
  const lamps = []; root.traverse((g) => { for (const l of g.userData.lights ?? []) lamps.push({ ...l, p: l.p.clone().applyMatrix4(g.matrixWorld) }); });
  bakeLamps(lamps);
  // đèn trên cao: [u, cao, v, tầm sáng]
  [[0.2, 7.4, 111.1, 9], [0, 6.3, 0, 8], [-27.1, 3.4, 274.4, 9], [23.2, 3.4, 274.6, 9], [-9.5, 11.2, 276, 12], [5.5, 11.2, 276, 12]].forEach(([u, y, v, r], i) => shared.uHigh.value[i].set(X(u), y, Z(v), r));
  const box = new THREE.Box3();
  for (const g of lod) { box.setFromObject(g); g.userData.bounds = box.clone(); }
  const seen = new THREE.Vector3(1e9, 0, 0), look = new THREE.Quaternion(); let whole = true;
  // shadows = true ở khung hình sẽ vẽ lại bản đồ bóng
  const update = (cam, shadows) => {
    if (shadows || whole || seen.distanceToSquared(cam.position) > 0.25 || Math.abs(look.dot(cam.quaternion)) < 0.99999) { wood.userData.update(cam, shadows); seen.copy(cam.position); look.copy(cam.quaternion); whole = shadows; }
    for (const g of lod) {
      const d = g.userData.bounds.distanceToPoint(cam.position) * Math.tan((cam.fov * Math.PI) / 360) * 4;
      for (const m of g.children) if (m.userData.tile) m.visible = d < 118; else if (m.userData.detail) m.visible = d < 96;
    }
  };
  // Khi soi gương xuống nước: dùng mái nhẹ thay cho từng viên ngói, bỏ chi tiết nhỏ và khu phố
  const reflect = (renderer, scene, cam, cao, an = []) => {
    const off = [pho, ...an]; for (const g of lod) for (const m of g.children) if ((m.userData.tile || m.userData.detail) && m.visible) off.push(m);
    return water.render(renderer, scene, cam, off, cao);
  };
  return { root, mats, update, reflect, water, life, nhaBia, khachBia, wood, pho, dan };
}
