// Máy quay tự dạo: khi không ai chạm vào, bay tới một góc ngẫu nhiên, lượn chậm quanh đó rồi đi tiếp. Chạm vào là nhường ngay, để yên một lúc mới dạo lại.
import * as THREE from 'three';
import { X, Z, BASE } from './layout.js';

// [u, v, cao, cách gần nhất, cách xa nhất]
const NEO = [[-0.7, -26.5, 3, 26, 58], [0, 0, 5, 32, 74], [-10, -30, 1.2, 24, 46], [12, -31, 1.2, 24, 46], [40, -37, 0, 42, 84], [-22, -39, 0, 34, 66], [0.9, 30, 1, 30, 60], [1.5, 63.2, 3.4, 26, 60], [0.9, 86, 1.4, 28, 60], [0.2, 111.1, 5, 26, 62], [1.2, 132.2, 0, 44, 96], [26, 134, 2, 32, 64], [-27, 134.6, 2, 32, 64],
  [-0.9, 158.8, 3.4, 30, 62], [0, 180, 1, 34, 78], [-0.2, 195, 4, 42, 84], [0, 221.8, 2.6, 30, 60], [-1, 242, 1, 36, 82], [-2, 268, 5, 46, 90], [-2, 284, 7, 52, 98], [44, 70, 0, 38, 80], [44, 176, 0, 38, 80], [44, 262, 0, 38, 80], [0, 40, 0, 130, 250], [0, 132, 0, 120, 250], [0, 230, 0, 130, 250]];
const ngau = (a, b) => a + Math.random() * (b - a), ME = Math.PI / 180, MEP = [X(BASE.u0) - 14, X(BASE.u1) + 14, Z(BASE.v1) - 14, Z(BASE.v0) + 14], CHO = 40000; // chờ 40 giây sau lần chạm cuối

export function makeDao({ camera, controls, flyTo, dung, toanCanh, cao, troi, batSan }) {
  let bat = batSan, nghi = performance.now() + 2000, luon = null, cu = [], dem = 0; const s = new THREE.Spherical(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const thoang = (v, r = 1.6) => v.y > Math.max(cao(v.x, v.z), cao(v.x + r, v.z), cao(v.x - r, v.z), cao(v.x, v.z + r), cao(v.x, v.z - r)) + 1.2;
  // từ chỗ đứng nhìn tới đích không bị nhà hay cây chắn (bỏ qua vài mét sát đích)
  const thayRo = (tu, den, bo) => { const d = tu.distanceTo(den), n = Math.ceil((d - bo) / 1.4); for (let i = 1; i <= n; i++) { q.lerpVectors(tu, den, (i * 1.4) / d); if (cao(q.x, q.z) > q.y + 0.2) return false; } return true; };
  const tai = (o, k, v) => v.setFromSpherical(s.set(o.r * (1 - o.lai * k), o.phi, o.theta + o.quet * k)).add(o.target);

  function chon() {
    const nang = troi.p.dir, vong = troi.kieu === 'tanh' && troi.p.cau > 0.3 && Math.random() < 0.7;
    // bốc điểm đến trước rồi mới tìm chỗ đứng, để nơi nhiều cây cũng được ghé như nơi trống
    for (let lan = 0, i = 0; lan < 900; lan++) {
      if (lan % 60 === 0) i = Math.floor(Math.random() * NEO.length); const [u, v, y, gan, xa] = NEO[i], lon = gan > 100; if (cu.includes(i) || (vong && lon)) { lan += 59; continue; } const o = { i, target: new THREE.Vector3(X(u), y, Z(v)), giay: ngau(10, 16) };
      o.r = ngau(gan, xa); o.theta = ngau(-Math.PI, Math.PI); o.phi = (90 - (lon ? ngau(20, 42) : Math.random() < 0.5 ? ngau(10, 22) : ngau(22, 40))) * ME;
      if (vong) { o.theta = Math.atan2(nang[0], nang[2]) + (Math.random() < 0.5 ? -1 : 1) * ngau(24, 38) * ME; o.phi = (90 - ngau(4, 9)) * ME; o.target.y += 3; } // cầu vồng nằm phía đối nắng: đứng thấp, quay lưng về nắng
      o.quet = (Math.random() < 0.5 ? -1 : 1) * ngau(1.1, 2) * o.giay * ME * (vong ? 0.4 : 1); o.lai = ngau(-0.05, 0.16);
      let duoc = true; for (let k = 0; k <= 1.001 && duoc; k += 0.125) { tai(o, k, p); duoc = (lon || (p.x > MEP[0] && p.x < MEP[1] && p.z > MEP[2] && p.z < MEP[3])) && thoang(p, 2.4) && thayRo(p, o.target, lon ? 40 : 9); } if (duoc) return o;
    }
    return null;
  }
  function di() {
    if (dem++ % 7 === 5) { const o = toanCanh(); s.setFromVector3(o.pos.sub(o.target)); luon = { t: 0, giay: 12, target: o.target, r: s.radius, phi: s.phi, theta: s.theta + ngau(-0.5, 0.5), quet: 0.22, lai: 0.04 }; }
    else { luon = chon(); if (!luon) { nghi = performance.now() + 4000; return; } luon.t = 0; cu.push(luon.i); if (cu.length > 6) cu.shift(); }
    const gap = controls.target.distanceTo(luon.target), g0 = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z), quay = Math.abs(Math.atan2(Math.sin(luon.theta - g0), Math.cos(luon.theta - g0))); flyTo({ target: luon.target.clone(), pos: tai(luon, 0, new THREE.Vector3()).clone(), fov: 28 }, { ms: 4200 + Math.min(3400, gap * 26) + quay * 1100 + Math.abs(Math.log(luon.r / controls.getDistance())) * 1300, thoang });
  }
  // Gọi mỗi khung hình trước khi cập nhật máy quay. ban: đang mở bảng bia
  function buoc(now, dt, bay, ban) {
    if (ban) nghi = Math.max(nghi, now + 6000); if (!bat || now < nghi) { luon = null; return; } if (bay) return;
    if (!luon) { di(); return; } luon.t += dt / 1000; if (luon.t > luon.giay) { di(); return; }
    // lượn: khởi đầu và kết thúc đều êm, tính theo vận tốc nên không giật khi khung hình chậm
    const k = Math.min(1, luon.t / 2, (luon.giay - luon.t) / 1.6), w = (k * dt) / 1000 / (luon.giay - 1.8); s.setFromVector3(p.copy(camera.position).sub(controls.target)); s.theta += luon.quet * w; s.radius *= 1 - luon.lai * w; camera.position.setFromSpherical(s).add(controls.target);
  }
  return {
    buoc, chon, tai, nghi(ms = CHO) { nghi = Math.max(nghi, performance.now() + ms); luon = null; },
    bat(v) { bat = v; luon = null; nghi = 0; if (!v) dung(); },
    moDau(giay) { nghi = 0; luon = { t: 0, giay, target: controls.target, quet: 0.12, lai: 0 }; }, // lượn quanh toàn cảnh trước khi lên đường
    get dang() { return bat && !!luon; }, get dich() { return luon; },
  };
}
