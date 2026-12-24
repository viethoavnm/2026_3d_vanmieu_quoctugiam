// Ánh sáng: vòm trời mềm làm môi trường, một nguồn nắng/trăng đổ bóng, bản đồ ánh đèn cho cảnh đêm.
import * as THREE from 'three';
import { shared, nen } from './materials.js';
import { X, Z, BASE, SAN } from './layout.js';

export function makeLighting(renderer, scene) {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 top, mid, low; void main(){ float y = normalize(d).y; vec3 c = y > 0. ? mix(mid, top, pow(y, .55)) : mix(mid, low, pow(-y, .35)); gl_FragColor = vec4(c, 1.); }',
  }));
  const envScene = new THREE.Scene(); envScene.add(dome);
  const pmrem = new THREE.PMREMGenerator(renderer);

  const sun = new THREE.DirectionalLight('#fff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);

  // p: trạng thái trời đã pha (thoitiet.js). Vòm trời làm môi trường chỉ dựng lại khi màu đổi, và không quá tám lần mỗi giây.
  let rt = null, khoa = '', luc = -1e9; const huong = new THREE.Vector3(); sun.userData.dir = new THREE.Vector3(0, 1, 0);
  function dat(p, gap = false) {
    const k = [p.top, p.mid, p.low].map((c) => c.getHexString()).join(), t = performance.now();
    if (k !== khoa && (gap || !rt || t - luc > 125)) { khoa = k; luc = t; u.top.value.copy(p.top); u.mid.value.copy(p.mid); u.low.value.copy(p.low); const cu = rt; rt = pmrem.fromScene(envScene, 0.02); cu?.dispose(); scene.environment = rt.texture; }
    scene.environmentIntensity = p.env; shared.uNight.value = p.lamp; huong.fromArray(p.dir).normalize(); if (huong.distanceToSquared(sun.userData.dir) > 1e-7) { sun.userData.dir.copy(huong); last.x = 1e9; }
  }

  // Khung bóng ôm vùng đang nhìn: gần thì nét, xa thì phủ cả sa bàn và khu phố quanh đó. Trả về true nếu cần vẽ lại bóng.
  const last = new THREE.Vector4(1e9, 0, 0, 0), c = new THREE.Vector3();
  function fit(target, dist, fov) {
    const r = Math.min(290, Math.max(26, dist * Math.tan((fov * Math.PI) / 360) * 2.4));
    if (r > 150) c.set(-1, 0, 1); else c.copy(target).setY(0);
    if (Math.hypot(c.x - last.x, c.z - last.z) < r * 0.16 && Math.abs(r / last.w - 1) < 0.14) return false;
    last.set(c.x, 0, c.z, r);
    const t = (2 * r) / sun.shadow.mapSize.x, d = sun.userData.dir;
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 330);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 620 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00012 - t * 0.0012; sun.shadow.normalBias = 0.02 + t * 1.1;
    return true;
  }
  return { dat, fit, sun };
}

// Cộng dồn mọi ngọn đèn vào một tấm bản đồ trên mặt bằng (4 điểm ảnh mỗi mét)
export function bakeLamps(lights) {
  const q = 3, x0 = X(BASE.u0) - 4, z0 = Z(BASE.v1) - 4, w = BASE.u1 - BASE.u0 + 8, d = BASE.v1 - BASE.v0 + 8, W = Math.round(w * q), H = Math.round(d * q), a = new Float32Array(W * H * 4), reach = 11;
  for (const { p, power, red } of lights) {
    const cx = (p.x - x0) * q, cz = (p.z - z0) * q, r = reach * q;
    for (let j = Math.max(1, Math.floor(cz - r)); j < Math.min(H - 1, cz + r); j++) for (let i = Math.max(1, Math.floor(cx - r)); i < Math.min(W - 1, cx + r); i++) { // hàng ngoài cùng để 0 cho đất ngoài bản đồ khỏi sáng lây
      const dx = (i + 0.5 - cx) / q, dz = (j + 0.5 - cz) / q, s = dx * dx + dz * dz, f = 1 - s / (reach * reach); if (f <= 0) continue;
      const I = (power * f * f) / (1.1 + s * 0.42), l = Math.sqrt(s) + 0.25, o = (j * W + i) * 4;
      a[o] -= (dx / l) * I; a[o + 1] -= (dz / l) * I; a[o + (red ? 3 : 2)] += I;
    }
  }
  const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(Math.max(-60, Math.min(60, a[i])));
  const t = new THREE.DataTexture(h, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  shared.uLampMap.value = t; shared.uLampBox.value.set(x0, z0, w, d);
}

// Nền khu phố: mặt phẳng tan dần vào màu nền, khoét chỗ khu dựng chi tiết để hồ và mặt đường nằm thấp hơn vẫn lộ ra
export function makeStage(scene) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.7 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBg = nen;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform vec3 uBg;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uBg, smoothstep(0.0, 1.0, (length(vS * vec2(1.0, 0.62)) - 90.0) / 330.0));\n#include <opaque_fragment>');
  };
  const h = new THREE.Shape().absarc(0, 0, 1400, 0, Math.PI * 2), [x0, x1, y0, y1] = [X(BASE.u0), X(BASE.u1), -Z(BASE.v0), -Z(BASE.v1)]; h.holes.push(new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map((p) => new THREE.Vector2(...p))));
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(h, 32), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.y = SAN; mesh.receiveShadow = true; scene.add(mesh);
  return (mau) => { nen.value.set(mau); mat.color.set(mau); (scene.background ??= new THREE.Color()).copy(nen.value); };
}
