// Sự sống trên sa bàn: khách đi dạo theo lối, xe chạy trên hai phố và dừng nhường người sang đường, chim, khói hương, ô mở khi mưa.
// Mỗi loại gộp thành một khối hình; vị trí từng người, từng xe nằm trong một tấm dữ liệu cập nhật mỗi khung hình nên chỉ tốn vài lượt vẽ.
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { X, Z, BASE } from './layout.js';
import { bay } from './materials.js';
import { nguoi } from './people.js';
import { car, bus, bike } from './street.js';
import { NUT, NOI, VACH, RA, tuyen } from './loidi.js';

const R = rng(9071), PI = Math.PI, kep = THREE.MathUtils.clamp, muot = THREE.MathUtils.smoothstep, SO_NGUOI = 96, ngau = (a, b) => a + Math.random() * (b - a);
const goc = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function dongDan(mats, dung) {
  const nhom = new THREE.Group(); nhom.name = 'người và xe';
  const xe = [...['#e8e6df', '#2f8a52', '#9c2822', '#23262b', '#3b5c86', '#c9ccd0', '#7d1f22', '#d9dcde', '#8d9399', '#5a5f3e', '#e2ddd2'].map((c, i) => ({ loai: 0, c, taxi: i === 1 || i === 5 })), { loai: 2 }, ...Array.from({ length: 30 }, (_, i) => ({ loai: 1, c: ['#b3261f', '#23272d', '#d8d8d4', '#24508c', '#7c8a8f'][i % 5] }))];
  const N0 = SO_NGUOI, N1 = N0 + dung.length, N = N1 + xe.length, data = new Float32Array(N * 8), tam = new THREE.DataTexture(data, N * 2, 1, THREE.RGBAFormat, THREE.FloatType); bay.uBay.value = tam;
  const ghi = (i, x, y, z, xoay, co, pha = 0, bien = 0, hien = 1) => { data.set([x, y, z, xoay, co, pha, bien, hien], i * 8); };
  const xaMep = (x, z) => Math.hypot(Math.max(X(BASE.u0) - x, 0, x - X(BASE.u1)), Math.max(Z(BASE.v1) - z, 0, z - Z(BASE.v0))); // cách khu dựng chi tiết bao xa

  // gộp hình, ghi số thứ tự của từng thành viên vào từng đỉnh
  function gop(ten, list, i0, vatLieu) {
    const k = new Kit(ten), so = new Map(); list.forEach((f, i) => { f(k); for (const [key, b] of k.bins) { const a = so.get(key) ?? so.set(key, []).get(key); while (a.length < b.p.length / 3) a.push(i0(i)); } });
    const keys = [...k.bins].filter(([, b]) => b.i.length).map(([key]) => key), g = k.build({ ...mats, ...vatLieu }, { cast: false }); g.children.forEach((m, i) => { m.geometry.setAttribute('so', new THREE.Float32BufferAttribute(so.get(keys[i]), 1)); m.frustumCulled = false; }); nhom.add(g); return g;
  }
  const VL = { people: mats.peopleBay, paint: mats.paintBay, glass: mats.glassBay };
  gop('khách đi dạo', Array.from({ length: N0 }, (_, i) => (k) => nguoi(k, 0, 0, 0, R, i % 6 === 0 ? 'aoDai' : 'khach', { still: true, y: 0, ...(i % 9 === 4 ? { s: 0.68 } : {}) })), (i) => i, VL);
  gop('xe', xe.map((q) => (k) => (q.loai === 2 ? bus(k) : q.loai ? bike(k, R, q.c) : car(k, q.c, q.taxi))), (i) => N1 + i, VL);
  const MAU_O = ['#b8302a', '#23456e', '#d9a43a', '#2f6b52', '#e9e4d8', '#7a4a7c', '#1f2328', '#c86a8a'];
  const oDu = gop('ô', Array.from({ length: N1 }, (_, i) => (k) => { const c = MAU_O[Math.floor(R() * MAU_O.length)]; k.lathe('people', [[0.6, 1.8], [0.46, 1.95], [0.24, 2.05], [0, 2.09]], 0.05, 0, 0.05, { seg: 8, flat: true, tint: c }); k.cyl('people', 0.012, 0.012, 1.1, 0.05, 1.0, 0.05, { seg: 4, tint: '#333' }); }), (i) => i, { people: mats.oBay });

  // ---------------------------------------------------------------- bóng đổ mềm dưới chân, vệt đèn xe (không động vào bản đồ bóng lớn)
  const loai = new Float32Array(N * 4); for (let i = 0; i < N; i++) loai.set(i >= N0 && i < N1 ? [0, 0, 0, 0] : i < N1 ? [0, 0.26, 0.26, 1.6] : [[1, 2.2, 0.86, 1.3], [1, 0.95, 0.3, 1.3], [1, 4.85, 1.2, 2.6]][xe[i - N1].loai], i * 4);
  const tamVuong = (n, them = {}) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, [a, s]] of Object.entries(them)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.instanceCount = n; return g; };
  const lech = { value: new THREE.Vector4(0, 0, 0.5, 0) }, uDen = { value: 0 }, uMuc = { value: 1 }, uT = { value: 0 }, uGioK = { value: 1 }, uSang = { value: new THREE.Color() };
  const them = (g, vertexShader, fragmentShader, uniforms, o = {}, thu = 0.5) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, toneMapped: false, ...o })); m.frustumCulled = false; m.renderOrder = thu; nhom.add(m); return m; };
  const LAY = 'uniform sampler2D uBay; attribute float so; vec4 lay(int k){ return texelFetch(uBay, ivec2(int(so) * 2 + k, 0), 0); }', so = [Float32Array.from({ length: N }, (_, i) => i), 1];
  const bong = them(tamVuong(N, { so, loai: [loai, 4] }), `${LAY} attribute vec4 loai; uniform vec4 lech; varying vec2 vU, vN; varying float vA;
    void main(){ vec4 a = lay(0), b = lay(1); float h = loai.w * b.x, L = length(lech.xy) + 1e-4; vec2 d = lech.xy * h, t = loai.x > .5 ? vec2(sin(a.w), cos(a.w)) : lech.xy / L; if (loai.x > .5) t = vec2(t.y, -t.x);
      vN = loai.x > .5 ? loai.yz + .18 : vec2(L * h * .5 + .3, .3); vec2 c = a.xz + d * (loai.x > .5 ? .42 : .5); vU = position.xz * (vN + .25); vec2 n = vec2(-t.y, t.x), p = c + t * vU.x + n * vU.y; vA = step(.05, b.x) * step(.01, loai.w) * b.w; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, a.y + .02, p.y, 1.); }`,
  `uniform vec4 lech; varying vec2 vU, vN; varying float vA; void main(){ vec2 q = abs(vU) - vN + .22; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); float a = smoothstep(.34, -.12, d) * lech.z * vA; if (a < .01) discard; gl_FragColor = vec4(.01, .012, .02, a); }`, { uBay: bay.uBay, lech }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // đèn xe: vệt sáng trên mặt đường, hai đốm đèn trước, một đốm đèn hậu
  const nd = xe.length, dSo = new Float32Array(nd * 4), dK = new Float32Array(nd * 4), dX = new Float32Array(nd * 4); xe.forEach((q, i) => { for (let j = 0; j < 4; j++) { dSo[i * 4 + j] = N1 + i; dK[i * 4 + j] = j; dX[i * 4 + j] = [2.2, 0.62, 4.85][q.loai]; } });
  const den = them(tamVuong(nd * 4, { so: [dSo, 1], kieu: [dK, 1], dau: [dX, 1] }), `${LAY} attribute float kieu, dau; varying vec2 vU; varying float vK, vF;
    void main(){ vec4 a = lay(0); vec2 t = vec2(cos(a.w), -sin(a.w)), n = vec2(-t.y, t.x); vec3 w; vU = position.xz; vK = kieu; vF = 1.; float hien = lay(1).w; bool xm = dau < 1.;
      if (kieu < .5) { float k = position.x * .5 + .5; w = vec3(a.x, a.y + .035, a.z) + vec3(t.x, 0., t.y) * (dau + k * (xm ? 6. : 10.)) + vec3(n.x, 0., n.y) * position.z * mix(.35, xm ? 1.5 : 2.5, k); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }
      else { bool sau = kieu > 2.5; w = vec3(a.x, a.y + (xm ? .88 : sau ? .76 : .66), a.z) + vec3(t.x, 0., t.y) * dau * (sau ? -1.02 : 1.) + vec3(n.x, 0., n.y) * (sau || xm ? 0. : kieu < 1.5 ? .56 : -.56); vec3 v = normalize(cameraPosition - w); vF = max(0., dot(v.xz, t) * (sau ? -1. : 1.)); if (xm && kieu > 1.5 && kieu < 2.5) vF = 0.; vec4 q = viewMatrix * vec4(w, 1.); q.z += .3; q.xy += position.xz * (sau ? vec2(xm ? .25 : .8, .25) : vec2(.5)) * (1. + .006 * -q.z); gl_Position = projectionMatrix * q; } vF *= hien; }`,
  `uniform float uDen; varying vec2 vU; varying float vK, vF; void main(){ float r = dot(vU, vU), k = clamp(vU.x * .5 + .5, 0., 1.); vec3 c = vK < .5 ? vec3(1., .86, .62) * .34 * smoothstep(0., .2, k) * pow(max(0., 1. - k), 1.7) * exp(-vU.y * vU.y * 4.5) * smoothstep(1., .7, abs(vU.y)) : (vK > 2.5 ? vec3(1.6, .06, .03) : vec3(2.6, 2.3, 1.8)) * exp(-r * 5.5) * max(0., 1. - r) * vF; gl_FragColor = vec4(c * uDen, 1.); }`, { uBay: bay.uBay, uDen }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide }, 3); // chỉ cộng màu, giữ nguyên alpha để bóng soi dưới vũng nước không thành ô đen
  // chim: hai đàn lượn vòng trên mái
  const nc = 26, chG = new THREE.InstancedBufferGeometry(); chG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.34, 0, 0, -0.3, -0.62, 0, -0.06, 0, 0, 0.34, 0.62, 0, -0.06, 0, 0, -0.3], 3)); chG.setAttribute('so', new THREE.InstancedBufferAttribute(Float32Array.from({ length: nc }, (_, i) => i), 1)); chG.instanceCount = nc;
  const chim = them(chG, `attribute float so; uniform float t, uMuc; vec3 h3(float n){ return fract(sin(vec3(n, n + 1.7, n + 3.1)) * vec3(43758.5453, 22578.1459, 19642.349)); }
    vec3 duong(float q, float d){ float a = q * (d > .5 ? -.115 : .085) + d * 2.; return vec3(cos(a) * (46. + 14. * sin(q * .031 + d)), 27. + 6. * sin(q * .11 + d * 3.) + d * 5., (d > .5 ? -70. : 10.) + sin(a) * (78. + 22. * sin(q * .023))); }
    void main(){ float d = step(15.5, so); vec3 s = h3(so * 3.17), lech = (s - .5) * vec3(15., 6., 15.); float q = t + s.x * 1.6; vec3 p = duong(q, d) + lech + vec3(sin(t * .7 + s.y * 9.), .7 * sin(t * .9 + s.z * 9.), cos(t * .6 + s.x * 9.)), h = normalize(duong(q + .5, d) - duong(q, d)), n = normalize(cross(vec3(0., 1., 0.), h));
      float vo = sin(t * (8.5 + 3. * s.x) + so * 2.) * smoothstep(-.35, .5, sin(t * .8 + s.y * 20.)); vec3 v = position * 1.25; v.y += abs(v.x) * (.12 + .75 * vo); p.y += (1. - uMuc) * 60.; gl_Position = projectionMatrix * viewMatrix * vec4(p + (n * v.x + vec3(0., v.y, 0.) + h * v.z) * smoothstep(0., .3, uMuc), 1.); }`,
  'uniform vec3 uSang; void main(){ gl_FragColor = vec4(uSang, 1.); }', { t: uT, uMuc, uSang }, { side: THREE.DoubleSide, transparent: false, depthWrite: true });
  // khói hương từ hai đỉnh đồng giữa sân
  const nk = 44, khoi = them(tamVuong(nk, { so: [Float32Array.from({ length: nk }, (_, i) => i), 1] }), `attribute float so; uniform float t, gio; varying vec2 vU; varying float vA;
    void main(){ float f = fract(sin(so * 12.9898) * 43758.5453), k = fract(t * .085 + so / ${(nk / 2).toFixed(1)}), d = mod(so, 2.); vec3 p = d < .5 ? vec3(${X(0).toFixed(2)}, 2.1, ${Z(184.5).toFixed(2)}) : vec3(${X(-1.6).toFixed(2)}, 2.1, ${Z(250).toFixed(2)}); float g = clamp(gio, .4, 3.);
      p += vec3(-k * k * 2.6 * g + sin(k * 9. + f * 6. + t * .3) * .22 * k, k * (4.6 - g * .7), k * k * 1.1 * g + cos(k * 7. + f * 9.) * .2 * k); vU = position.xz; vA = smoothstep(0., .08, k) * pow(1. - k, 1.5); vec4 q = viewMatrix * vec4(p, 1.); q.xy += position.xz * (.1 + k * .8); gl_Position = projectionMatrix * q; }`,
  'uniform vec3 mau; uniform float uMuc; varying vec2 vU; varying float vA; void main(){ float r = dot(vU, vU); if (r > 1.) discard; gl_FragColor = vec4(mau, vA * uMuc * .15 * (1. - r) * (1. - r)); }', { t: uT, gio: uGioK, uMuc, mau: { value: new THREE.Color(0.7, 0.72, 0.76) } }, {}, 3);

  // ---------------------------------------------------------------- khách đi dạo
  const ke = {}; for (const [a, b] of NOI) { (ke[a] ??= []).push(b); (ke[b] ??= []).push(a); } { const [a, b] = VACH; ke[a].push(b); ke[b].push(a); }
  const laVach = (a, b) => VACH.includes(a) && VACH.includes(b), dai = (a, b) => Math.hypot(NUT[a][0] - NUT[b][0], NUT[a][1] - NUT[b][1]), ten = Object.keys(NUT);
  const vach = { cho: 0, dang: 0, xin: false, mo: false, nghi: 0 };
  const chon = (a, truoc) => { const l = ke[a].filter((b) => b !== truoc && !(laVach(a, b) && Math.random() < 0.35)); return l.length ? l[Math.floor(Math.random() * l.length)] : truoc ?? ke[a][0]; };
  let sanCao = () => 0.06; const N_ = []; // các đoạn dài thì đông người hơn
  const tong = NOI.map(([a, b]) => dai(a, b)), cong = tong.reduce((s, q) => s + q, 0);
  for (let i = 0; i < N0; i++) {
    const p = { toc: ngau(0.95, 1.4), lech: ngau(0.15, 1), pha: Math.random() * 6, bien: 0, nghi: 0, tre: 0, xoay: null, y: 0.06, co: 1, doi: null };
    if (i % 3 === 2 && !N_[i - 1].doi) { p.doi = N_[i - 1]; p.ben = 0.56; } // đi cùng người trước, về phía trong lối
    let q = Math.random() * cong, j = 0; while (q > tong[j]) q -= tong[j++]; const [a, b] = Math.random() < 0.5 ? NOI[j] : [...NOI[j]].reverse(); Object.assign(p, { a, b, s: Math.min(q, dai(a, b) - 0.01), d: dai(a, b), truoc: a }); N_.push(p);
  }
  // chỗ đứng khi đi được s mét trên đoạn a→b, lệch về bên phải
  const cho = (p) => { const A = NUT[p.a], B = NUT[p.b], k = p.s / p.d, w = (A[2] + (B[2] - A[2]) * k) * p.lech, dx = (B[0] - A[0]) / p.d, dy = (B[1] - A[1]) / p.d; return [A[0] + (B[0] - A[0]) * k + dy * w, A[1] + (B[1] - A[1]) * k - dx * w]; };
  const toiGan = (c, x, z, m) => { const dx = x - c[0], dz = z - c[1], k = Math.min(1, m / (Math.hypot(dx, dz) || 1)); return [c[0] + dx * k, c[1] + dz * k]; }; // bước về phía (x, z), không quá m mét
  function diBo(p, i, dt, gap, an) {
    let x, z; const cu = p.p;
    if (p.doi) { const l = p.doi, c = Math.cos(l.xoay), s = Math.sin(l.xoay), hep = kep((Math.min(NUT[l.a][2], NUT[l.b][2]) - 0.35) * 1.4, 0.15, 1), lui = hep < 0.6 ? 0.75 : 0.08; x = l.p[0] + p.ben * hep * c - lui * s; z = l.p[1] - p.ben * hep * s - lui * c; if (cu) [x, z] = toiGan(cu, x, z, 1.7 * l.toc * gap * dt); if (l.nhay) { x = l.p[0]; z = l.p[1]; } p.xoay = l.xoay; p.bien = l.bien; p.pha += dt * 5.4 * l.toc * gap; }
    else {
      p.nhay = false; let di = 1; if (p.nghi > 0) { p.nghi -= dt; di = 0; } if (p.doiVach) { if (vach.mo) { p.doiVach = false; vach.cho--; vach.dang++; } else di = 0; }
      p.bien += (Math.max(di, p.tre > 0.12 ? 1 : 0) - p.bien) * Math.min(1, dt * 5); if (di && p.tre < 0.7) p.s += p.toc * gap * p.bien * dt; p.pha += p.toc * gap * dt * 5.4;
      if (p.s >= p.d) {
        const nutCu = p.a, nutToi = p.b, du = p.s - p.d; if (laVach(nutCu, nutToi)) vach.dang--;
        if (RA.includes(nutToi)) { const v = RA[Math.floor(Math.random() * RA.length)]; p.a = v; p.b = ke[v][0]; p.nhay = true; } else { p.a = nutToi; p.b = chon(nutToi, nutCu); if (ke[nutToi].length > 2 && Math.random() < 0.16 / gap) p.nghi = ngau(2, 7); }
        p.d = dai(p.a, p.b); p.s = Math.min(du, p.d * 0.5); if (laVach(p.a, p.b)) { p.doiVach = true; p.s = 0; vach.cho++; }
      }
      const [u, v] = cho(p), tx = X(u), tz = Z(v); x = tx; z = tz; p.tre = 0; if (cu && !p.nhay) { [x, z] = toiGan(cu, tx, tz, 1.4 * p.toc * gap * dt); p.tre = Math.hypot(tx - x, tz - z); } // đổi hướng thì bước sang phía mới, không trượt
      const A = NUT[p.a], B = NUT[p.b], h = p.tre > 0.12 ? Math.atan2(tx - x, tz - z) : Math.atan2(B[0] - A[0], -(B[1] - A[1])); p.xoay = p.xoay == null || p.nhay ? h : p.xoay + goc(p.xoay, h) * (1 - Math.exp(-dt * 6));
    }
    p.p = [x, z]; const y = sanCao(x, z); if (y < 1.15 && y > -0.6) p.y += (y - p.y) * (cu ? 1 - Math.exp(-dt * 11) : 1); const v = Z(0) - z, bia = an && v > 116 && v < 151 && Math.abs(x) > 12.5 && x > 0 === an > 0; // đang xem bia phía này thì tránh ra
    p.co += ((bia ? 0 : 1) - p.co) * Math.min(1, dt * 4); ghi(i, x, p.y, z, p.xoay, p.co < 0.02 ? 0 : p.co, p.pha, p.bien, muot(Math.min(...RA.map((n) => Math.hypot(NUT[n][0] - x, NUT[n][1] - Z(0) + z))), 0.5, 9));
  }

  // ---------------------------------------------------------------- xe: bám theo xe trước, dừng trước vạch khi có người xin sang
  const lan = [0, 1, 2, 3].map((k) => ({ t: tuyen(k & 1, k >> 1), xe: [] })), moi = (q) => { q.v0 = q.loai === 1 ? ngau(6.4, 9) : q.loai === 2 ? 5.6 : ngau(6.6, 8.6); q.v = q.v0; };
  xe.forEach((q, i) => { q.i = N1 + i; q.nua = [2.2, 1, 4.85][q.loai]; moi(q); lan[(q.loai === 1 ? 2 : 0) + (i & 1)].xe.push(q); });
  for (const l of lan) l.xe.forEach((q, i) => { q.s = l.t.dai * (1 - (i + 0.2 + 0.6 * Math.random()) / l.xe.length); }); // xếp từ trước ra sau
  function chayXe(dt, cham) {
    vach.nghi -= dt; if (!vach.xin && vach.cho > 0 && vach.nghi <= 0) { vach.xin = true; vach.tu = 0; } let trong = true;
    for (const l of lan) l.xe.forEach((q, i) => {
      const [dungO, het] = l.t.vach, truoc = l.xe[i - 1]; let ho = truoc ? truoc.s - truoc.nua - q.s - q.nua : 1e3, vt = truoc?.v ?? q.v; if (ho < -50) ho = 1e3;
      const toiVach = dungO - q.s - q.nua; if (vach.xin && toiVach > -0.3 && (q.cho || toiVach > (q.v * q.v) / 7)) { q.cho = true; if (toiVach < ho) { ho = Math.max(0.02, toiVach); vt = 0; } } else if (!vach.xin) q.cho = false;
      if (q.s + q.nua > dungO + 0.3 && q.s - q.nua < het) trong = false; if (!q.cho && toiVach > -0.31 && toiVach < q.v * 2.4 + 0.01) trong = false; // kể cả xe đang nhích đi, mũi vừa chớm vạch
      const s0 = 1.1 + Math.max(0, q.v * 1.1 + (q.v * (q.v - vt)) / 5.2), a = 2.2 * (1 - (q.v / (q.v0 * cham)) ** 4 - (s0 / Math.max(0.05, ho)) ** 2); q.v = Math.max(0, q.v + kep(a, -7, 2.2) * dt); q.s += q.v * dt;
    });
    vach.tu += dt; if (vach.xin && !vach.mo && trong && vach.tu > 1) vach.mo = true; if (vach.mo && vach.dang <= 0 && vach.cho <= 0) { vach.mo = vach.xin = false; vach.nghi = ngau(9, 20); }
    for (const l of lan) {
      const d = l.xe[0], c = l.xe.at(-1); if (d.s > l.t.dai && c.s > c.nua + d.nua + 7) { l.xe.shift(); d.s = 0; moi(d); l.xe.push(d); } // ra khỏi mép thì vào lại ở đầu kia
      for (const q of l.xe) { const [u, v, h] = l.t.tai(Math.min(q.s, l.t.dai)), g = q.loai === 1 ? Math.sin(q.s * 0.09 + q.i) * 0.16 : 0; ghi(q.i, X(u) - Math.sin(h) * g, -0.168, Z(v) - Math.cos(h) * g, h, 1, 0, 0, 1 - muot(xaMep(X(u), Z(v)), 22, 58)); }
    }
  }
  dung.forEach(([x, y, z, ry, s], i) => ghi(N0 + i, x, y, z, ry, s)); let anCu = 0; const quaBia = dung.map(([x, , z]) => { const v = Z(0) - z; return v > 117 && v < 151 && Math.abs(x) > 12.5 ? Math.sign(x) : 0; });

  let mua = 0;
  // dt: giây · p: trạng thái trời · nang: hướng nắng · an: phía dãy bia đang xem (−1, 1) hoặc 0
  function buoc(dt, p, nang, an = 0, yen = false) {
    const gap = 1 + 0.55 * mua; mua += (muot(p.mua, 0.12, 0.5) - mua) * (yen ? 1 : Math.min(1, dt * 0.9)); mats.oBay.userData.uO.value = mua; oDu.visible = mua > 0.01;
    if (an !== anCu) { anCu = an; dung.forEach((q, i) => (data[(N0 + i) * 8 + 4] = an && quaBia[i] === an ? 0 : q[4])); } // khách đứng trước dãy bia đang xem thì ẩn, ô cũng vậy
    for (let i = 0; i < N0; i++) diBo(N_[i], i, dt, gap, an); for (let q = dt; q > 0; q -= 0.05) chayXe(Math.min(q, 0.05), 1 - 0.28 * mua - 0.15 * muot(p.suong[0], 0.01, 0.03)); tam.needsUpdate = true;
    const cao = Math.max(0.22, nang.y), ro = kep(p.power / 5, 0, 1) * (1 - 0.75 * p.xam); lech.value.set((-nang.x / cao) * ro, (-nang.z / cao) * ro, 0.3 + 0.3 * ro, 0);
    uDen.value = Math.max(muot(p.lamp, 0.5, 2.6), 0.55 * mua, 0.6 * muot(p.suong[0], 0.012, 0.028)); den.visible = uDen.value > 0.01; uT.value += dt; uGioK.value = p.gio; uMuc.value = kep(uMuc.value + (p.mua > 0.1 || p.lamp > 2.4 || p.suong[0] > 0.02 ? -1 : 1) * (yen ? 1 : dt * 0.25), 0, 1); chim.visible = khoi.visible = uMuc.value > 0.01; uSang.value.copy(p.sun).multiplyScalar(0.02 + 0.006 * p.power);
  }
  return { nhom, buoc, vach, datSan: (f) => { sanCao = f; }, nguoi: N_, lan, data };
}
