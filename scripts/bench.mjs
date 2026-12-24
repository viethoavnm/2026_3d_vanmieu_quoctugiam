// Đo thời gian GPU thật của từng phần (ép đồng bộ bằng readPixels), chạy với server dev đang bật.
//   node scripts/bench.mjs [--size=1600x900] [--dpr=1] [--views=khueVan,front]
import puppeteer from 'puppeteer-core';
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split('=').slice(1).join('=');
const [w, h] = opt('size', '1600x900').split('x').map(Number), dpr = +opt('dpr', '1'), views = opt('views', 'overview,front,khueVan,daiThanh').split(',');
const guard = setTimeout(() => { console.error('quá 70 giây, dừng'); process.exit(2); }, 70000);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => console.log('lỗi:', e.message));
  await page.goto(opt('url', 'http://127.0.0.1:5173/?troi=quang&bay=0'), { waitUntil: 'load' }); await page.waitForFunction('window.__app?.ready', { timeout: 45000 });
  for (const v of views) console.log(v.padEnd(10), await page.evaluate(async (v) => {
    const a = window.__app, gl = a.renderer.getContext(), px = new Uint8Array(4); a.renderer.setAnimationLoop(null); a.setView(v, true); a.quality?.(1);
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), time = (fn, n = 14) => { fn(); sync(); const t = performance.now(); for (let i = 0; i < n; i++) { fn(); sync(); } return +((performance.now() - t) / n).toFixed(1); };
    for (let i = 0; i < 4; i++) a.frame(); sync();
    const d = a.camera.position.distanceTo(a.controls.target), out = { khung: time(a.frame) };
    out.phanChieu = time(() => a.world.reflect(a.renderer, a.scene, a.camera)); out.canhVaHauKy = time(() => a.post.render(a.scene, a.camera, d));
    out.veThang = time(() => { a.renderer.setRenderTarget(null); a.renderer.render(a.scene, a.camera); }); out.bong = time(() => { a.renderer.shadowMap.needsUpdate = true; a.renderer.setRenderTarget(null); a.renderer.render(a.scene, a.camera); }, 5);
    return JSON.stringify(out);
  }, v));
} finally { clearTimeout(guard); await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); }
process.exit();
