// Đo phần nào tốn GPU nhất bằng cách tắt từng thứ một. node scripts/profile.mjs <góc nhìn>
import puppeteer from 'puppeteer-core';
const view = process.argv[2] ?? 'front', guard = setTimeout(() => { console.error('quá 70 giây, dừng'); process.exit(2); }, 70000);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('lỗi:', e.message));
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'load' }); await page.waitForFunction('window.__app?.ready', { timeout: 45000 });
  console.log(await page.evaluate(async (view) => {
    const a = window.__app, { THREE } = a, gl = a.renderer.getContext(), px = new Uint8Array(4), out = {}; a.renderer.setAnimationLoop(null); a.setView(view, true); a.quality?.(1);
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), time = (fn, n = 12) => { fn(); fn(); sync(); const t = performance.now(); for (let i = 0; i < n; i++) { fn(); sync(); } return +((performance.now() - t) / n).toFixed(1); };
    for (let i = 0; i < 4; i++) a.frame(); sync();
    const fb = new Uint16Array(4), rsync = (rt) => a.renderer.readRenderTargetPixels(rt, 0, 0, 1, 1, fb), timeRT = (rt, n = 10) => { const f = to(rt); f(); f(); rsync(rt); const t = performance.now(); for (let i = 0; i < n; i++) { f(); rsync(rt); } return +((performance.now() - t) / n).toFixed(1); };
    const direct = () => { a.renderer.setRenderTarget(null); a.renderer.render(a.scene, a.camera); }, d = a.camera.position.distanceTo(a.controls.target), post = () => a.post.render(a.scene, a.camera, d);
    const rt4 = new THREE.WebGLRenderTarget(1600, 900, { type: THREE.HalfFloatType, samples: 4 }), rt0 = new THREE.WebGLRenderTarget(1600, 900, { type: THREE.HalfFloatType }), to = (rt) => () => { a.renderer.setRenderTarget(rt); a.renderer.clear(); a.renderer.render(a.scene, a.camera); a.renderer.setRenderTarget(null); };
    out['vẽ thẳng'] = time(direct); out['vào RT không MSAA'] = timeRT(rt0); out['vào RT MSAA 4x'] = timeRT(rt4);
    const rt4d = new THREE.WebGLRenderTarget(1600, 900, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1600, 900, THREE.UnsignedIntType) }); out['MSAA 4x + depthTexture'] = timeRT(rt4d);
    const rt2d = new THREE.WebGLRenderTarget(1600, 900, { type: THREE.HalfFloatType, samples: 2, depthTexture: new THREE.DepthTexture(1600, 900, THREE.UnsignedIntType) }); out['MSAA 2x + depthTexture'] = timeRT(rt2d);
    const rt1d = new THREE.WebGLRenderTarget(1600, 900, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1600, 900, THREE.UnsignedIntType) }); out['không MSAA + depthTexture'] = timeRT(rt1d);
    for (const [n, set] of Object.entries({ ao: 0, dof: 0 })) { const o = a.post.params[n]; a.post.params[n] = set; out[`hậu kỳ, bỏ ${n}`] = time(post); a.post.params[n] = o; } out['cả hậu kỳ'] = time(post);
    const sets = {}; a.world.root.traverse((m) => { if (!m.isMesh) return; const n = m.material === a.world.mats.leaf ? 'lá' : m.userData.tile ? 'ngói' : m.name.startsWith('ground') ? 'đất' : m.name.startsWith('người') || m.name.startsWith('phố') ? 'người+phố' : m.name.startsWith('cây') || m.name.startsWith('vườn') ? 'cây khác' : 'nhà'; (sets[n] ??= []).push(m); });
    for (const [n, list] of Object.entries(sets)) { const on = list.filter((m) => m.visible); on.forEach((m) => (m.visible = false)); out[`bỏ ${n}`] = time(direct); on.forEach((m) => (m.visible = true)); }
    a.light.sun.castShadow = false; out['bỏ bóng đổ'] = time(direct, 6); a.light.sun.castShadow = true;
    const flat = new THREE.MeshBasicMaterial(); a.scene.overrideMaterial = flat; out['chỉ hình khối'] = time(direct); a.scene.overrideMaterial = null;
    return JSON.stringify(out, null, 1);
  }, view));
} finally { clearTimeout(guard); await browser.close(); }
