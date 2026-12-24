// Mặt nước: phản chiếu phẳng dùng chung cho năm hồ (mọi hồ cùng cao độ nên chỉ cần vẽ lại cảnh một lần).
import * as THREE from 'three';
import { waterGeometry, WATER_Y } from './site.js';
import { shared, lampLit, troi, GLSL_GON } from './materials.js';

export function makeWater() {
  const rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType });
  const u = { uRefl: troi.uGuong, uProj: troi.uGuongM, uTime: shared.uTime, uMua: troi.uMua, uHor: troi.uChan, uZen: troi.uDinh, uBody: { value: new THREE.Color() } };
  troi.uGuong.value = rt.texture;
  const mat = new THREE.MeshStandardMaterial({ color: '#5d7030', roughness: 0.35, envMapIntensity: 0.25 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uProj;\nvarying vec4 vRP;\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq = modelMatrix * vec4(transformed, 1.0); vW = wq.xyz; vRP = uProj * wq;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uRefl; uniform float uTime, uMua; ${GLSL_GON} uniform vec3 uHor, uZen, uBody; varying vec4 vRP; varying vec3 vW;
      vec2 gr(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.xx + p.yx) * p.xy) * 2. - 1.; }
      float pn(vec2 p){ vec2 i = floor(p), f = fract(p), k = f * f * (3. - 2. * f); return mix(mix(dot(gr(i), f), dot(gr(i + vec2(1,0)), f - vec2(1,0)), k.x), mix(dot(gr(i + vec2(0,1)), f - vec2(0,1)), dot(gr(i + 1.), f - 1.), k.x), k.y); }
      float wv(vec2 p, float fine){ return pn(p * .9 + uTime * .16) + fine * (.5 * pn(p * 2.3 - uTime * .22) + .25 * pn(p * 5.1 + uTime * .3)); }`)
      .replace('#include <opaque_fragment>', `
      { vec2 e = vec2(.06, 0.); float dist = length(vViewPosition), fine = 1. / (1. + dist * dist * .0006), amp = .0065 / (1. + dist * .012), h = wv(vW.xz, fine);
        vec2 g = vec2(wv(vW.xz + e.xy, fine) - h, wv(vW.xz + e.yx, fine) - h) / e.x;
        vec2 mu = uMua > .001 ? gon(vW.xz * .8, uTime) * uMua / (1. + dist * dist * .0009) : vec2(0.); g += mu * 1.1;
        vec4 rr = texture2D(uRefl, vRP.xy / vRP.w + g * amp);
        float c = clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0., 1.), tilt = clamp(c + (g.x + g.y) * .035, 0., 1.), f = .22 + .78 * pow(1. - c, 3.);
        vec3 refl = rr.rgb + mix(uHor, uZen, pow(tilt, .5)) * (1. - rr.a) + max(0., mu.x + mu.y) * .22 * uHor;
        outgoingLight = min(outgoingLight, vec3(1.15, .86, .6)) * uBody;
        vec3 body = mix(outgoingLight, outgoingLight * (.86 + .5 * pn(vW.xz * .17)), .8);
        outgoingLight = mix(body, refl, clamp(f + g.x * .05, 0., 1.)); }
      #include <opaque_fragment>`);
  };
  lampLit(mat);
  const mesh = new THREE.Mesh(waterGeometry(), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = WATER_Y; mesh.receiveShadow = true; mesh.updateMatrixWorld();
  mesh.name = 'nước';

  const cam = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), look = new THREE.Vector3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), size = new THREE.Vector2();
  let matGuong = WATER_Y; const flip = (v) => v.setY(2 * matGuong - v.y);
  mesh.geometry.computeBoundingBox();
  const boxes = []; { const p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i += 4) { const b = new THREE.Box3(); for (let j = 0; j < 4; j++) b.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i + j).applyMatrix4(mesh.matrixWorld)); boxes.push(b); } }

  // Vẽ cảnh soi gương vào rt; bỏ qua khi không có hồ nào trong khung nhìn. cao: cao độ mặt gương (sân ướt thì soi ở mặt sân, luôn vẽ)
  function render(renderer, scene, camera, hidden = [], cao = WATER_Y) {
    if (camera.position.y < cao + 0.1) return false; matGuong = cao;
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    if (cao === WATER_Y && !boxes.some((b) => fr.intersectsBox(b))) return false;
    renderer.getDrawingBufferSize(size); const w = Math.max(16, Math.round(size.x * 0.5)), h = Math.max(16, Math.round(size.y * 0.5));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.position.copy(camera.position); flip(cam.position);
    camera.getWorldDirection(look).add(camera.position); flip(look);
    cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); cam.up.y *= -1;
    cam.lookAt(look); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    u.uProj.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // mặt cắt gần xiên trùng mặt nước để không vẽ phần nằm dưới nước
    plane.set(new THREE.Vector3(0, 1, 0), -cao - 0.02).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    const bg = scene.background, old = renderer.getRenderTarget(), ca = renderer.getClearAlpha(); scene.background = null; renderer.setClearAlpha(0); mesh.visible = false; troi.uGuong.value = null; const uo = troi.uUot.value; troi.uUot.value = 0; for (const o of hidden) o.visible = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old);
    scene.background = bg; renderer.setClearAlpha(ca); mesh.visible = true; troi.uGuong.value = rt.texture; troi.uUot.value = uo; for (const o of hidden) o.visible = true;
    return true;
  }
  return { mesh, render, sky: (hor, zen, body) => { u.uHor.value.set(hor); u.uZen.value.set(zen); u.uBody.value.set(body); } };
}
