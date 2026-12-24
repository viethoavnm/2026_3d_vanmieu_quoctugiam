// Thời tiết sống: bảy kiểu trời × ba buổi, tự đổi ngẫu nhiên và pha dần sang nhau. Mưa, tia bắn, lá bay, đom đóm, sét, bầu trời.
import * as THREE from 'three';
import { X, Z, BASE, SAN } from './layout.js';
import { rng } from './kit.js';
import { troi, shared, GLSL_MAI, MAI_CAO, MAI_SAU } from './materials.js';
import { uDen } from './khupho.js';
import { GLSL_TROI } from './post.js';

// sun, power, dir: nắng hoặc trăng · env, top, mid, low: ánh trời hắt · stage: chân trời · zen: đỉnh trời · may, mayS, mayT: lượng mây, màu phần sáng và phần tối · bong: bóng mây trên đất
// suong: [đậm ở đáy, bề dày (m), độ loang lổ], fc: màu sương · mua, uot, gio, la: mưa, ướt, gió, lá bay · lamp, den: đèn di tích, đèn phố · sao, dom, cau: sao trăng, đom đóm, cầu vồng · quang: quầng quanh mặt trời
// refl: nước soi chân trời / đỉnh trời / sắc nước · xam: trời xám tới đâu (0 quang, 1 kín mây)
const BUOI = {
  ngay: { sun: '#ffe9cd', power: 5.6, dir: [0.62, 0.66, 0.5], env: 0.78, top: '#9dbde2', mid: '#f6efe2', low: '#8a7a66', lamp: 0, stage: '#cfcabf', expo: 1, bloom: 0.1, th: 1.8, sat: 1.12, con: 1.28, vig: 0.38, tint: '#ffffff', refl: ['#dfe4d4', '#8b9a80', '#ffffff'],
    zen: '#5c93d2', may: 0.34, mayS: '#ffffff', mayT: '#a5b1c1', bong: 0.45, suong: [0.0006, 30, 0.4], fc: '#d2d2ca', mua: 0, uot: 0, gio: 1.5, la: 0, den: 0, sao: 0, dom: 0, cau: 0, quang: ['#ffe2b0', 0.5], xam: 0 },
  chieu: { sun: '#ffb274', power: 5.6, dir: [-0.5, 0.36, 0.78], env: 0.85, top: '#7f90c8', mid: '#ffd6ae', low: '#6a5a52', lamp: 1.5, stage: '#d6a68a', expo: 1, bloom: 0.2, th: 1.25, sat: 1.12, con: 1.22, vig: 0.45, tint: '#ffffff', refl: ['#ffbf8c', '#5f7f8c', '#8fb4a4'],
    zen: '#5e74b0', may: 0.46, mayS: '#ffbd92', mayT: '#7d6c8c', bong: 0.3, suong: [0.0016, 14, 0.5], fc: '#d9a88e', mua: 0, uot: 0, gio: 1.3, la: 0, den: 0.4, sao: 0, dom: 0, cau: 0, quang: ['#ff9a50', 1.2], xam: 0 },
  dem: { sun: '#9db8ff', power: 2.3, dir: [0.5, 0.72, 0.46], env: 0.62, top: '#33477c', mid: '#4a5785', low: '#2a2c3c', lamp: 3.6, stage: '#2b3145', expo: 1.06, bloom: 0.42, th: 0.75, sat: 1.14, con: 1.12, vig: 0.42, tint: '#f3f4ff', refl: ['#4a5c96', '#141f42', '#ffffff'],
    zen: '#0a1128', may: 0.24, mayS: '#46558a', mayT: '#1b2340', bong: 0, suong: [0.002, 8, 0.6], fc: '#2f3a58', mua: 0, uot: 0, gio: 1.2, la: 0, den: 0.42, sao: 1, dom: 1, cau: 0, quang: ['#8fa6d8', 0.02], xam: 0 },
};
// Màu ghi theo ban ngày; buổi chiều, ban đêm thì nhuộm lại bằng NHUOM. nang, ev, sang: nhân với nắng, ánh trời, độ phơi sáng của buổi. giay: kéo dài bao lâu. sau: thường chuyển sang kiểu nào (tên: tỷ lệ)
const NHUOM = { ngay: [1, 1, 1], chieu: [0.98, 0.74, 0.63], dem: [0.18, 0.22, 0.35] };
export const KIEU = {
  quang: { ten: 'Trời quang', giay: [22, 36], sau: { may: 4, gio: 2, suong: 1.5 } },
  may: { ten: 'Nhiều mây', giay: [14, 24], sau: { mua: 3, gio: 2, quang: 2, suong: 1 }, xam: 0.55, nang: 0.42, ev: 1.05, top: '#9aaabb', mid: '#c9cdd0', low: '#716c66', stage: '#b9bfc2', zen: '#7289a4', may: 0.8, mayS: '#e4e7e9', mayT: '#8391a1', bong: 0.55, gio: 2, suong: [0.0008, 60, 0.3], fc: '#b4bcc2' },
  suong: { ten: 'Sương mù', giay: [18, 30], sau: { quang: 4, may: 2 }, xam: 0.75, nang: 0.4, ev: 1.12, top: '#a9b6c4', mid: '#dcdedd', low: '#74757c', stage: '#d3d7d8', zen: '#a6b4c2', may: 0.55, mayS: '#eceae6', mayT: '#b3b5bd', bong: 0, gio: 0.7, lamp: 1, den: 0.25, suong: [0.03, 8.5, 0.85], fc: '#d2d6d8', vig: 0.3, sang: 1.03 },
  gio: { ten: 'Trở gió', giay: [12, 20], sau: { mua: 3, dong: 3, may: 1.5 }, xam: 0.72, nang: 0.38, ev: 1.16, top: '#8695a6', mid: '#aeb6bb', low: '#5f5f5e', stage: '#9da6ac', zen: '#55657a', may: 0.88, mayS: '#c3cad0', mayT: '#5b6774', bong: 0.75, gio: 5, la: 1, suong: [0.0009, 60, 0.3], fc: '#a0a9b0', vig: 0.42, sang: 1.12 },
  mua: { ten: 'Mưa rào', giay: [18, 32], sau: { tanh: 4, dong: 2.5, may: 1 }, xam: 1, nang: 0.17, ev: 1.28, top: '#8c9aab', mid: '#a5aeb5', low: '#5c5e60', stage: '#87929a', zen: '#56616d', may: 1, mayS: '#98a2ab', mayT: '#59636e', bong: 0, mua: 0.85, uot: 1, gio: 1.9, lamp: 1.2, den: 0.25, suong: [0.003, 45, 0.5], fc: '#8d98a0', vig: 0.42, th: 1.3, bloom: 0.18, sang: 1.26 },
  dong: { ten: 'Dông', giay: [18, 30], sau: { mua: 3, tanh: 3 }, xam: 1, nang: 0.15, ev: 1, top: '#5f7190', mid: '#75829a', low: '#3a3f48', stage: '#566272', zen: '#222c3a', may: 1, mayS: '#6d7988', mayT: '#262f3a', bong: 0, mua: 1, uot: 1, gio: 4.6, la: 0.25, lamp: 2.6, den: 0.5, suong: [0.0024, 50, 0.5], fc: '#566272', vig: 0.42, th: 0.95, bloom: 0.32, sang: 1.24 },
  tanh: { ten: 'Tạnh mưa', giay: [20, 30], sau: { quang: 5, may: 1 }, xam: 0.3, nang: 1.06, ev: 0.95, stage: '#b3bcc4', zen: '#6485b4', may: 0.66, mayS: '#f2ece4', mayT: '#75839a', bong: 0.5, uot: 0.9, gio: 1.3, cau: 1, suong: [0.006, 9, 0.8], fc: '#c3c8cb', sang: 1.04 },
};
const laMau = (v) => typeof v === 'string', thanh = (v) => (laMau(v) ? new THREE.Color(v) : Array.isArray(v) ? v.map(thanh) : v), nho = new Map();
function tao(buoi, kieu) {
  const khoa = `${buoi} ${kieu}`; if (nho.has(khoa)) return nho.get(khoa); const b = BUOI[buoi], w = KIEU[kieu], n = NHUOM[buoi], r = {}, sang = buoi === 'dem' ? 0 : 1; for (const k in b) r[k] = thanh(b[k]);
  const nhuom = (c) => { const q = new THREE.Color(c); q.r *= n[0]; q.g *= n[1]; q.b *= n[2]; return q; }, xam = w.xam ?? 0;
  for (const k of ['top', 'mid', 'low', 'stage', 'zen', 'mayS', 'mayT', 'fc']) if (w[k]) r[k] = nhuom(w[k]);
  for (const k of ['may', 'gio', 'la', 'mua', 'uot', 'suong', 'vig']) if (w[k] != null) r[k] = thanh(w[k]);
  r.xam = xam; r.power *= w.nang ?? 1; r.env *= w.ev ?? 1; r.expo *= w.sang ?? 1; r.sun.lerp(nhuom('#dfe6ee'), xam * (buoi === 'chieu' ? 0.6 : 0.85)); r.sat -= 0.06 * xam; r.con -= 0.04 * xam; r.lamp = Math.max(r.lamp, w.lamp ?? 0); r.den = Math.max(r.den, w.den ?? 0); r.bong = sang * (w.bong ?? r.bong); r.cau = sang * (w.cau ?? 0);
  if (w.th) { r.th = Math.min(r.th, w.th); r.bloom = Math.max(r.bloom, w.bloom); } r.quang[1] *= 1 - 0.85 * xam; r.sao *= Math.max(0, 1 - 1.35 * xam); r.dom *= Math.max(0, 1 - 1.2 * xam); r.refl[0].lerp(r.stage, Math.min(1, xam + 0.4 * r.uot)); r.refl[1].lerp(r.zen, Math.min(1, xam + 0.4 * r.uot)); nho.set(khoa, r); return r;
}
const chep = (v) => (v?.isColor ? v.clone() : Array.isArray(v) ? v.map(chep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, chep(q)])) : v), pha = (r, a, b, k) => { for (const i in b) { const v = b[i]; if (v?.isColor) r[i].lerpColors(a[i], v, k); else if (Array.isArray(v)) pha(r[i], a[i], v, k); else r[i] = a[i] + (v - a[i]) * k; } };
const ngau = (a, b) => a + Math.random() * (b - a), boc = (o) => { const l = Object.entries(o); let q = Math.random() * l.reduce((s, [, w]) => s + w, 0); for (const [k, w] of l) if ((q -= w) <= 0) return k; return l[0][0]; };

const HAM = `float ha(float n){ return fract(sin(n) * 43758.5453); } vec3 ha3(float n){ return fract(sin(vec3(n, n + 1.7, n + 3.1)) * vec3(43758.5453, 22578.1459, 19642.3490)); }`;
// n tấm vuông, mỗi tấm có số thứ tự; hình và chỗ đứng tính trong vertex shader
function dan(n, vertex, fragment, uniforms, them = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('so', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: `attribute float so; ${HAM} ${vertex}`, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...them }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.userData.n = n; return m;
}

export function makeThoiTiet({ renderer, scene, light, stage, post, world, calm }) {
  const v3 = () => new THREE.Vector3(), nhom = new THREE.Group(); nhom.name = 'thời tiết'; scene.add(nhom);
  const u = { t: { value: 0 }, tam: { value: v3() }, co: { value: v3() }, gioV: { value: v3() }, dai: { value: 0.5 }, mau: { value: new THREE.Color() }, muc: { value: 0 }, px: { value: 0.001 }, nhin: { value: v3() }, rong: { value: 20 }, nang: { value: new THREE.Color() }, diMua: { value: v3() }, diLa: { value: v3() } };

  // ---------------------------------------------------------------- bản đồ mái: chụp độ cao từ trên xuống, bỏ cây và người
  let mai = null;
  function chupMai() {
    if (mai) return; const x0 = X(BASE.u0) - 4, x1 = X(BASE.u1) + 4, z0 = Z(BASE.v1) - 4, z1 = Z(BASE.v0) + 4, W = 1024, H = Math.round((W * (z1 - z0)) / (x1 - x0));
    mai = new THREE.WebGLRenderTarget(W, H, { depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, MAI_SAU); cam.position.set((x0 + x1) / 2, MAI_CAO, (z0 + z1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld();
    const an = [world.wood, world.life, world.pho, nhom].filter((o) => o.visible), cu = renderer.getRenderTarget(); for (const o of an) o.visible = false;
    scene.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); renderer.setRenderTarget(mai); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(cu);
    scene.overrideMaterial.dispose(); scene.overrideMaterial = null; for (const o of an) o.visible = true;
    troi.uMai.value = mai.depthTexture; troi.uMaiO.value.set(x0, z0, x1 - x0, z1 - z0);
  }
  // đo độ cao nhìn từ trên xuống, trả về hàm (x, z) → y. tran: chỉ tính vật thấp hơn mức này; an: vật bỏ qua
  function doCao({ x0, z0, x1, z1, o, tran, an }) {
    const W = Math.round((x1 - x0) / o), H = Math.round((z1 - z0) / o), rt = new THREE.WebGLRenderTarget(W, H), cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, tran + 9); cam.position.set((x0 + x1) / 2, tran, (z0 + z1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, -1, cam.position.z); cam.updateMatrixWorld();
    const tat = an.filter((q) => q.visible), nenCu = scene.background, cu = renderer.getRenderTarget(); for (const q of tat) q.visible = false; scene.background = null;
    scene.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\np = modelMatrix * p; y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying float y; void main(){ float h = clamp((y + 10.) / 80., 0., .9999) * 255.; gl_FragColor = vec4(floor(h) / 255., fract(h), 0., 1.); }' });
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(cu); rt.dispose(); scene.overrideMaterial.dispose(); scene.overrideMaterial = null; scene.background = nenCu; for (const q of tat) q.visible = true;
    const m = new Float32Array(W * H); for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] ? ((px[i * 4] + px[i * 4 + 1] / 255) / 255) * 80 - 10 : SAN;
    return (x, z) => { const i = Math.floor((x - x0) / o), j = H - 1 - Math.floor((z - z0) / o); return i < 0 || j < 0 || i >= W || j >= H ? SAN : m[j * W + i]; };
  }
  const uM = { uMai: troi.uMai, uMaiO: troi.uMaiO };

  // ---------------------------------------------------------------- hạt mưa: hộp mưa đi theo máy quay, dưới mái thì không có mưa
  const mua = dan(9000, `uniform float t, dai, px, muc; uniform vec3 tam, co, gioV, diMua; varying vec2 vU; varying float vA; ${GLSL_MAI}
    void main(){ vec3 s = ha3(so * 1.37), g = tam - co * .5, p = mod(s * co + diMua * (.85 + .3 * ha(so * 3.3)) - g, co) + g, h = normalize(gioV);
      vec3 n = p - cameraPosition; float l = length(n); vec3 b = normalize(cross(h, n)); float L = dai * (.6 + .8 * s.y), w = max(.0035 * co.y / 18., px * l * .62);
      vU = position.xy; vA = smoothstep(co.y * .03, co.y * .14, l) * smoothstep(.5, .34, abs(p.x - tam.x) / co.x) * smoothstep(.5, .34, abs(p.z - tam.z) / co.z) * step(maiCao(p.xz), p.y) * step(ha(so * 7.7), muc) * min(1., .0035 * co.y / 18. / (px * l * .62) + .35);
      gl_Position = projectionMatrix * viewMatrix * vec4(p + b * position.x * w + h * position.y * L * .5, 1.); }`,
  'uniform vec3 mau; varying vec2 vU; varying float vA; void main(){ float a = vA * (1. - vU.x * vU.x) * smoothstep(1., .2, abs(vU.y)) * .42; if (a < .004) discard; gl_FragColor = vec4(mau, a); }', { ...u, ...uM });

  // ---------------------------------------------------------------- tia bắn khi hạt chạm đất, chạm mái, chạm mặt nước
  const ban = dan(4200, `uniform float t, rong, muc, px; uniform vec3 nhin; varying vec2 vU; varying float vK, vN; ${GLSL_MAI}
    void main(){ float q = t * (2.4 + ha(so) * 1.2) + ha(so * 2.1) * 9., n = floor(q), k = fract(q); vec3 s = ha3(so * .731 + n * 13.17); vec2 p = nhin.xz + (s.xy - .5) * 2. * rong; float y = maiCao(p), l = length(vec3(p.x, y, p.y) - cameraPosition);
      vN = step(.5, ha(so * 5.1)); vK = k; vU = position.xy; float r = mix(.02, .13 + .06 * s.z, sqrt(k)); vec3 w = vec3(p.x, y + .015, p.y);
      if (vN > .5) w += vec3(position.x, 0., position.y) * r; else { vec3 e = normalize(vec3(cameraPosition.z - w.z, 0., w.x - cameraPosition.x)); w += e * position.x * (.03 + .09 * k) + vec3(0., (position.y * .5 + .5) * .17 * (4. * k * (1. - k)) , 0.); }
      float a = step(ha(so * 9.3), muc) * smoothstep(rong, rong * .7, length(p - nhin.xz)); gl_Position = a < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); vK = mix(1., k, a); }`,
  'uniform vec3 mau; varying vec2 vU; varying float vK, vN; void main(){ float r = length(vU), a; if (vN > .5) a = smoothstep(.62, .84, r) * smoothstep(1., .9, r); else { a = 0.; for (int i = 0; i < 4; i++) { float f = float(i); vec2 q = vec2(-.72 + f * .48, -.15 + .75 * fract(f * .618 + .3) - vK * .5); a += smoothstep(.2, .02, length((vU - q) * vec2(1., .62))); } } a *= (1. - vK) * .62; if (a < .01) discard; gl_FragColor = vec4(mau * 1.25, a); }', { ...u, ...uM });

  // ---------------------------------------------------------------- lá bay theo gió, lật nghiêng
  const la = dan(420, `uniform float t, muc; uniform vec3 nhin, diLa; varying vec2 vU; varying vec3 vC; varying float vS;
    void main(){ vec3 s = ha3(so * 1.91), co = vec3(46., 12., 46.); float a = t * (1.6 + 2.6 * s.x) + s.y * 40.;
      vec3 g = vec3(nhin.x, 5.6, nhin.z) - co * .5, p = mod(s * co + diLa * (.55 + .7 * ha(so * 2.7)) + vec3(sin(a * .9), .8 * sin(a * .63) , cos(a * .77)) * .8 - g, co) + g; p.y = max(.12, p.y);
      vec3 x = normalize(vec3(cos(a), .7 * sin(a * 1.3), sin(a))), y = normalize(cross(x, vec3(sin(a * .7), 1., cos(a * .9)))); vU = position.xy; vS = .55 + .45 * abs(cross(x, y).y);
      vC = mix(vec3(.42, .27, .045), mix(vec3(.13, .2, .035), vec3(.33, .1, .025), step(.7, ha(so * 4.4))), step(.42, ha(so * 6.1))); float k = step(ha(so * 8.8), muc) * (.11 + .08 * s.z);
      gl_Position = projectionMatrix * viewMatrix * vec4(p + (x * position.x + y * position.y * .5) * k, 1.); }`,
  'uniform vec3 mau, nang; varying vec2 vU; varying vec3 vC; varying float vS; void main(){ if (abs(vU.y) > 1. - vU.x * vU.x) discard; gl_FragColor = vec4(vC * (mau * 1.6 + nang) * vS, 1.); }', u, { transparent: false, depthWrite: true });

  // ---------------------------------------------------------------- đom đóm quanh vườn và giếng
  const dom = dan(150, `uniform float t, muc, px; uniform vec3 nhin; varying vec2 vU; varying float vA;
    void main(){ vec3 s = ha3(so * 2.33); float a = s.z * 40.; vec3 p = vec3(nhin.x + (s.x - .5) * 44., .5 + 2.6 * s.z, nhin.z + (s.y - .5) * 44.) + vec3(sin(t * .5 + a) * 1.4, .4 * sin(t * .8 + a * 2.), cos(t * .43 + a * 1.3) * 1.4);
      vA = pow(max(0., sin(t * (1. + s.x) + a * 3.)), 3.) * muc; vU = position.xy; vec4 q = viewMatrix * vec4(p, 1.); q.xy += position.xy * max(.05, px * -q.z * 2.4); gl_Position = projectionMatrix * q; }`,
  'varying vec2 vU; varying float vA; void main(){ float r = length(vU); if (r > 1. || vA < .01) discard; gl_FragColor = vec4(vec3(1.7, 2.3, .5) * (exp(-r * r * 5.) * 2.6) * vA, 1.); }', u, { blending: THREE.AdditiveBlending });

  // ---------------------------------------------------------------- tia sét: đường gãy khúc có nhánh, đặt xa ngoài phố
  const setM = new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 36, 60), toneMapped: false, transparent: true, depthWrite: false }), tia = [];
  function taoSet(hat) {
    const R = rng(hat), pos = [], doan = (a, b, r) => { const d = b.clone().sub(a), n = new THREE.Vector3(-d.y, d.x, 0).setLength(r), m = new THREE.Vector3(0, 0, r); for (const e of [n, m]) for (const [p, s] of [[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]]) { const q = p.clone().addScaledVector(e, s); pos.push(q.x, q.y, q.z); } };
    const chay = (p, huong, n, r, cap) => { for (let i = 0; i < n; i++) { const q = p.clone().add(new THREE.Vector3((R() - 0.5) * 26 + huong * 7, -(9 + R() * 11), (R() - 0.5) * 12)); doan(p, q, r * (1 - (cap ? i / n : 0) * 0.8)); if (cap < 2 && R() < 0.3) chay(q, (R() < 0.5 ? -1 : 1) * (1.2 + R()), 4 + Math.floor(R() * 6), r * 0.42, cap + 1); p = q; if (p.y < 0) break; } };
    chay(new THREE.Vector3(0, 300, 0), 0, 40, 1.15, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, setM); m.material = setM.clone(); m.material.side = THREE.DoubleSide; m.frustumCulled = false; m.visible = false; m.renderOrder = 4; return m;
  }
  for (const h of [11, 29, 53]) tia.push(taoSet(h));
  // bầu trời: phủ kín phần chưa có vật nào, vẽ sau vật đặc và trước mưa, sét
  const uT = post.troi, troiM = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ depthWrite: false, toneMapped: false, uniforms: uT,
    vertexShader: 'varying vec3 vD; void main(){ vD = mat3(inverse(viewMatrix)) * (inverse(projectionMatrix) * vec4(position.xy, 1., 1.)).xyz; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `varying vec3 vD; ${GLSL_TROI} void main(){ gl_FragColor = vec4(bauTroi(normalize(vD)), 1.); }` }));
  troiM.frustumCulled = false; troiM.renderOrder = 1; nhom.add(troiM, mua, ban, la, dom, ...tia);

  // chớp = độ sáng 0..1 tại giây s kể từ lúc đánh: hai nhịp, cách nhau đủ xa để không nhấp nháy gắt
  const chopSang = (s) => (s < 0 || s > 1.1 ? 0 : Math.max(Math.exp(-s * 13), s > 0.38 ? 0.72 * Math.exp(-(s - 0.38) * 6.5) : 0));
  const G = post.grade, S = post.params, co2 = new THREE.Vector2(), mauChop = new THREE.Color('#c4d4ff'), mauChan = new THREE.Color('#aebfe6'), tam1 = new THREE.Color(), nh = v3();

  // ---------------------------------------------------------------- đổi trời
  let buoi = 'ngay', kieu = 'quang', tu = null, den = tao(buoi, kieu), k = 1, lau = 1, uotNay = 0, hen = 0, tuDoi = !calm, bao = () => {}, t = 0; const p = chep(den), set = { luc: -9, x: 0, z: 0, i: 0, sau: 3 };
  function sang(giay) { tu = chep(p); den = tao(buoi, kieu); k = giay > 0 && !calm ? 0 : 1; lau = giay; if (k) { pha(p, den, den, 1); uotNay = p.uot; } }
  const henGio = () => { hen = ngau(...KIEU[kieu].giay); };
  function doi(ten, giay = 4) { if (ten !== kieu) { kieu = ten; sang(giay); } henGio(); bao(kieu, tuDoi); }
  function datBuoi(ten, giay = 1.6) { if (ten === buoi) return; buoi = ten; sang(giay); }
  // ten: một trong KIEU, hoặc 'ngau' để trời tự đổi
  function chon(ten, giay) { tuDoi = ten === 'ngau'; doi(tuDoi ? boc(Object.fromEntries(Object.keys(KIEU).filter((q) => q !== kieu).map((q) => [q, 1]))) : ten, giay); }

  // Gọi mỗi khung hình. o: { dt (giây), focus: cách điểm nhìn, nhin: điểm nhìn, doc: đang đọc bia }. Trả về độ phơi sáng.
  function buoc(cam, o) {
    if (!troi.uMai.value) chupMai(); const dt = o.dt; t += dt;
    if (tuDoi && (hen -= dt) <= 0) { const sau = { ...KIEU[kieu].sau }; if (o.doc) for (const q of ['dong', 'suong', 'mua']) delete sau[q]; doi(Object.keys(sau).length ? boc(sau) : 'quang', ngau(5, 8)); }
    if (k < 1) { k = Math.min(1, k + dt / lau); pha(p, tu, den, k * k * (3 - 2 * k)); }
    uotNay += (den.uot - uotNay) * Math.min(1, dt * (den.uot > uotNay ? 0.3 : 0.07)); p.uot = calm ? den.uot : uotNay; // sân ướt nhanh, khô chậm
    // sét: chỉ khi dông đã kéo tới, cách nhau ít nhất 4 giây, đánh xuống khu phố phía trước máy
    if (kieu === 'dong' && k > 0.7 && !calm && (set.sau -= dt) <= 0) { cam.getWorldDirection(nh); const g = Math.atan2(nh.x, nh.z) + ngau(-0.3, 0.3), xa = ngau(190, 330); Object.assign(set, { luc: t, x: o.nhin.x + Math.sin(g) * xa, z: o.nhin.z + Math.cos(g) * xa, i: Math.floor(Math.random() * tia.length), sau: ngau(4, 10) }); }
    const chop = chopSang(t - set.luc), u2 = uT, c = 1.15;

    light.dat(p); light.sun.color.copy(p.sun).lerp(mauChop, Math.min(1, chop * 2)); light.sun.intensity = p.power + chop * 6.5; stage(tam1.copy(p.stage).lerp(mauChan, chop * 0.32));
    world.water.sky(p.refl[0], p.refl[1], p.refl[2]); if (chop) troi.uChan.value.lerp(mauChop, chop * 0.5);
    troi.uMua.value = p.mua; troi.uUot.value = p.uot; troi.uGio.value = p.gio; uDen.value = p.den; world.mats.lampGlass.emissiveIntensity = p.lamp * 1.5; world.mats.lantern.emissiveIntensity = p.lamp * 0.62;
    G.bloom.value = p.bloom; G.sat.value = p.sat; G.con.value = p.con; G.vig.value = p.vig; G.tint.value.copy(p.tint); S.threshold = p.th;
    const nang = light.sun.userData.dir, may = 0.6 + p.gio * 0.5; u2.uSuong.value.set(p.suong[0], p.suong[1], -8, p.suong[2]); u2.uSuongM.value.copy(p.fc); u2.uChan.value.copy(p.stage); u2.uDinh.value.copy(p.zen); u2.uNang.value.copy(nang); u2.uNangM.value.copy(p.quang[0]).multiplyScalar(p.quang[1]);
    u2.uVong.value.set(nang.x, 0, nang.z).setLength(0.97).setY(0.242); // cầu vồng: coi như nắng xiên 14° để trưa cũng thấy
    u2.uMayS.value.copy(p.mayS); u2.uMayT.value.copy(p.mayT); u2.uMay.value = p.may; u2.uBong.value = p.bong; u2.uSao.value = p.sao; u2.uCau.value = p.cau; u2.uChop.value = chop; u2.uTroi.value.x += dt * 0.012 * may; u2.uTroi.value.y += dt * 0.007 * may; u2.uTrangH.value.copy(nang).setY(0.42).normalize();

    // hạt: hộp mưa to dần theo khoảng cách nhìn
    const f = o.focus, co = THREE.MathUtils.clamp(f * c, 15, 230), gx = p.gio, nhanh = Math.max(9, co * 0.55), gan = 1 - THREE.MathUtils.smoothstep(f, 70, 130);
    u.t.value = t; u.px.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / renderer.getDrawingBufferSize(co2).y; u.nhin.value.copy(o.nhin); u.mau.value.copy(p.stage).multiplyScalar(0.75).lerp(p.sun, 0.12).multiplyScalar(1.15 + chop * 2.4); u.nang.value.copy(p.sun).multiplyScalar(p.power * 0.55);
    cam.getWorldDirection(nh); u.tam.value.copy(cam.position).addScaledVector(nh, co * 0.42); u.co.value.set(co, co * 0.8, co); u.dai.value = nhanh / 26; u.gioV.value.set(-gx * 0.62 * (nhanh / 9), -nhanh, gx * 0.3 * (nhanh / 9)); u.rong.value = THREE.MathUtils.clamp(f * 0.8, 9, 46);
    u.diMua.value.addScaledVector(u.gioV.value, dt); if (p.mua < 0.004) u.diMua.value.set(0, 0, 0); const dl = u.diLa.value; dl.x -= gx * 1.7 * dt; dl.y -= 0.55 * dt; dl.z += gx * 0.75 * dt;
    bat(mua, p.mua); bat(ban, p.mua * gan); bat(la, p.la * gan); bat(dom, p.dom * gan);
    tia.forEach((m, i) => { m.visible = chop > 0.02 && set.i === i; if (m.visible) { m.position.set(set.x, 0, set.z); m.rotation.y = Math.atan2(cam.position.x - set.x, cam.position.z - set.z); m.material.opacity = Math.min(1, chop * 1.6); u2.uSetH.value.set(set.x, 150, set.z).sub(cam.position).normalize(); } });
    return p.expo;
  }
  const bat = (m, muc) => { m.visible = muc > 0.004; m.userData.muc = muc; };
  for (const m of [mua, ban, la, dom]) m.onBeforeRender = () => { m.material.uniforms.muc.value = m.userData.muc; m.material.uniformsNeedUpdate = true; };
  henGio(); return { buoc, chon, doi, datBuoi, doCao, nhom, p, nghe: (f) => { bao = f; f(kieu, tuDoi); }, het: () => { k = 1; pha(p, den, den, 1); uotNay = p.uot; set.sau = 2; }, get kieu() { return kieu; }, get buoi() { return buoi; }, get tuDoi() { return tuDoi; }, get dangDoi() { return k < 1; } };
}
