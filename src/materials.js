// Bảng vật liệu dùng chung. Khoá ở đây chính là khoá truyền vào Kit.add/box/...
import * as THREE from 'three';
import { labelMaterial } from './labels.js';
import * as T from './textures.js';
import { tamXa } from './matbia.js';
import { X, Z, BASE, SAN, STELE_HOUSES, STELE_PAVILIONS } from './layout.js';

export const MAU_BIA = new THREE.Color(1.54, 1.44, 1.35); // bù ánh trời xanh dưới mái để mặt đá ra xám trung tính như ảnh chụp
export const shared = { uTime: { value: 0 }, uNight: { value: 0 }, uLampMap: { value: null }, uLampBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uHigh: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 1)) } };

// Thời tiết (thoitiet.js). uUot: độ ướt, uMua: độ mưa, uGio: sức gió (1 là lặng), uMai: bản đồ mái nhìn từ trên xuống, uGuong: ảnh soi gương dùng chung với mặt hồ
export const troi = { uUot: { value: 0 }, uMua: { value: 0 }, uGio: { value: 1 }, uMai: { value: null }, uMaiO: { value: new THREE.Vector4(0, 0, 1, 1) }, uGuong: { value: null }, uGuongM: { value: new THREE.Matrix4() }, uChan: { value: new THREE.Color() }, uDinh: { value: new THREE.Color() }, uTime: shared.uTime };
export const MAI_CAO = 40, MAI_SAU = 60; // máy chụp bản đồ mái đặt ở độ cao 40 m, nhìn sâu 60 m
export const GLSL_MAI = `uniform sampler2D uMai; uniform vec4 uMaiO;
  float maiCao(vec2 p){ vec2 q = (p - uMaiO.xy) / uMaiO.zw; return q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. ? ${SAN} : ${MAI_CAO}. - texture2D(uMai, vec2(q.x, 1. - q.y)).r * ${MAI_SAU}.; }`;
// vòng gợn do hạt mưa: hai lớp ô, mỗi ô một vòng loang ra rồi tắt
export const GLSL_GON = `float gh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec2 gon(vec2 p, float t){ vec2 g = vec2(0.); for (int i = 0; i < 3; i++) { vec2 q = p * (1.5 + float(i) * .8) + float(i) * 7.7, c = floor(q); float s = t * 1.5 + gh(c) * 9., k = fract(s), n = floor(s); vec2 d = q - c - .5 - .22 * (vec2(gh(c + n), gh(c - n * 1.7)) * 2. - 1.); float r = length(d) + 1e-4, w = (r - k * .3) * 30.; g += d / r * sin(w) * exp(-w * w * .16) * (1. - k) * (1. - k); } return g; }`;
export const nen = { value: new THREE.Color() }; // màu nền phòng chụp, đổi theo buổi
const uNz = { value: null }; // tấm nhiễu dùng chung

// Phong hoá theo toạ độ thế giới: loang màu, vệt nước đen chảy dọc tường, rêu chân tường và rêu mặt trên.
export function weather(mat, { vary = 0.12, streak = 0, foot = 0, top = 0, moss = '#5a6140' } = {}) {
  const u = { uW: { value: new THREE.Vector4(vary, streak, foot, top) }, uMoss: { value: new THREE.Color(moss) } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uNz });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpW = vec4(transformed, 1.0); vec3 wnW = objectNormal;
      #ifdef USE_INSTANCING
        wpW = instanceMatrix * wpW; wnW = mat3(instanceMatrix) * wnW;
      #endif
      vWP = (modelMatrix * wpW).xyz; vWN = mat3(modelMatrix) * wnW;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;\nuniform vec4 uW;\nuniform vec3 uMoss;\nuniform sampler2D uNz;`).replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 wn = normalize(vWN); float side = 1.0 - abs(wn.y);
        float a = texture2D(uNz, vWP.xz * 0.0208 + vWP.y * vec2(0.013, 0.021)).r, b = texture2D(uNz, vWP.zx * 0.119 + vWP.y * vec2(0.087, 0.061)).g, c = texture2D(uNz, vec2((vWP.x + vWP.z) * 0.1625, vWP.y * 0.01375)).b;
        diffuseColor.rgb *= 1.0 + uW.x * ((a - 0.5) * 1.6 + (b - 0.5));
        diffuseColor.rgb *= 1.0 - uW.y * smoothstep(0.5, 0.92, c) * side * smoothstep(0.15, 0.75, a + 0.2);
        float ft = exp(-max(vWP.y, 0.0) * 1.5) * side * (0.35 + b), up = smoothstep(0.3, 0.9, wn.y) * smoothstep(0.42, 0.74, a * 0.6 + b * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, uMoss * (0.55 + 0.8 * b), clamp(uW.z * ft + uW.w * up, 0.0, 0.92));
      }`);
  };
  mat.customProgramCacheKey = () => 'weather';
  return mat;
}

// lá cờ phất: biên độ tăng dần từ cán ra mép
function wave(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime; s.uniforms.uGio = troi.uGio;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uGio;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float q = fract(uv.x * 4.0 - 0.0001), ph = position.x * 0.7 + position.z * 0.9;
        transformed.z += sin(q * 6.0 - uTime * 3.2 + ph) * 0.16 * q; transformed.x += cos(q * 4.0 - uTime * 2.3 + ph) * 0.05 * q; transformed.y -= 0.12 * q * q;
        float gm = max(0.0, uGio - 1.0); transformed.z += (sin(q * 9.0 - uTime * 11.0 + ph) * 0.05 + sin(q * 5.0 - uTime * 7.3 + ph * 2.0) * 0.045) * q * min(gm, 4.0); transformed.y += 0.03 * q * min(gm, 4.0); }`);
  };
  mat.customProgramCacheKey = () => 'wave';
  return mat;
}

// Bầy: người đi bộ và xe gộp chung một khối, chỗ đứng của từng thành viên đọc từ tấm dữ liệu uBay [x, y, z, hướng | cỡ, nhịp chân, biên độ bước, độ hiện]. Đi xa ra phố thì tan dần.
export function bay(mat, o = false) {
  if (o) mat.userData.uO = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBay = bay.uBay; if (o) s.uniforms.uO = mat.userData.uO;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float so; uniform sampler2D uBay; varying float vBA; vec4 bA, bB; vec2 bR; ${o ? 'uniform float uO;' : ''} vec3 bXoay(vec3 p){ return vec3(p.x * bR.y + p.z * bR.x, p.y, p.z * bR.y - p.x * bR.x); }`)
      .replace('#include <beginnormal_vertex>', `bA = texelFetch(uBay, ivec2(int(so) * 2, 0), 0); bB = texelFetch(uBay, ivec2(int(so) * 2 + 1, 0), 0); bR = vec2(sin(bA.w), cos(bA.w));
      #include <beginnormal_vertex>
      objectNormal = bXoay(objectNormal);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o ? 'float ho = fract(sin(so * 12.9898) * 43758.5453) * 0.6; float mo = smoothstep(ho, ho + 0.4, uO); transformed.xz = vec2(0.05) + (transformed.xz - 0.05) * (0.06 + 0.94 * mo); transformed *= step(0.02, mo);'
        : `if (bB.z > 0.001) { float ben = clamp(transformed.x / 0.06, -1.0, 1.0), chan = max(0.0, 0.86 - transformed.y), tay = smoothstep(0.165, 0.2, abs(transformed.x)) * clamp((1.33 - transformed.y) / 0.56, 0.0, 1.0) * step(0.7, transformed.y), bw = sin(bB.y) * bB.z;
        transformed.z += bw * ben * (chan * 0.46 - tay * 0.2); transformed.y += max(0.0, cos(bB.y) * ben) * chan * 0.1 * bB.z + abs(cos(bB.y)) * 0.022 * bB.z; }`}
      transformed = bXoay(transformed * bB.x) + bA.xyz; vBA = bB.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBA;').replace('#include <clipping_planes_fragment>', `if (vBA < 0.99 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vBA) discard;
      #include <clipping_planes_fragment>`);
  };
  mat.customProgramCacheKey = () => `bầy${o ? 1 : 0}`;
  return mat;
}
bay.uBay = { value: null };

// Lá: pháp tuyến giữ hướng ra ngoài tán (không lật ở mặt sau), xuyên sáng nhẹ, và tan dần khi máy quay chui vào tán.
export const leafFade = { value: 9 };
function foliage(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime; s.uniforms.uFade = leafFade; s.uniforms.uGio = troi.uGio;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uGio;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = transformed; float ph = 0.0;
        #ifdef USE_INSTANCING
          ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
        #endif
        float k = 0.012 * clamp(o.y - 0.4, 0.0, 8.0);
        transformed.x += k * (sin(uTime * 1.1 + ph + o.z * 0.6) + 0.5 * sin(uTime * 2.7 + o.x * 2.1 + ph));
        transformed.z += k * (cos(uTime * 0.9 + ph + o.x * 0.7) + 0.5 * sin(uTime * 2.3 + o.z * 2.4));
        float gm = max(0.0, uGio - 1.0); if (gm > 0.0) { float dot1 = 0.6 + 0.4 * sin(uTime * 1.7 + ph) + 0.3 * sin(uTime * 3.9 + ph * 1.7); transformed.x += k * gm * (dot1 * 1.5 + 0.35 * sin(uTime * 8.0 + o.y * 3.0 + o.z * 2.0)); transformed.z += k * gm * (0.7 * sin(uTime * 2.6 + ph + o.y * 0.5) + 0.3 * sin(uTime * 9.0 + o.x * 3.0)); transformed.y += k * gm * 0.4 * sin(uTime * 6.1 + o.x * 2.6 + ph); } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 dx = dFdx(vMapUv) * vec2(1024.0, 512.0), dy = dFdy(vMapUv) * vec2(1024.0, 512.0);
        diffuseColor.a *= 1.0 + 0.22 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
        float fd = uFade * (1.0 + 2.2 * step(0.75, vMapUv.x) * step(vMapUv.y, 0.5)); diffuseColor.a *= smoothstep(fd * 0.45, fd, length(vViewPosition)); }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * 0.07 * pow(max(dot(normalize(vViewPosition), -directionalLights[0].direction), 0.0), 2.0) * vec3(1.1, 1.2, 0.5);
      #endif`);
  };
  mat.customProgramCacheKey = () => 'foliage';
  return mat;
}

// Ánh đèn ban đêm: một tấm bản đồ nhìn từ trên xuống chứa tổng sáng của mọi ngọn đèn (rg: hướng, b: đèn vàng, a: đèn lồng đỏ).
// vùng mái của mười nhà bia, hai bên giếng đối xứng qua trục: [tâm |x|, nửa rộng, tâm z, nửa dài]
const MAI = (() => { const B = [...STELE_HOUSES, ...STELE_PAVILIONS], a = (f) => [Math.min(...B.map((b) => f(b)[0])), Math.max(...B.map((b) => f(b)[1]))], x = a((b) => [Math.abs(X(b.u)) - b.w / 2, Math.abs(X(b.u)) + b.w / 2]), z = a((b) => [Z(b.v) - b.d / 2, Z(b.v) + b.d / 2]); return [(x[0] + x[1]) / 2, (x[1] - x[0]) / 2 + 1, (z[0] + z[1]) / 2, (z[1] - z[0]) / 2 + 1].map((q) => q.toFixed(2)); })();
export function lampLit(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '';
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r);
    s.uniforms.uNight = shared.uNight; s.uniforms.uLampMap = shared.uLampMap; s.uniforms.uLampBox = shared.uLampBox; s.uniforms.uHigh = shared.uHigh;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 lq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lq = instanceMatrix * lq;
        #endif
        vLP = (modelMatrix * lq).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;\nuniform float uNight; uniform sampler2D uLampMap; uniform vec4 uLampBox; uniform vec4 uHigh[6];').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (uNight > 0.001) {
        vec4 lm = texture2D(uLampMap, (vLP.xz - uLampBox.xy) / uLampBox.zw); float li = lm.b + lm.a;
        vec3 ln = inverseTransformDirection(normal, viewMatrix), ld = normalize(vec3(lm.x, li * 0.75 * clamp(1.6 - vLP.y * 0.4, -1.0, 1.0), lm.y) + 1e-5);
        float ll = max(0.0, dot(ln, ld) * 0.72 + 0.28) * exp(-max(0.0, vLP.y - 3.2) * 0.55);
        if (abs(abs(vLP.x) - ${MAI[0]}) < ${MAI[1]} && abs(vLP.z - ${MAI[2]}) < ${MAI[3]}) ll *= 1.0 - 0.88 * smoothstep(2.95, 3.3, vLP.y) * smoothstep(-0.3, 0.3, ln.y); // đèn treo dưới mái nhà bia không soi lên mặt ngói
        reflectedLight.directDiffuse += diffuseColor.rgb * uNight * ll * (lm.b * vec3(1.0, 0.62, 0.28) + lm.a * vec3(1.0, 0.3, 0.12));
        for (int i = 0; i < 6; i++) { vec3 hd = uHigh[i].xyz - vLP; float h2 = dot(hd, hd), hr = uHigh[i].w * uHigh[i].w; if (h2 < hr) { float hf = 1.0 - h2 / hr; reflectedLight.directDiffuse += diffuseColor.rgb * uNight * vec3(1.0, 0.6, 0.27) * (0.3 + 0.7 * max(0.0, dot(ln, hd) / sqrt(h2 + 0.01))) * hf * hf * 1.5 / (1.0 + h2 * 0.22); } }
      }`);
  };
  mat.customProgramCacheKey = () => `đèn${key}`;
  return mat;
}

// Ướt mưa: chỗ không có mái che thì sẫm lại và bắt ánh trời; mặt sân, mặt đường (vung) đọng vũng soi bóng cảnh thật.
export function uot(mat, vung = false) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '';
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); Object.assign(s.uniforms, troi, { uNzU: uNz });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uUot, uMua${s.fragmentShader.includes('uniform float uTime') ? '' : ', uTime'}; uniform sampler2D uGuong, uNzU; uniform mat4 uGuongM; uniform vec3 uChan, uDinh; ${GLSL_MAI} ${GLSL_GON} float uoN = 0.0, uoV = 0.0; vec3 uoW;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uUot > 0.001) {
        uoW = inverseTransformDirection(nonPerturbedNormal, viewMatrix); uoN = uUot * smoothstep(0.35, 0.05, maiCao(vLP.xz + uoW.xz * 0.5) - vLP.y);
        ${vung ? 'uoV = uoN * smoothstep(0.9, 0.99, uoW.y) * smoothstep(0.64 - 0.16 * uUot, 0.76 - 0.16 * uUot, texture2D(uNzU, vLP.xz * 0.043).r * 0.6 + texture2D(uNzU, vLP.zx * 0.017 + 0.3).g * 0.6 - 0.04);' : ''}
        float dam = uoN * (0.62 + 0.38 * smoothstep(-0.2, 0.6, uoW.y)); diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.18)) * 0.62, dam);
      }`)
      .replace('#include <opaque_fragment>', `if (uoN > 0.001) {
        vec3 uv3 = normalize(vLP - cameraPosition), un = normalize(mix(inverseTransformDirection(normal, viewMatrix), uoW, 0.35 + 0.65 * uoV)); float uc = clamp(-dot(uv3, un), 0.0, 1.0), ur = reflect(uv3, un).y;
        vec3 ut = mix(uChan, uDinh, sqrt(clamp(ur, 0.0, 1.0)));
        ${vung ? `vec4 uq = uGuongM * vec4(vLP, 1.0); float ux = 1.0 / (1.0 + dot(vLP - cameraPosition, vLP - cameraPosition) * 0.0012); vec2 ug = gon(vLP.xz, uTime) * uMua; vec4 us = texture2D(uGuong, uq.xy / uq.w + ug * 0.012 * ux + (texture2D(uNzU, vLP.xz * 0.9).rg - 0.5) * 0.02 * (1.0 - uoV)); ut = us.rgb + ut * (1.0 - us.a) + abs(ug.x + ug.y) * 0.12 * ux * uChan;
        float uf = mix(0.06 + 0.5 * pow(1.0 - uc, 4.0), 0.14 + 0.86 * pow(1.0 - uc, 3.0), uoV) * uoN;` : `float uf = (0.03 + 0.42 * pow(1.0 - uc, 4.0)) * uoN * smoothstep(-0.1, 0.35, uoW.y)${key.includes('foliage') ? ' * 0.3' : ''};`}
        outgoingLight = mix(outgoingLight, ut, clamp(uf, 0.0, 1.0)); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `ướt${vung ? 2 : 1}${key}`;
  return mat;
}

// Ngả dần sang màu xám của khu phố (khupho.js) theo quãng cách phần chi tiết; xam = 0 thì ngả sang màu nền
export function phai(mat, xam, gan, xa) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '', mau = xam ? `vec3(${xam}, ${(xam * 0.995).toFixed(4)}, ${(xam * 0.98).toFixed(4)})` : 'uNenP';
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); s.uniforms.uNenP = nen;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uNenP; float phD = 0.0, phT = 0.0;').replace('#include <lights_lambert_fragment>', `phD = length(max(max(vec2(${X(BASE.u0).toFixed(2)}, ${Z(BASE.v1).toFixed(2)}) - vLP.xz, vLP.xz - vec2(${X(BASE.u1).toFixed(2)}, ${Z(BASE.v0).toFixed(2)})), 0.0));
      if (phD > 0.0) { phT = smoothstep(${gan.toFixed(1)}, ${xa.toFixed(1)}, phD); diffuseColor.rgb = mix(diffuseColor.rgb, ${mau}${xam ? ' * (1.0 - 0.13 * uNight)' : ''}, phT); normal = normalize(mix(normal, nonPerturbedNormal, phT)); uoN *= 1.0 - phT; uoV *= 1.0 - phT; }
      #include <lights_lambert_fragment>`).replace('#include <opaque_fragment>', `if (phD > 0.0) { ${xam ? `outgoingLight += ${mau} * uNenP * 0.55 * phT;` : ''} outgoingLight = mix(outgoingLight, uNenP, smoothstep(50.0, 225.0, phD)); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `phai${xam}${key}`;
  return mat;
}

export function makeMaterials() {
  uNz.value = T.nhieu();
  // mặt mờ (nhám ≥ 0,8) không có phản quang đáng kể nên dùng Lambert cho nhẹ
  const m = (color, roughness = 0.88, tex = null, extra = {}) => roughness >= 0.8 && !extra.metalness
    ? new THREE.MeshLambertMaterial({ color, vertexColors: true, ...(tex ?? {}), ...extra })
    : new THREE.MeshStandardMaterial({ color, roughness, vertexColors: true, ...(tex ?? {}), ...extra });
  const n = (s) => ({ normalScale: new THREE.Vector2(s, s) });
  const vua = T.vua(), da = T.da(), go = T.go(), vo = T.gachVo(), moi = T.gachMoi(), bt = T.gachBatTrang(), xam = T.datXam(), noi = T.chamNoi(), may = T.vanMay();
  const lac = { normalMap: go.normalMap };
  const mats = {
    // vữa, đá
    stucco: weather(m('#e2ded5', 0.92, vua), { vary: 0.1, streak: 0.42, foot: 0.4 }),
    stuccoOld: weather(m('#c6c1b6', 0.95, vua), { vary: 0.26, streak: 0.78, foot: 0.6, top: 0.25, moss: '#4d4f3f' }),
    ridge: weather(m('#bcb7ab', 0.94, vua), { vary: 0.24, streak: 0.55, top: 0.22, moss: '#55564a' }),
    ridgeWhite: weather(m('#dcd9d0', 0.92, vua), { vary: 0.14, streak: 0.4, top: 0.1, moss: '#6b6a58' }),
    coping: weather(m('#989384', 0.96, vua), { vary: 0.25, streak: 0.5, top: 0.8, moss: '#66703f' }),
    stone: weather(m('#b7b2a7', 0.9, da), { vary: 0.16, streak: 0.25, foot: 0.3, top: 0.08 }),
    stoneWet: weather(m('#7c7565', 0.8, da), { vary: 0.3, streak: 0.5, foot: 0.3, top: 0.4, moss: '#4f5a34' }),
    stele: weather(m('#98948c', 0.82, da), { vary: 0.14, streak: 0.2, top: 0.06 }),
    rua: weather(m(new THREE.Color(0.5, 0.405, 0.32), 0.86, T.daDeo()), { vary: 0.14, streak: 0.1, top: 0.03 }), bia: weather(m(MAU_BIA, 0.86, { map: tamXa(innerWidth < 760) }), { vary: 0.05, streak: 0.1 }),
    carved: weather(m('#e4e1d8', 0.9, noi, n(1.5)), { vary: 0.1, streak: 0.35 }),
    carvedOld: weather(m('#c2bcb0', 0.92, may, n(1.5)), { vary: 0.2, streak: 0.6 }),
    // gạch
    brickOld: weather(m('#f2e6dc', 0.95, vo, n(1.2)), { vary: 0.24, streak: 0.5, foot: 0.45, moss: '#474c36' }),
    brickNew: weather(m('#f6ece0', 0.93, moi), { vary: 0.1, streak: 0.12, foot: 0.12 }),
    pave: weather(m('#efe0d4', 0.86, bt), { vary: 0.2, top: 0.16, moss: '#6f6a55' }),
    paveIn: weather(m('#c9b8aa', 0.82, bt), { vary: 0.14 }),
    paveGray: weather(m('#d6cfc3', 0.9, xam), { vary: 0.14, top: 0.1, moss: '#77745f' }),
    // gỗ, sơn, kim loại
    woodRed: weather(m('#96211a', 0.42, lac, n(0.35)), { vary: 0.14, streak: 0.18 }),
    woodSon: weather(m('#6a2118', 0.5, lac, n(0.45)), { vary: 0.22, streak: 0.3 }),
    woodDark: weather(m('#4a2a1c', 0.6, go, n(0.6)), { vary: 0.1 }),
    woodBrown: weather(m('#8d5d3f', 0.66, go, n(0.8)), { vary: 0.18, streak: 0.2 }),
    black: m('#1f1a17', 0.45), dark: m('#130e0b', 1),
    gold: m('#d8a53f', 0.34, null, { metalness: 0.8 }), bronze: weather(m('#5d6250', 0.42, null, { metalness: 0.65 }), { vary: 0.3, streak: 0.3, moss: '#5f8a72', top: 0.2 }),
    iron: m('#8a2d22', 0.55, null, { metalness: 0.15 }), carve: weather(m('#b9ac97', 0.7), { vary: 0.2 }),
    green: m('#3f7a5c', 0.3), skin: m('#d6b27a', 0.7), pot: weather(m('#5d3a2a', 0.45), { vary: 0.2 }),
    // mái
    tileBase: weather(m(new THREE.Color(0.94, 1.04, 1.1), 0.92, T.ngoi(), { side: THREE.DoubleSide, ...n(1.2) }), { vary: 0.2, top: 0.05 }),
    tile: weather(m(new THREE.Color(0.94, 1.04, 1.1), 0.86), { vary: 0.22, top: 0.12, moss: '#5c5b3c' }),
    // đất, đường
    grass: weather(new THREE.MeshLambertMaterial({ vertexColors: true, ...T.co(), ...n(1.1), color: new THREE.Color(1.28, 1.2, 1.12) }), { vary: 0.34 }), asphalt: weather(m('#c9c7c4', 0.94, T.nhua()), { vary: 0.14 }),
    // cây
    leaf: foliage(new THREE.MeshLambertMaterial({ map: T.laCay(), color: new THREE.Color(1.0, 0.94, 1.2), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.45, alphaToCoverage: true })),
    bark: weather(m('#6e5c4b', 0.95, T.voCay(), n(1.4)), { vary: 0.3, top: 0.3, foot: 0.4, moss: '#5a6a35' }), barkPale: weather(m('#a39785', 0.92, T.voCay(), n(0.6)), { vary: 0.2, top: 0.1 }),
    hedge: weather(m('#5f8230', 0.85, T.thamLa(), n(1.3)), { vary: 0.22 }), lily: m('#5e8638', 0.42, null, { side: THREE.DoubleSide }), lotus: m('#ffffff', 0.6, null, { side: THREE.DoubleSide }),
    // người, xe, phố
    people: m('#ffffff', 0.85), paint: m('#ffffff', 0.28, null, { metalness: 0.1 }), glass: m('#1a2226', 0.12, null, { metalness: 0.3 }), ironDark: m('#23241f', 0.5, null, { metalness: 0.4 }), roadPaint: weather(m('#dcd9cf', 0.9), { vary: 0.35 }),
    peopleBay: bay(m('#ffffff', 0.85)), paintBay: bay(m('#ffffff', 0.28, null, { metalness: 0.1 })), glassBay: bay(m('#1a2226', 0.12, null, { metalness: 0.3 })), oBay: bay(m('#ffffff', 0.85, null, { side: THREE.DoubleSide }), true),
    // chữ, đèn, cờ
    label: labelMaterial(),
    lampGlass: m('#f6ead0', 0.4, null, { emissive: '#ffb45e', emissiveIntensity: 0 }), lantern: m('#c9281d', 0.5, null, { emissive: '#ff3a1c', emissiveIntensity: 0 }),
    flag: wave(m('#ffffff', 0.85, { map: T.coNguSac() }, { side: THREE.DoubleSide, alphaTest: 0.5 })),
  };
  for (const [k, m] of Object.entries(mats)) uot(lampLit(m), ['pave', 'paveGray', 'asphalt', 'stone', 'roadPaint'].includes(k));
  // ra khỏi phần chi tiết thì mặt đường, cỏ, vỉa hè ngả dần sang màu khu phố
  phai(mats.asphalt, 0.2, 3, 62); phai(mats.roadPaint, 0.34, 3, 62); phai(mats.grass, 0.27, 10, 95); phai(mats.paveGray, 0, 1, 26); phai(mats.stone, 0, 1, 26);
  return mats;
}
