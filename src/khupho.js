// Phối cảnh khu phố quanh di tích, cùng một mặt phẳng: khối nhà xám, đường và Hồ Văn là mảng phẳng, vườn trải cỏ.
// Dữ liệu do scripts/khu-pho.mjs dựng từ OpenStreetMap; mọi thứ gộp vào một mesh.
import * as THREE from 'three';
import { X, Z, BASE, SAN } from './layout.js';
import { rng } from './kit.js';
import { nen, shared } from './materials.js';

export const uDen = { value: 0 }; // phố lên đèn: 0 tắt, 1 đêm khuya
import DU from './data/khupho.json';

const xam = (v) => new THREE.Color(v, v * 0.995, v * 0.98);
const giai = (a) => { const p = []; let u = 0, v = 0; for (let i = 0; i < a.length; i += 2) p.push(new THREE.Vector2(X((u += a[i]) / 10), Z((v += a[i + 1]) / 10))); return p; };

// phần của tam giác p nằm ngoài khu dựng chi tiết
const cat = (p, k, m, d) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], s = (a[k] - m) * d, t = (b[k] - m) * d, q = s >= 0 ? [a] : []; return s >= 0 === t >= 0 ? q : [...q, a.clone().lerp(b, s / (s - t))]; });
const [X0, X1, Z0, Z1] = [X(BASE.u0), X(BASE.u1), Z(BASE.v1), Z(BASE.v0)], ngoai = (p) => { const g = cat(cat(p, 'x', X0, 1), 'x', X1, -1); return [cat(p, 'x', X0, -1), cat(p, 'x', X1, 1), cat(g, 'y', Z0, -1), cat(g, 'y', Z1, 1)].filter((q) => q.length > 2); };
// đa giác phẳng thành các tam giác ngửa lên trời, đã bỏ phần lấn vào khu dựng chi tiết
const lat = (p) => THREE.ShapeUtils.triangulateShape(p, []).flatMap((f) => { const [a, b, c] = f.map((i) => p[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0; return ngoai(up ? [a, b, c] : [a, c, b]).flatMap((q) => q.slice(2).flatMap((d, i) => [q[0], q[i + 1], d])); });
// hai khu vườn sát di tích, để site.js trải cỏ
export function vuon(y) {
  const p = DU.vuon.flatMap((a) => lat(giai(a))), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((q) => [q.x, y, q.y]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [0, 1, 0]), 3)); return g;
}

function hinh() {
  const pos = [], nor = [], col = [], tam = [], R = rng(1804);
  let T = [0, 0, 0], C;
  const dinh = (x, y, z, n) => { pos.push(x, y, z); nor.push(...n); col.push(C.r, C.g, C.b); tam.push(...T); };
  const UP = [0, 1, 0], mat = (p, y) => { for (const q of lat(p)) dinh(q.x, y, q.y, UP); };
  const dai = (p, w, y) => { // dải đường, nối tròn ở khúc gấp
    for (let i = 0; i < p.length; i++) {
      if (w > 5 || (i && i < p.length - 1)) mat(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(p[i].x + Math.cos(k * 0.6283) * w / 2, p[i].y + Math.sin(k * 0.6283) * w / 2)), y);
      if (!i) continue; const a = p[i - 1], b = p[i], n = new THREE.Vector2(a.y - b.y, b.x - a.x).setLength(w / 2);
      mat([a.clone().add(n), b.clone().add(n), b.clone().sub(n), a.clone().sub(n)], y);
    }
  };
  C = xam(0.2); for (const [w, ...a] of DU.duong) dai(giai(a), w / 10, SAN + 0.1);
  C = new THREE.Color(0.115, 0.135, 0.145); for (const a of DU.ho) mat(giai(a), SAN + 0.15);
  for (const [h10, ...a] of DU.nha) {
    const p = giai(a), h = h10 / 10, y = SAN + h, b = new THREE.Box2().setFromPoints(p); T = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, h];
    const v = 0.27 + R() * 0.08, tren = xam(v * 0.78), chan = xam(v * 0.46); C = xam(v); mat(p, y); // tường sậm hơn mái, tối dần xuống chân
    const s = THREE.ShapeUtils.area(p) > 0 ? 1 : -1;
    for (let i = 0; i < p.length; i++) {
      const [q, r] = s > 0 ? [p[(i + 1) % p.length], p[i]] : [p[i], p[(i + 1) % p.length]], l = q.distanceTo(r); if (l < 0.05) continue;
      const n = [(q.y - r.y) / l, 0, (r.x - q.x) / l]; for (const [e, t] of [[q, SAN], [r, SAN], [r, y], [q, SAN], [r, y], [q, y]]) { C = t === y ? tren : chan; dinh(e.x, t, e.y, n); }
    }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col], ['aTam', tam]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return g;
}

// Nhà đứng giữa máy quay và di tích thì hạ xuống dưới đường nhìn tới mép đường; càng ra xa càng tan vào màu nền.
function vatLieu() {
  const f = (x) => x.toFixed(2), lo = `vec2(${f(X0)}, ${f(Z0)})`, hi = `vec2(${f(X1)}, ${f(Z1)})`, m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNen = nen; s.uniforms.uNight = shared.uNight; s.uniforms.uDen = uDen;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTam; varying vec2 vKP; varying vec4 vKN;').replace('#include <project_vertex>', `vKP = transformed.xz; vec3 nguyen = transformed; vKN = vec4(normal.x, normal.z, transformed.y - ${f(SAN)}, fract(aTam.x * 0.37 + aTam.y * 0.61));
      if (aTam.z > 0.0) {
        vec3 c = cameraPosition; vec2 e = aTam.xy - c.xz; e += vec2(e.x < 0.0 ? -1e-3 : 1e-3, e.y < 0.0 ? -1e-3 : 1e-3);
        vec2 p = (${lo} - c.xz) / e, q = (${hi} - c.xz) / e, n = min(p, q), x = max(p, q); float a = max(n.x, n.y), b = min(x.x, x.y), l = length(e), h = aTam.z;
        if (a > 1.0) h = mix(h, min(h, c.y - c.y / a - ${f(SAN)}), smoothstep(0.0, 45.0, (b - a) * l));
        h = max(0.5, min(h, c.y - 3.0 + max(0.0, l - 14.0) * 0.8 - ${f(SAN)}));
        transformed.y = ${f(SAN)} + (transformed.y - ${f(SAN)}) * min(1.0, h / aTam.z);
      }
      #include <project_vertex>
      transformed = nguyen; // bóng đổ vẫn tính theo chiều cao gốc`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKP; varying vec4 vKN; uniform vec3 uNen; uniform float uNight, uDen;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.13 * uNight; // lên đèn thì phố tối đi, nhường sáng cho di tích').replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * uNen * 0.55;
      if (uDen > 0.001 && dot(vKN.xy, vKN.xy) > 0.5) {
        vec2 o = vec2(dot(vKP, vec2(-vKN.y, vKN.x)) / 2.1, vKN.z / 3.4), c = floor(o), t = abs(fract(o) - vec2(0.5, 0.55)), w = fwidth(o); float a = fract(sin(dot(c, vec2(12.98, 78.23)) + vKN.w * 91.7) * 43758.55), b = fract(a * 57.3);
        float m = mix(smoothstep(0.3 + w.x, 0.3 - w.x, t.x) * smoothstep(0.27 + w.y, 0.27 - w.y, t.y), 0.3, smoothstep(0.4, 1.0, max(w.x, w.y)));
        outgoingLight += uDen * m * step(0.66, a) * mix(vec3(1.0, 0.55, 0.22), vec3(0.95, 0.85, 0.62), b * b) * (0.35 + b);
      }
      outgoingLight = mix(outgoingLight, uNen, smoothstep(50.0, 225.0, length(max(max(${lo} - vKP, vKP - ${hi}), 0.0))));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'khupho';
  return m;
}

export function khuPho() {
  const mesh = new THREE.Mesh(hinh(), vatLieu()); mesh.name = 'khu phố'; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
