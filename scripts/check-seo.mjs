// Kiểm tra SEO trên bản build: npm run build && npm run preview, rồi
//   node scripts/check-seo.mjs [--url=http://127.0.0.1:4173/] [--anh=thư-mục-lưu-ảnh]
import puppeteer from 'puppeteer-core';

const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const url = opt('url', 'http://127.0.0.1:4173/'), anh = opt('anh', ''); let hong = 0;
const thu = (ten, dat, them = '') => { if (!dat) hong++; console.log(dat ? 'đạt ' : 'HỎNG', ten, them); };
const chrome = (args) => puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args });

// 1. bản HTML gốc, chưa chạy mã
const r = await fetch(url), html = await r.text(), byte = Buffer.byteLength(html), lay = (re) => re.exec(html)?.[1] ?? '';
const title = lay(/<title>(.*?)<\/title>/), mota = lay(/<meta name="description" content="(.*?)"/), goc = lay(/<link rel="canonical" href="(.*?)"/), hinh = lay(/<meta property="og:image" content="(.*?)"/);
thu('trang trả về 200', r.status === 200);
thu('Googlebot đọc hết trang (dưới 2 MB chưa nén)', byte < 2e6, `${(byte / 1e6).toFixed(2)} MB`);
thu('tiêu đề 30–60 ký tự', title.length >= 30 && title.length <= 60, `${title.length}: ${title}`);
thu('mô tả 120–160 ký tự', mota.length >= 120 && mota.length <= 160, String(mota.length));
thu('canonical là địa chỉ https', goc.startsWith('https://'), goc || 'thiếu');
thu('og:image cùng tên miền', !!goc && hinh.startsWith(goc), hinh);
thu('thẻ và phần chữ đứng trước mã', html.indexOf('og:image') < 5000 && html.indexOf('id="gioithieu"') < html.indexOf('<script type="module"'));
thu('không chặn lập chỉ mục', !/noindex/i.test(html.slice(0, html.indexOf('<script type="module"'))) && !/noindex/i.test(r.headers.get('x-robots-tag') ?? ''));
let ld = null; try { ld = JSON.parse(lay(/<script type="application\/ld\+json">(.*?)<\/script>/)); } catch {} thu('JSON-LD đọc được', ld?.['@graph']?.length === 2);

// 2. các tệp đi kèm
const tep = async (t) => { const q = await fetch(new URL(t, url)); return { q, b: Buffer.from(await q.arrayBuffer()), kieu: q.headers.get('content-type') ?? '' }; };
const robots = await tep('robots.txt'), map = await tep('sitemap.xml');
thu('robots.txt cho phép và trỏ tới sitemap', robots.kieu.startsWith('text/plain') && /Allow: \//.test(robots.b) && robots.b.includes(`Sitemap: ${goc}sitemap.xml`));
thu('sitemap.xml chứa canonical', /xml/.test(map.kieu) && map.b.includes(`<loc>${goc}</loc>`));

// 3. trang sau khi chạy: có WebGL, không WebGL, tắt JavaScript
const doc = () => { const g = document.getElementById('gioithieu'); return { hien: getComputedStyle(g).display !== 'none', chu: document.body.innerText, h1: document.querySelectorAll('h1').length, h1Hien: !!document.querySelector('h1')?.offsetParent, ngang: document.documentElement.scrollWidth <= innerWidth }; };
const cao = await chrome(['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']), p = await cao.newPage();
await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction('window.__app?.ready', { timeout: 45000 });
const co = await p.evaluate(doc); thu('có WebGL: sa bàn chạy, phần chữ ẩn', !co.hien && co.h1 === 1);
const kich = await p.evaluate(async (ds) => Promise.all(ds.map(async (s) => { const i = new Image(); i.src = s; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; })), ['thumbnail.jpg', 'favicon.png', 'apple-touch-icon.png']);
thu('ảnh thu nhỏ và biểu tượng đúng cỡ', kich.join() === '1200x630,96x96,180x180', kich.join(' '));
await cao.close();

const thap = await chrome(['--disable-gpu', '--disable-3d-apis', '--disable-software-rasterizer']);
for (const [ten, w, h, js] of [['máy tính', 1280, 800, true], ['điện thoại', 390, 844, true], ['tắt JavaScript', 1280, 800, false]]) {
  const t = await thap.newPage(); await t.setJavaScriptEnabled(js); await t.setViewport({ width: w, height: h, isMobile: w < 600, hasTouch: w < 600 });
  await t.goto(url, { waitUntil: 'load' }); if (js) await t.waitForSelector('[data-khong3d]', { timeout: 15000 }).catch(() => {});
  const k = await t.evaluate(doc); thu(`không WebGL, ${ten}: đọc được phần giới thiệu`, k.hien && k.chu.includes('Khuê Văn Các') && k.chu.includes('1070') && k.ngang && (!js || (k.h1 === 1 && k.h1Hien)));
  if (anh) await t.screenshot({ path: `${anh}/khong-webgl-${w}${js ? '' : '-js'}.png` }); await t.close();
}
await thap.close();
console.log(hong ? `${hong} mục hỏng` : 'tất cả đạt'); process.exit(hong ? 1 : 0);
