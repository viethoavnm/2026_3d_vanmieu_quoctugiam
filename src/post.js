// Hậu kỳ tự viết: khuất sáng khe kẽ (AO), nhoè tiêu cự kiểu ảnh chụp mô hình, quầng sáng, dựng màu phim.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = (fragmentShader, uniforms) => { for (const k in uniforms) uniforms[k] = { value: uniforms[k] }; const q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })); q.u = uniforms; return q; };
const HEAD = 'precision highp float; varying vec2 v; float ign(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; }\n';

// độ sâu tuyến tính ở nửa độ phân giải, dùng chung cho AO và lọc biên
const LIN = HEAD + 'uniform sampler2D tD; uniform vec2 nf; void main(){ float d = texture2D(tD, v).x; gl_FragColor = vec4(d >= 1. ? 1e5 : nf.x * nf.y / (nf.y - d * (nf.y - nf.x)), 0., 0., 1.); }';
const AO = HEAD + /* glsl */ `
uniform sampler2D tL; uniform vec2 px, tn, off; uniform float R, sc;
vec3 P(vec2 u){ float z = texture2D(tL, u).x; return vec3((u * 2. - 1. + off) * tn * z, -z); }
void main(){
  vec3 p = P(v); if (-p.z > 9e4) { gl_FragColor = vec4(1.); return; }
  vec3 r = P(v + vec2(px.x, 0.)) - p, l = p - P(v - vec2(px.x, 0.)), t = P(v + vec2(0., px.y)) - p, b = p - P(v - vec2(0., px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float rad = clamp(R * sc / -p.z, 4., 80.), a = ign(), s = 0., r2 = R * R, bias = .0022 * -p.z + .02 * R;
  for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., g = a + float(i) * 2.39996; vec3 w = P(v + vec2(cos(g), sin(g)) * k * rad * px) - p; float ww = dot(w, w), f = max(0., 1. - ww / r2); s += f * f * max(0., dot(w, n) - bias) / (ww + .02 * r2); }
  gl_FragColor = vec4(max(0., 1. - s * R * .13));
}`;
const BLUR = HEAD + /* glsl */ `
uniform sampler2D tA, tL; uniform vec2 dir;
void main(){ float z = texture2D(tL, v).x, s = texture2D(tA, v).r * 1.2, w = 1.2;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = v + dir * float(i); float k = exp(-float(i * i) * .13) * exp(-abs(texture2D(tL, u).x - z) / (.012 * z + .02)); s += texture2D(tA, u).r * k; w += k; }
  gl_FragColor = vec4(s / w); }`;
// gộp AO vào ảnh, ghi bán kính nhoè vào alpha
const GLSL_NHIEU = /* glsl */ `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }`;
// Bầu trời: màu nền, quầng nắng, sao, trăng, mây, ánh chớp trong mây
export const GLSL_TROI = GLSL_NHIEU + /* glsl */ `
uniform vec3 uChan, uDinh, uNang, uNangM, uMayS, uMayT, uTrangH, uSetH, uSuongM; uniform vec4 uSuong; uniform vec2 uTroi; uniform float uMay, uSao, uChop;
vec3 bauTroi(vec3 d){
  float h = max(d.y, 0.), s = max(0., dot(d, uNang)); vec3 c = mix(uChan, uDinh, pow(smoothstep(0., .8, h), .62));
  c += uNangM * (.22 * pow(s, 7.) + .7 * pow(s, 70.) + 22. * smoothstep(.99955, .9998, s)) * (1. - .75 * uMay);
  if (uSao > .001) { vec2 q = vec2(atan(d.z, d.x) * 150., d.y * 190.), i = floor(q); float k = h1(i); c += uSao * step(.978, k) * smoothstep(.24, .0, length(fract(q) - .5)) * (.25 + 2.2 * pow(h1(i + 7.), 3.)) * smoothstep(.03, .25, h);
    float t = dot(d, uTrangH), m = smoothstep(.99968, .99976, t); c += uSao * (vec3(1.0, .96, .86) * m * (2.6 - 1.1 * vn(d.xy * 190.)) + vec3(.5, .62, .95) * (.5 * pow(max(t, 0.), 900.) + .12 * pow(max(t, 0.), 40.))); }
  vec2 q = d.xz / (h + .17) * 1.15 + uTroi; float n = fb(q), n2 = fb(q + normalize(uNang.xz + 1e-3) * .22), k = smoothstep(.98 - uMay * .82, 1.22 - uMay * .82, n + .18) * smoothstep(.0, .09, h);
  vec3 m = mix(uMayT, uMayS, clamp(.5 + (n - n2) * 3.2 + (.5 - n) * .5, 0., 1.)) + uNangM * pow(s, 9.) * .5 * (1. - k * .7);
  float cs = pow(max(0., dot(d, uSetH)), 5.); m += uChop * vec3(.62, .72, 1.) * (.12 + 1.5 * cs * n);
  // sát chân trời hoà vào màn sương phủ trên mặt đất, khỏi lộ đường ranh
  float y0 = max(cameraPosition.y - uSuong.z, .5), f = 1. - exp(-uSuong.x * 1400. * uSuong.y * (1. - exp(-y0 / uSuong.y)) / y0);
  return mix(mix(c, m, k) + uChop * vec3(.1, .13, .2) * cs, uSuongM + uNangM * .3 * pow(s, 6.) + uChop * vec3(.1, .12, .18), f * (1. - smoothstep(-.03, .17, d.y)));
}`;
// Trộn ảnh: bóng khe, bóng mây trôi, sương đọng thấp, cầu vồng; độ nhoè ghi vào kênh alpha
const MIX = HEAD + /* glsl */ `
uniform sampler2D tC, tA, tD; uniform vec2 nf, tn, off, uTroi; uniform mat3 uR; uniform vec3 uC, uSuongM, uNang, uNangM, uVong; uniform vec4 uSuong; uniform float focus, dof, ao, uBong, uCau, uChop;
${GLSL_NHIEU}
vec3 phoMau(float a){ return clamp(vec3(smoothstep(.45, .85, a) + .35 * smoothstep(.2, 0., a), smoothstep(.2, .5, a) * smoothstep(.95, .6, a), smoothstep(.55, .25, a)), 0., 1.); }
vec3 cauVong(vec3 d){ float g = degrees(acos(clamp(-dot(d, uVong), -1., 1.))); vec3 c = phoMau((g - 40.4) / 2.2) * smoothstep(40.2, 40.9, g) * smoothstep(42.8, 42.1, g); c += .3 * phoMau((53.6 - g) / 3.2) * smoothstep(50.2, 51.1, g) * smoothstep(53.8, 52.8, g); return c + .05 * smoothstep(41., 34., g); }
void main(){
  float d = texture2D(tD, v).x, z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)), e = (z - focus) / focus; e = e > 0. ? e / (1. + e * 1.1) : -e * .95; bool troi = d >= 1.;
  vec3 r = uR * vec3((v * 2. - 1. + off) * tn, -1.), dir = normalize(r), p = uC + r * z, c = texture2D(tC, v).rgb; float xa = troi ? 4e3 : z * length(r);
  if (!troi) { c *= pow(vec3(mix(1., texture2D(tA, v).r, ao)), vec3(.92, 1., 1.06)); if (uBong > .001) c *= mix(vec3(1.), vec3(.36, .42, .52), uBong * smoothstep(.45, .56, fb(p.xz * .015 - uTroi * 2.6))); }
  float y0 = uC.y - uSuong.z, y1 = clamp(y0 + dir.y * xa, -20., 4e3), dy = y1 - y0, E0 = exp(-max(y0, 0.) / uSuong.y), od = uSuong.x * xa * (abs(dy) < .05 ? E0 : (E0 - exp(-max(y1, 0.) / uSuong.y)) * uSuong.y / dy);
  if (uSuong.w > .001) { vec3 g = uC + dir * min(xa, 260.); od *= mix(1., .35 + 1.3 * fb(g.xz * .018 + vec2(g.y * .05) - uTroi * 5.), uSuong.w); }
  float f = 1. - exp(-max(od, 0.)); vec3 sm = uSuongM + uNangM * .3 * pow(max(0., dot(dir, uNang)), 6.) + uChop * vec3(.1, .12, .18); c = mix(c, sm, f);
  if (uCau > .001) c += cauVong(dir) * uCau * uNangM * smoothstep(90., 420., xa) * smoothstep(-.08, .02, dir.y);
  gl_FragColor = vec4(clamp(c, 0., 60.), clamp((e - .1) * 1.2, 0., 1.) * dof);
}`;
const HALF = HEAD + 'uniform sampler2D tM; uniform vec2 px; void main(){ vec4 a = texture2D(tM, v + px * vec2(-.5, -.5)), b = texture2D(tM, v + px * vec2(.5, -.5)), c = texture2D(tM, v + px * vec2(-.5, .5)), d = texture2D(tM, v + px * vec2(.5, .5)); gl_FragColor = (a + b + c + d) * .25; }';
const DOF = HEAD + /* glsl */ `
uniform sampler2D tM; uniform vec2 px; uniform float maxR;
void main(){ vec4 c = texture2D(tM, v); float R = c.a * maxR; vec3 s = c.rgb; float w = 1., g = ign();
  for (int i = 0; i < 28; i++) { float k = sqrt((float(i) + .5) / 28.) * maxR, a = g + float(i) * 2.39996; vec4 q = texture2D(tM, v + vec2(cos(a), sin(a)) * k * px); float r = q.a * maxR, m = smoothstep(k - .8, k + .4, min(r, max(R, r * .35))); s += q.rgb * m; w += m; c.a = max(c.a, q.a * m * .5); }
  gl_FragColor = vec4(s / w, c.a); }`;
const DOWN = HEAD + /* glsl */ `
uniform sampler2D tM; uniform vec2 px; uniform float th;
void main(){ vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec3 c = min(texture2D(tM, v + (vec2(float(i & 1), float(i >> 1)) * 2. - 1.) * px).rgb, vec3(12.)); if (th > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(0., l - th) / max(l, 1e-4); } s += c; } gl_FragColor = vec4(s * .25, 1.); }`;
const UP = HEAD + /* glsl */ `
uniform sampler2D tM, tN; uniform vec2 px;
void main(){ vec3 s = texture2D(tM, v).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) * 2. - 1.; s += texture2D(tM, v + o * px).rgb + 2. * texture2D(tM, v + vec2(o.x * float(i < 2 ? 1 : 0), o.y * float(i < 2 ? 0 : 1)) * px).rgb; } gl_FragColor = vec4(texture2D(tN, v).rgb + s / 16., 1.); }`;
const FINAL = HEAD + /* glsl */ `
uniform sampler2D tM, tB, tG; uniform float expo, bloom, sat, con, vig, time, asp; uniform vec3 tint;
vec3 agx(vec3 c){
  c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * c;
  c = (clamp(log2(max(c, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5; vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  c = pow(max(c, 0.), vec3(con)); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(l + (c - l) * sat, 0.);
  return mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c;
}
void main(){
  vec4 m = texture2D(tM, v), b = texture2D(tB, v); vec3 c = mix(m.rgb, b.rgb, smoothstep(.08, .38, max(m.a, b.a * .9)));
  c = (c + texture2D(tG, v).rgb * bloom) * expo * tint; vec2 q = (v - .5) * vec2(min(asp, 1.8), 1.); c *= 1. - vig * smoothstep(.12, 1.15, dot(q, q) * 1.5);
  c = agx(c); c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .01;
  gl_FragColor = vec4(c, 1.);
}`;

export function makePost(renderer) {
  const H = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, ...o }), one = { format: THREE.RedFormat, type: THREE.UnsignedByteType };
  const wide = renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : H;
  const main = rt({ samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const lin = rt({ format: THREE.RedFormat, type: wide, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), ao1 = rt(one), ao2 = rt(one), mix = rt(), half = rt(), dof = rt(), g = [1, 2, 3, 4, 5].map(() => rt()), gu = [1, 2, 3, 4].map(() => rt());
  const V2 = () => new THREE.Vector2(), V = null;
  const pLin = quad(LIN, { tD: V, nf: V2() }), pAO = quad(AO, { tL: V, px: V2(), tn: V2(), off: V2(), R: 2, sc: 1 }), pBl = quad(BLUR, { tA: V, tL: V, dir: V2() }), V3 = () => new THREE.Vector3(), M = () => new THREE.Color(), pMix = quad(MIX, { tC: V, tA: V, tD: V, nf: V2(), tn: V2(), off: V2(), uTroi: V2(), uR: new THREE.Matrix3(), uC: V3(), uSuongM: M(), uChan: M(), uDinh: M(), uNang: V3(), uVong: V3(), uNangM: M(), uMayS: M(), uMayT: M(), uTrangH: V3(), uSetH: V3(), uSuong: new THREE.Vector4(0, 20, -8, 0), focus: 1, dof: 1, ao: 1, uMay: 0, uBong: 0, uSao: 0, uCau: 0, uChop: 0 });
  const pHalf = quad(HALF, { tM: V, px: V2() }), pDof = quad(DOF, { tM: V, px: V2(), maxR: 6 }), pDn = quad(DOWN, { tM: V, px: V2(), th: 0 }), pUp = quad(UP, { tM: V, tN: V, px: V2() });
  const pFin = quad(FINAL, { tM: V, tB: V, tG: V, expo: 1, bloom: 0.1, sat: 1.2, con: 1.2, vig: 0.4, time: 0, asp: 1.7, tint: new THREE.Color(1, 1, 1) });
  const P = { dof: 1, ao: 1, threshold: 1.1 }, size = V2();
  let W = 0, Hh = 0;
  const draw = (q, target) => { renderer.setRenderTarget(target); q.render(renderer); };
  const px = (u, t, k = 1) => u.value.set(k / t.width, k / t.height);

  function render(scene, camera, focus) {
    renderer.getDrawingBufferSize(size);
    if (size.x !== W || size.y !== Hh) {
      W = size.x; Hh = size.y; const w = Math.ceil(W / 2), h = Math.ceil(Hh / 2), at = (i) => [Math.max(2, w >> i), Math.max(2, h >> i)];
      main.setSize(W, Hh); mix.setSize(W, Hh); for (const t of [lin, ao1, ao2, half, dof]) t.setSize(w, h); g.forEach((t, i) => t.setSize(...at(i + 1))); gu.forEach((t, i) => t.setSize(...at(i + 1)));
    }
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    pLin.u.tD.value = pMix.u.tD.value = main.depthTexture; pLin.u.nf.value.set(camera.near, camera.far); pMix.u.nf.value.copy(pLin.u.nf.value);
    draw(pLin, lin);
    const a = pAO.u, e = camera.projectionMatrix.elements; a.tL.value = pBl.u.tL.value = lin.texture; px(a.px, lin); a.tn.value.set(1 / e[0], 1 / e[5]); a.off.value.set(e[8], e[9]); a.R.value = THREE.MathUtils.clamp(focus * 0.022, 0.7, 5.5); a.sc.value = e[5] * 0.5 * lin.height; draw(pAO, ao1);
    pBl.u.tA.value = ao1.texture; pBl.u.dir.value.set(1 / lin.width, 0); draw(pBl, ao2); pBl.u.tA.value = ao2.texture; pBl.u.dir.value.set(0, 1 / lin.height); draw(pBl, ao1);
    const m = pMix.u; m.tn.value.copy(a.tn.value); m.off.value.copy(a.off.value); m.uR.value.setFromMatrix4(camera.matrixWorld); m.uC.value.setFromMatrixPosition(camera.matrixWorld);
    m.tC.value = main.texture; m.tA.value = ao1.texture; m.focus.value = focus; m.dof.value = P.dof; m.ao.value = P.ao; draw(pMix, mix);
    pHalf.u.tM.value = mix.texture; px(pHalf.u.px, mix); draw(pHalf, half);
    if (P.dof > 0) { pDof.u.tM.value = half.texture; px(pDof.u.px, half); pDof.u.maxR.value = Math.min(9, Hh / 260); draw(pDof, dof); }
    g.forEach((t, i) => { const s = i ? g[i - 1] : half; pDn.u.tM.value = s.texture; px(pDn.u.px, s); pDn.u.th.value = i ? 0 : P.threshold; draw(pDn, t); });
    for (let i = 3; i >= 0; i--) { const s = i === 3 ? g[4] : gu[i + 1]; pUp.u.tM.value = s.texture; pUp.u.tN.value = g[i].texture; px(pUp.u.px, s); draw(pUp, gu[i]); }
    const f = pFin.u; f.tM.value = mix.texture; f.tB.value = P.dof > 0 ? dof.texture : half.texture; f.tG.value = gu[0].texture; f.time.value = performance.now() / 1000; f.asp.value = W / Hh; draw(pFin, null);
  }
  return { render, params: P, grade: pFin.u, main, troi: pMix.u };
}
