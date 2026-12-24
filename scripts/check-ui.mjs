// Thử giao diện bằng chuột, phím và cảm ứng thật (cần server đang chạy).
//   node scripts/check-ui.mjs <desktop|phone|flight|size|an> [--url=] [--out=<thư mục ảnh>]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2), what = args.find((a) => !a.startsWith('--')) ?? 'desktop';
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const goc = opt('url', 'http://127.0.0.1:5173/'), url = goc + (goc.includes('?') ? '' : '?troi=quang&bay=0'), out = opt('out', '');
if (out) mkdirSync(out, { recursive: true });
const guard = setTimeout(() => { console.error('quá 85 giây, dừng'); process.exit(2); }, 85000);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(`${pass ? 'đạt ' : 'HỎNG'}  ${name}${info === '' ? '' : `  (${typeof info === 'string' ? info : JSON.stringify(info)})`}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [];

async function open(size, { dpr = 1, touch = false, calm = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: size[0], height: size[1], deviceScaleFactor: dpr, isMobile: touch, hasTouch: touch });
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('console', (m) => ['error', 'warn'].includes(m.type()) && errors.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction('window.__app?.ready && getComputedStyle(document.getElementById("load")).visibility === "hidden"', { timeout: 45000 });
  return page;
}
const cam = (page) => page.evaluate(() => { const a = window.__app; return { p: a.camera.position.toArray(), t: a.controls.target.toArray(), d: a.camera.position.distanceTo(a.controls.target), az: a.controls.getAzimuthalAngle() }; });
const gap = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
// chờ tới khi máy quay đứng yên
async function settle(page, max = 6000) { let a = await cam(page); for (const t0 = Date.now(); Date.now() - t0 < max; ) { await wait(120); const b = await cam(page); if (gap(a.p, b.p) < 0.02 && !(await page.evaluate(() => window.__app.bay))) return b; a = b; } return a; }
const title = (page) => page.$eval('#caption h2', (e) => e.textContent);
const screenOf = (page, name) => page.evaluate(async (name) => { const a = window.__app, { NAMES } = await import('/src/ui.js'), { X, Z } = await import('/src/layout.js'), n = NAMES.find((q) => q[0] === name), v = new a.THREE.Vector3(X(n[1]), n[3] * 0.55, Z(n[2])).project(a.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; }, name);
const boxes = (page) => page.evaluate(() => { const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5, r = (e) => e.getBoundingClientRect(), P = ['intro', 'tools', 'plan'].map((i) => document.getElementById(i)), bad = []; if (innerWidth <= 760) P.push(document.getElementById('troi'), document.getElementById('anhien'));
  P.forEach((a, i) => { const q = r(a); if (q.left < 0 || q.top < 0 || q.right > innerWidth + 0.5 || q.bottom > innerHeight + 0.5) bad.push(`${a.id} tràn màn hình`); P.slice(i + 1).forEach((b) => hit(q, r(b)) && bad.push(`${a.id} đè ${b.id}`)); });
  const tags = [...document.querySelectorAll('#names span.show:not(.tip)')]; tags.forEach((a, i) => { P.forEach((b) => hit(r(a), r(b)) && bad.push(`nhãn ${a.textContent} đè ${b.id}`)); tags.forEach((b) => { if (a === b) return; const p = r(a), pole = { left: p.left + p.width / 2 - 1, right: p.left + p.width / 2 + 1, top: p.bottom, bottom: p.bottom + 16 }; if (hit(p, r(b)) || hit(pole, r(b))) bad.push(`nhãn ${a.textContent} đè ${b.textContent}`); }); });
  for (const b of document.querySelectorAll('#tools button:not(#anhien), #places button, #troi b, #anhien span')) { const g = document.createRange(); g.selectNodeContents(b); if (b.scrollWidth > b.clientWidth + 1 || new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size > 1) bad.push(`chữ tràn nút ${b.textContent}`); }
  return { bad, tags: tags.length, free: Math.round(r(P[2]).top - r(P[0]).bottom) }; });

const T = {
  async desktop() {
    const page = await open([1440, 900]), near = async (id) => page.evaluate((id) => { const a = window.__app; return a.camera.position.distanceTo(a.resolve(id).pos) / a.camera.position.distanceTo(a.controls.target); }, id);
    await settle(page); ok('bay mở đầu dừng đúng toàn cảnh', (await near('overview')) < 0.01, (await near('overview')).toFixed(4));
    await page.click('[data-toggle=names]'); await wait(500); let b = await boxes(page);
    ok('bật tên công trình, nhãn không đè nhau', b.tags >= 5 && !b.bad.length, b); if (out) await page.screenshot({ path: `${out}/ten.jpg`, type: 'jpeg', quality: 90 });
    for (const [id, name] of [['khueVan', 'Khuê Văn Các'], ['thaiHoc', 'Thái Học']]) {
      const h = (await page.$$('#places button')); for (const e of h) if ((await e.evaluate((x) => x.textContent)) === name) await e.click();
      await settle(page); await wait(450); b = await boxes(page);
      ok(`bấm "${name}" bay tới đúng góc`, (await near(id)) < 0.01 && (await title(page)) === name, `${(await near(id)).toFixed(3)}, chú thích: ${await title(page)}`);
      ok(`nhãn ở ${name} không đè nhau`, !b.bad.length, b); if (out) await page.screenshot({ path: `${out}/ten-${id}.jpg`, type: 'jpeg', quality: 90 });
    }
    await page.click('#map button[aria-label="Khuê Văn Các"]'); await settle(page); await wait(400);
    let [x, y] = await screenOf(page, 'Khuê Văn Các'); await page.mouse.move(x - 4, y); await page.mouse.move(x, y); await wait(120);
    ok('rê chuột hiện tên', (await page.$eval('.tip', (e) => e.classList.contains('show') && e.textContent)) === 'Khuê Văn Các' && (await page.$eval('#scene', (e) => e.classList.contains('hit'))));
    let a = await cam(page); await page.mouse.click(x, y); await wait(300); let c = await settle(page); ok('bấm vào công trình thì máy tiến tới', gap(a.p, c.p) > 1 && (await title(page)) === 'Khuê Văn Các', { d: [a.d.toFixed(1), c.d.toFixed(1)] });
    a = await cam(page); await page.mouse.move(720, 420); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(720 + i * 22, 420 + i * 4); await wait(16); } await page.mouse.up(); c = await settle(page);
    ok('kéo chuột xoay quanh, không nhảy góc', Math.abs(a.az - c.az) > 0.2 && Math.abs(a.d - c.d) < 0.5, { xoay: (c.az - a.az).toFixed(2) });
    a = c; await page.mouse.move(720, 420); for (let i = 0; i < 4; i++) { await page.mouse.wheel({ deltaY: -240 }); await wait(40); } c = await settle(page); ok('cuộn để phóng to', c.d < a.d * 0.9, [a.d.toFixed(1), c.d.toFixed(1)]);
    await page.evaluate(() => window.__app.go('overview')); await wait(500); await page.mouse.wheel({ deltaY: 60 }); await wait(150); a = await settle(page); ok('cuộn giữa chừng thì dừng bay', a.d < 420 && a.d > 20, a.d.toFixed(0));
    for (const [t, n] of [['chieu', 'Chiều'], ['dem', 'Đêm'], ['ngay', 'Ngày']]) { await page.click(`#time [data-time=${t}]`); await wait(80); ok(`đổi sang ${n}`, await page.evaluate((t) => window.__app.troi.buoi === t && document.body.dataset.time === t && document.querySelectorAll('#time [aria-pressed=true]').length === 1, t)); }
    await page.click('[data-toggle=dof]'); ok('tắt nhoè nền', (await page.evaluate(() => window.__app.post.params.dof)) === 0); await page.click('[data-toggle=dof]');
    a = await cam(page); await page.click('[data-toggle=bay]'); await wait(2600); c = await cam(page); await page.click('[data-toggle=bay]'); await wait(400); const s0 = await cam(page); await wait(300); const s1 = await cam(page); ok('tự bay bật rồi tắt được', gap(a.p, c.p) > 1 && gap(s0.p, s1.p) < 0.02, { daBay: gap(a.p, c.p).toFixed(1) });
    await page.evaluate(() => document.activeElement.blur()); const order = []; for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement.textContent.slice(0, 18) || document.activeElement.tagName)); if (order.at(-1) === 'Đại Thành') break; }
    const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle); await page.keyboard.press('Enter'); await settle(page); await wait(400); ok('đi bằng phím Tab, Enter để bay', order.at(-1) === 'Đại Thành' && ring === 'solid' && (await title(page)) === 'Đại Thành', order.join(' › '));
    const n0 = await page.evaluate(() => { const r = window.__app.renderer; window.__n = 0; const f = r.render.bind(r); r.render = (...q) => { window.__n++; return f(...q); }; return 0; }); void n0; await wait(400); const live = await page.evaluate(() => { const n = window.__n; window.__n = 0; return n; }); await wait(20500); await page.evaluate(() => (window.__n = 0)); await wait(400); const idle = await page.evaluate(() => window.__n); ok('đứng yên thì vẽ thưa hơn', idle < live * 0.75, { live, idle });
  },
  async phone() {
    const page = await open([390, 844], { dpr: 3, touch: true }), cdp = await page.createCDPSession(), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await settle(page); let b = await boxes(page); ok('bố cục điện thoại không chồng lấn', !b.bad.length, b); if (out) await page.screenshot({ path: `${out}/dt-toan-canh.jpg`, type: 'jpeg', quality: 88 });
    await page.tap('#caption h2 button'); await wait(120); ok('chạm để mở chú thích', await page.$eval('#caption p', (e) => e.offsetHeight > 40)); b = await boxes(page); ok('chú thích mở không đè bảng khác', !b.bad.length, b); if (out) await page.screenshot({ path: `${out}/dt-chu-thich.jpg`, type: 'jpeg', quality: 88 });
    await page.tap('#caption h2 button'); await page.tap('#time [data-time=dem]'); await page.tap('[data-toggle=names]'); await wait(500); b = await boxes(page); ok('đêm và nhãn trên điện thoại', !b.bad.length && b.tags >= 3, b);
    for (const e of await page.$$('#places button')) if ((await e.evaluate((x) => x.textContent)) === 'Đại Thành') { await e.evaluate((x) => x.scrollIntoView({ inline: 'center' })); await wait(200); await e.tap(); } await settle(page); await wait(500); ok('chạm tên khu ở cuối hàng', (await title(page)) === 'Đại Thành'); if (out) await page.screenshot({ path: `${out}/dt-dem.jpg`, type: 'jpeg', quality: 88 });
    let a = await cam(page); await touch('touchStart', [[195, 350]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[195 + i * 14, 350]]); await wait(16); } await touch('touchEnd', []); let c = await settle(page); ok('vuốt một ngón để xoay', Math.abs(a.az - c.az) > 0.15, (c.az - a.az).toFixed(2));
    a = c; await touch('touchStart', [[170, 350], [220, 350]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[170 - i * 8, 350], [220 + i * 8, 350]]); await wait(16); } await touch('touchEnd', []); c = await settle(page); ok('chụm hai ngón để phóng to', c.d < a.d * 0.85, [a.d.toFixed(0), c.d.toFixed(0)]);
    await page.evaluate(() => window.__app.setView('daiThanh')); await wait(200); const [x, y] = await screenOf(page, 'Đại Bái Đường'); a = await cam(page); await page.touchscreen.tap(x, y); await wait(300); c = await settle(page); ok('chạm vào công trình', gap(a.p, c.p) > 2 && gap(a.t, c.t) > 1, [x | 0, y | 0]);
    await wait(2500); ok('độ phân giải tự chỉnh trong khoảng cho phép', await page.evaluate(() => { const r = window.__app.renderer.getPixelRatio(); return r >= 0.6 && r <= 2; }), await page.evaluate(() => window.__app.renderer.getPixelRatio()));
    const calm = await open([1280, 720], { calm: true }); const v = await calm.evaluate(() => window.__app.camera.position.distanceTo(new window.__app.THREE.Vector3(...window.__app.VIEWS.overview.pos))); await calm.evaluate(() => window.__app.go('khueVan')); await wait(120); const w = await calm.evaluate(() => window.__app.camera.position.distanceTo(new window.__app.THREE.Vector3(...window.__app.VIEWS.khueVan.pos))); ok('chế độ giảm chuyển động: đổi góc tức thì', v < 1 && w < 1, [v.toFixed(2), w.toFixed(2)]);
  },
  // nút ẩn, hiện giao diện
  async an() {
    const hien = (page) => page.evaluate(() => ['intro', 'tools', 'plan', 'bia', 'names', 'time', 'troi', 'toggles'].filter((i) => { const s = getComputedStyle(document.getElementById(i)); return s.visibility !== 'hidden' && s.display !== 'none' && (i !== 'bia' || 'bia' in document.body.dataset); })), nut = (page) => page.evaluate(() => { const e = document.getElementById('anhien'), r = e.getBoundingClientRect(); return { chu: e.textContent, trong: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, bam: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), cao: r.height, mo: +getComputedStyle(e).opacity }; });
    const page = await open([1440, 900]); await settle(page); await wait(900); const du = (await hien(page)).join(); await page.click('[data-toggle=names]');
    await page.click('#anhien'); await wait(500); let h = await hien(page), n = await nut(page); ok('bấm nút thì ẩn hết, chỉ còn nút ở góc', !h.length && n.chu === 'Hiện giao diện' && n.trong && n.bam && n.mo === 1, { h, n });
    await page.mouse.move(700, 450); await wait(3700); n = await nut(page); ok('để yên thì nút mờ đi', n.mo < 0.5, n.mo); await page.mouse.move(720, 460); await wait(600); ok('động chuột thì nút rõ lại', (await nut(page)).mo === 1);
    await page.evaluate(() => document.activeElement.blur()); const toi = new Set(); for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); toi.add(await page.evaluate(() => document.activeElement.id || document.activeElement.tagName)); } ok('phím Tab chỉ tới nút này', toi.has('anhien') && [...toi].every((i) => ['anhien', 'BODY'].includes(i)), [...toi]); await page.focus('#anhien'); await page.keyboard.press('Enter'); await wait(500); ok('bấm lại thì hiện đủ như cũ', (await hien(page)).join() === du, du);
    await page.keyboard.press('h'); await wait(400); h = await hien(page); await page.keyboard.press('h'); await wait(400); ok('phím H ẩn rồi hiện', !h.length && (await hien(page)).join() === du);
    await page.click('#mo'); await wait(500); await page.focus('#tim'); await page.keyboard.type('hhh'); await wait(200); ok('gõ chữ h khi tìm kiếm thì không ẩn', (await hien(page)).includes('bia') && (await page.$eval('#tim', (e) => e.value)) === 'hhh');
    await page.evaluate(() => { document.getElementById('tim').blur(); window.__app.tra.mo(9); }); await settle(page); await wait(400); const lech = () => page.evaluate(() => { const a = window.__app, v = a.controls.target.clone().project(a.camera); return Math.round((v.x * 0.5 + 0.5) * innerWidth - innerWidth / 2); }), x0 = await lech();
    await page.click('#anhien'); await wait(1400); h = await hien(page); const x1 = await lech(); ok('đang xem bia thì ẩn cả bảng, bia về giữa màn hình', !h.length && x0 > 100 && Math.abs(x1) < 25, { h, x0, x1 }); if (out) await page.screenshot({ path: `${out}/an-bia.jpg`, type: 'jpeg', quality: 88 });
    await page.click('#anhien'); await wait(1400); ok('hiện lại thì bảng bia còn nguyên', (await hien(page)).includes('bia') && Math.abs((await lech()) - x0) < 25);
    for (const [w, h2] of [[390, 844], [360, 640], [320, 568]]) {
      const p = await open([w, h2], { touch: true, calm: true }); await wait(1200); const rong = await p.evaluate(() => { const a = document.getElementById('anhien'), b = document.getElementById('troi'), c = b.querySelector('b'); b.classList.add('ngau'); let it = 1e9; for (const t of [...b.querySelectorAll('option')].slice(1)) { c.textContent = t.text; it = Math.min(it, b.getBoundingClientRect().left - a.getBoundingClientRect().right); } return Math.round(it); });
      await p.tap('#anhien'); await wait(300); const g = await hien(p), m = await nut(p); if (out) await p.screenshot({ path: `${out}/an-${w}.jpg`, type: 'jpeg', quality: 88 }); await p.tap('#anhien'); await wait(300); ok(`${w}×${h2}: chạm để ẩn, chạm lại để hiện, không đè ô thời tiết`, rong >= 4 && !g.length && m.trong && m.bam && m.cao >= 40 && (await hien(p)).length > 4, { rong, g, m }); await p.close();
    }
  },
  // mọi chặng bay giữa các khu: máy quay không được chui vào mái nhà hay xuống dưới đất
  async flight() {
    const page = await open([1280, 720]); await settle(page);
    const r = await page.evaluate(async () => {
      const a = window.__app, { NAMES, PLACES } = await import('/src/ui.js'), { X, Z } = await import('/src/layout.js'), { Vector3, Box3 } = a.THREE, bs = NAMES.map(([n, u, v, h, w, d]) => [n, new Box3(new Vector3(X(u) - w / 2 - 1, -1, Z(v) - d / 2 - 1), new Vector3(X(u) + w / 2 + 1, h + 1, Z(v) + d / 2 + 1))]), hits = new Set(); let low = 1e9, n = 0;
      a.renderer.setAnimationLoop(null); a.quality(0.3);
      for (const p of PLACES) for (const q of PLACES) if (p !== q) { a.setView(p.id); a.go(q.id); const t0 = performance.now(); for (let k = 0; k <= 32; k++) { a.frame(t0 + k * 95); n++; const c = a.camera.position; low = Math.min(low, c.y); for (const [name, b] of bs) if (b.containsPoint(c)) hits.add(`${p.name} → ${q.name}: ${name}`); } }
      const { goNear } = a; let seed = 7, was = -1; const rnd = (k) => (seed = (seed * 16807) % 2147483647) % k;
      a.setView('daiThanh'); for (let i = 0; i < 40; i++) { let j = rnd(bs.length); if (j === was) j = (j + 1) % bs.length; was = j; const [name, b] = bs[j]; const box = b.clone().expandByScalar(-1); goNear(box); const t0 = performance.now(), from = a.camera.position.clone(); for (let k = 0; k <= 32; k++) { a.frame(t0 + k * 95); n++; const c = a.camera.position; low = Math.min(low, c.y); for (const [x, q] of bs) if (q.containsPoint(c) && !q.containsPoint(from)) hits.add(`bấm ${name}: ${x}`); } if (a.camera.position.distanceTo(from) < 1e-3) hits.add(`bấm ${name}: không nhúc nhích`); }
      return { n, low: +low.toFixed(1), hits: [...hits] };
    });
    ok('82 chặng bay không xuyên công trình', !r.hits.length && r.low > 2, r);
  },
  async size() {
    const page = await open([1600, 900]); await settle(page); await page.click('[data-toggle=names]');
    for (const [w, h] of [[2560, 1440], [1600, 900], [1366, 768], [1280, 720], [1180, 820], [1024, 768], [820, 1180], [768, 1024], [761, 900], [700, 900], [430, 932], [390, 844], [360, 640], [320, 568], [844, 390], [932, 430]]) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await wait(250); await page.evaluate(() => window.__app.setView('overview')); await wait(650); const b = await boxes(page), fit = await page.evaluate(() => { const c = document.getElementById('scene'), a = window.__app; const R = (i) => document.getElementById(i).getBoundingClientRect(), top = innerWidth <= 760 ? R('intro').bottom : 0, low = innerWidth <= 760 ? R('tools').top : innerHeight, pts = [[-51, -182], [49, -182], [-51, 184], [49, 184]].map(([x, z]) => new a.THREE.Vector3(x, 1, z).project(a.camera)).map((v) => [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]);
        const inside = pts.every(([x, y]) => x > -2 && x < innerWidth + 2 && y > top - 2 && y < low + 2); return (c.clientWidth === innerWidth && c.clientHeight === innerHeight && Math.abs(a.camera.aspect - innerWidth / innerHeight) < 1e-3 && inside) || pts.map((p) => p.map(Math.round)).concat([[top, low].map(Math.round)]); });
      ok(`${w}×${h}`, !b.bad.length && fit === true, fit === true ? b : { ...b, moHinhRaNgoai: fit }); if (out && [820, 360, 844, 1024].includes(w)) await page.screenshot({ path: `${out}/co-${w}.jpg`, type: 'jpeg', quality: 86 });
    }
  },
};
try { await T[what](); const e = [...new Set(errors)]; ok('console sạch', !e.length, e.slice(0, 6).join(' | ')); } catch (e) { bad++; console.log('HỎNG  lỗi khi chạy:', e.message); } finally { await Promise.race([browser.close(), wait(3000)]); }
console.log(bad ? `${bad} mục hỏng` : 'tất cả đạt'); process.exit(bad ? 1 : 0);
