// Chụp ảnh sa bàn từ nhiều góc bằng Chrome không giao diện (cần server dev đang chạy).
//   node scripts/shot.mjs <thư mục> [--size=1600x900] [--dpr=1] [--ui=0] [--url=http://127.0.0.1:5173/] <góc nhìn...>
// Góc nhìn: tên trong VIEWS, hoặc ten=x,y,z/tx,ty,tz[/fov]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=').slice(1).join('=');
const [outDir, ...views] = args.filter((a) => !a.startsWith('--'));
const [w, h] = opt('size', '1600x900').split('x').map(Number);
const url = opt('url', 'http://127.0.0.1:5173/');
const js = opt('eval', '');
mkdirSync(outDir, { recursive: true });

const guard = setTimeout(() => { console.error('quá 80 giây, dừng'); process.exit(2); }, 80000);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: +opt('dpr', '1'), isMobile: w < 600, hasTouch: w < 600 });
  const errors = [];
  page.on('console', (m) => ['error', 'warn'].includes(m.type()) && errors.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction('window.__app?.ready', { timeout: 45000 }).catch(() => errors.push('không thấy __app.ready'));
  console.log('sẵn sàng sau', Date.now() - t0, 'ms');
  await page.evaluate((d) => window.__app.quality?.(d), +opt('dpr', '1'));
  if (js) await page.evaluate(js);
  if (opt('ui', '1') === '0') await page.addStyleTag({ content: '#intro,#tools,#plan,#credit,#names{display:none!important}' });
  await page.addStyleTag({ content: '#load{display:none!important}' });
  for (const v of views) {
    const [name, spec] = v.split('=');
    const view = spec
      ? (([p, t, f]) => ({ pos: p.split(',').map(Number), target: t.split(',').map(Number), fov: f ? +f : undefined }))(spec.split('/'))
      : name;
    const info = await page.evaluate(async (view) => {
      const a = window.__app;
      a.setView(view, true);
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      for (let i = 0; i < 6; i++) await frame();
      const t = performance.now();
      for (let i = 0; i < 12; i++) await frame();
      const i = a.stats?.() ?? a.renderer.info.render;
      return { ms: +((performance.now() - t) / 12).toFixed(1), calls: i.calls, tris: i.triangles };
    }, view);
    if (opt('wait', '0') !== '0') await new Promise((r) => setTimeout(r, +opt('wait', '0')));
    await page.screenshot({ path: `${outDir}/${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name.padEnd(12), JSON.stringify(info));
  }
  console.log(errors.length ? [...new Set(errors)].slice(0, 12).join('\n') : 'console sạch');
} finally {
  clearTimeout(guard);
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]);
}
process.exit();
