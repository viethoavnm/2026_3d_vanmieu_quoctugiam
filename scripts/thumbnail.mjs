// Dựng ảnh thu nhỏ khi chia sẻ liên kết (1200x630) và biểu tượng trang vào public/. Cần server dev đang chạy.
//   node scripts/thumbnail.mjs [--url=http://127.0.0.1:5173/] [--goc=x,y,z/tx,ty,tz] [--ra=public]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const url = new URL(opt('url', 'http://127.0.0.1:5173/')), ra = opt('ra', 'public');
const [pos, target] = opt('goc', '10,3.6,-13/5.4,6.5,22').split('/').map((s) => s.split(',').map(Number));
url.search = '?troi=quang&bay=0';
mkdirSync(ra, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'],
});
const guard = setTimeout(() => { console.error('quá 80 giây, dừng'); process.exit(2); }, 80000);
try {
  // cảnh đêm, chụp gấp đôi rồi thu lại cho mịn
  const canh = await browser.newPage();
  await canh.setViewport({ width: 1200, height: 630, deviceScaleFactor: 2 });
  await canh.goto(url.href, { waitUntil: 'load' });
  await canh.waitForFunction('window.__app?.ready', { timeout: 45000 });
  await canh.addStyleTag({ content: 'body > :not(#scene) { display: none !important; }' });
  await canh.evaluate(async (v) => {
    const a = window.__app; a.quality?.(2); a.setTime('dem'); a.setView(v, true);
    for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
  }, { pos, target });
  const anh = await canh.screenshot({ type: 'png', encoding: 'base64' });

  const trang = await browser.newPage();
  await trang.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await trang.setContent(`<style>
    body { margin: 0; width: 1200px; height: 630px; position: relative; overflow: hidden; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #f8efdf; }
    img { width: 100%; height: 100%; display: block; filter: brightness(1.22) saturate(1.06); }
    i { position: absolute; inset: 0; background: linear-gradient(90deg, rgb(12 15 34 / .9) 0, rgb(12 15 34 / .72) 34%, rgb(12 15 34 / 0) 62%); }
    div { position: absolute; left: 64px; top: 50%; transform: translateY(-50%); }
    b { display: block; font-size: 82px; line-height: 1.12; font-weight: 720; letter-spacing: -.02em; }
    span { display: block; margin-top: 26px; font-size: 36px; line-height: 1.35; font-weight: 560; color: #f2b258; }
  </style><img src="data:image/png;base64,${anh}"><i></i><div><b>Văn Miếu<br>Quốc Tử Giám</b><span>Mô hình 3D và 82 bia tiến sĩ</span></div>`, { waitUntil: 'load' });
  await trang.screenshot({ path: `${ra}/thumbnail.jpg`, type: 'jpeg', quality: 86 });

  // biểu tượng: sao Khuê trên nền son; bản cho iPhone để góc vuông vì máy tự bo
  for (const [ten, co, bo] of [['favicon', 96, 6], ['apple-touch-icon', 180, 0]]) {
    await trang.setViewport({ width: co, height: co, deviceScaleFactor: 1 });
    await trang.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${bo}" fill="#8e2219"/><circle cx="16" cy="16" r="7" fill="none" stroke="#f0d9a0" stroke-width="3"/></svg>`);
    await trang.screenshot({ path: `${ra}/${ten}.png`, omitBackground: true });
  }
  console.log(`đã ghi ${ra}/thumbnail.jpg, favicon.png, apple-touch-icon.png`);
} finally {
  clearTimeout(guard);
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]);
}
process.exit();
