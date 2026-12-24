// Thử phần sống động: thời tiết tự đổi, người và xe, máy quay tự bay, ô chọn thời tiết (cần server đang chạy).
//   node scripts/check-troi.mjs <doi|di|bay|tay|dt|yen> [--url=]
import puppeteer from 'puppeteer-core';

const what = process.argv[2], url = (process.argv.find((a) => a.startsWith('--url=')) ?? '--url=http://127.0.0.1:5173/').slice(6);
const guard = setTimeout(() => { console.error('quá 85 giây, dừng'); process.exit(2); }, 85000);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let hong = 0; const loi = new Set(), cho = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (ten, dat, them = '') => { if (!dat) hong++; console.log(`${dat ? 'đạt ' : 'HỎNG'}  ${ten}${them === '' ? '' : `  (${typeof them === 'string' ? them : JSON.stringify(them)})`}`); };
async function mo(w, h, { qs = '', calm = false } = {}) {
  const p = await browser.newPage(), dt = w <= 760; await p.setViewport({ width: w, height: h, isMobile: dt, hasTouch: dt }); if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('console', (m) => ['error', 'warn'].includes(m.type()) && loi.add(m.text())); p.on('pageerror', (e) => loi.add(e.message));
  await p.goto(url + qs); await p.waitForFunction('window.__app?.ready', { timeout: 45000 }); return p;
}
const may = (p) => p.evaluate(() => __app.camera.position.toArray()), cach = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), troi = (p) => p.evaluate(() => ({ kieu: __app.troi.kieu, tuDoi: __app.troi.tuDoi, mua: +__app.troi.p.mua.toFixed(2), nhan: document.querySelector('#troi b').textContent, hien: document.querySelector('#troi i').offsetWidth > 0, chon: document.querySelector('#troi select').value }));

const T = {
  // tua nhanh 30 phút: trời phải tự đổi đủ bảy kiểu, đổi êm, sét không dồn dập
  async doi() {
    const p = await mo(1000, 640), r = await p.evaluate(() => {
      const a = __app, { troi, camera, controls } = a; a.renderer.setAnimationLoop(null); const so = (o, d = '') => Object.entries(o).flatMap(([k, v]) => (v?.isColor ? v.toArray().map((x, i) => [`${d}${k}.${i}`, x]) : Array.isArray(v) ? so(Object.fromEntries(v.entries()), `${d}${k}.`) : [[d + k, v]]));
      const dem = {}, giay = [], chuyen = new Set(), dt = 0.1; let cu = troi.kieu, tu = 0, truoc = new Map(so(troi.p)), xau = 0, giat = [0, ''], buoc = {}, set = [], setSai = 0, sangCu = 0; const doan = new Map();
      for (let i = 0; i < 18000; i++) {
        if (i % 6000 === 0 && i) troi.datBuoi(['ngay', 'chieu', 'dem'][i / 6000]); troi.buoc(camera, { dt, focus: 60, nhin: controls.target, doc: false }); const n = new Map(so(troi.p)); if (![...n.values()].every(Number.isFinite)) xau++;
        for (const [k, v] of n) { const c = doan.get(k) ?? doan.set(k, [v, v]).get(k); c[0] = Math.min(c[0], v); c[1] = Math.max(c[1], v); } if (i % 6000 > 40) for (const [k, v] of n) buoc[k] = Math.max(buoc[k] ?? 0, Math.abs(v - truoc.get(k))); truoc = n;
        const s = a.post.troi.uChop.value; if (s > 0.9 && sangCu <= 0.9) { if (set.length && i * dt - set.at(-1) < 3.9 && i * dt - set.at(-1) > 0.6) setSai++; if (!set.length || i * dt - set.at(-1) > 0.6) set.push(i * dt); if (troi.kieu !== 'dong') setSai++; } sangCu = s;
        if (troi.kieu !== cu) { giay.push((i - tu) * dt); chuyen.add(`${cu}→${troi.kieu}`); dem[cu] = (dem[cu] ?? 0) + (i - tu) * dt; cu = troi.kieu; tu = i; }
      }
      for (const k in buoc) { const c = doan.get(k), g = c[1] - c[0] > 1e-6 ? buoc[k] / (c[1] - c[0]) : 0; if (g > giat[0]) giat = [g, k]; }
      return { dem: Object.fromEntries(Object.entries(dem).map(([k, v]) => [k, Math.round(v / 18) + '%'])), lan: giay.length, ngan: Math.min(...giay).toFixed(0), dai: Math.max(...giay).toFixed(0), kieu: chuyen.size, xau, giat: [giat[0].toFixed(3), giat[1]], set: set.length, setSai };
    });
    ok('30 phút: đủ bảy kiểu trời', Object.keys(r.dem).length === 7, r.dem); ok('mỗi kiểu kéo dài 12 – 36 giây', +r.ngan >= 11 && +r.dai <= 37, [r.ngan, r.dai, `${r.lan} lần đổi, ${r.kieu} kiểu nối`]); ok('thông số luôn hợp lệ', !r.xau); ok('đổi trời êm, mỗi 0,1 giây đổi dưới 6%', +r.giat[0] < 0.06, r.giat); ok('sét chỉ có khi dông, cách nhau từ 4 giây', r.set > 5 && !r.setSai, `${r.set} lần`);
    const dau = new Set([(await troi(p)).kieu]); for (let i = 0; i < 4; i++) { const q = await mo(500, 400); dau.add((await troi(q)).kieu); await q.close(); } ok('mỗi lần mở trang bắt đầu bằng trời khác nhau', dau.size > 1, [...dau]);
  },
  // tua nhanh 15 phút: người không đi xuyên tường, xe không đè nhau, xe dừng cho khách sang đường
  async di() {
    const p = await mo(1000, 640, { qs: '?troi=quang&bay=0' }), r = await p.evaluate(() => {
      const a = __app, { dan, troi, light, THREE } = a, { data } = dan; a.renderer.setAnimationLoop(null); const f = troi.doCao({ x0: -53, x1: 51, z0: -184, z1: 186, o: 0.125, tran: 1.55, an: [a.world.life, troi.nhom] }), dir = light.sun.userData.dir;
      let vuong = {}, xau = 0, cham = 0, de = 1e9, canVach = 0, sang = 0, moCu = false, quang = 0, nhay = 0, dungLau = 0; const truoc = new Float32Array(data), dung = new Map(), dt = 1 / 30, x51 = 49;
      for (let i = 0; i < 27000; i++) {
        dan.buoc(dt, troi.p, dir); if (dan.vach.mo && !moCu) sang++; moCu = dan.vach.mo;
        dan.nguoi.forEach((n, k) => { const o = k * 8, [x, y, z] = data.subarray(o, o + 3), d = Math.hypot(x - truoc[o], z - truoc[o + 2]); if (!Number.isFinite(x + y + z)) xau++; quang += d < 5 ? d : 0; if (d > 0.4 && Math.abs(x) < x51 && Math.abs(truoc[o]) < x51) nhay++; if (i % 5 === 0 && Math.abs(x) < x51 && f(x, z) > y + 0.55) { cham++; const q = `${(x).toFixed(0)},${(132 - z).toFixed(0)}`; vuong[q] = (vuong[q] ?? 0) + 1; } });
        for (const l of dan.lan) l.xe.forEach((q, j) => { const t = l.xe[j - 1]; if (t) de = Math.min(de, t.s - t.nua - q.s - q.nua); if (dan.vach.dang > 0 && q.s + q.nua > l.t.vach[0] + 0.3 && q.s - q.nua < l.t.vach[1]) canVach++; const c = q.v < 0.05 ? (dung.get(q) ?? 0) + dt : 0; dung.set(q, c); dungLau = Math.max(dungLau, c); });
        truoc.set(data);
      }
      return { xau, cham, vuong: Object.entries(vuong).sort((p, q) => q[1] - p[1]).slice(0, 6), de: +de.toFixed(2), canVach, sang, moiNguoi: Math.round(quang / dan.nguoi.length), nhay, dungLau: Math.round(dungLau) };
    });
    ok('toạ độ luôn hợp lệ, không ai nhảy chỗ', !r.xau && !r.nhay, [r.xau, r.nhay]); ok('không ai đi xuyên tường, cột, cây', r.cham < 30, [r.cham, r.vuong]); ok('ai cũng đi lại', r.moiNguoi > 500, `trung bình ${r.moiNguoi} m trong 15 phút`); ok('xe cùng làn không đè nhau', r.de > 0.1, `gần nhất ${r.de} m`); ok('xe dừng cho khách sang đường', r.sang >= 5 && !r.canVach, `${r.sang} lượt sang, dừng lâu nhất ${r.dungLau} giây`); ok('xe không kẹt', r.dungLau < 75, r.dungLau);
  },
  // tự bay: tua 4 phút, máy quay không chui vào nhà, cây; có người chạm thì nhường
  async bay() {
    const p = await mo(900, 560, { qs: '?troi=may' }), r = await p.evaluate(() => {
      const a = __app, { camera, cao, dao } = a; a.renderer.setAnimationLoop(null); a.quality(0.3); const t0 = performance.now(), noi = new Set(); let thap = 1e9, o = null, chuyen = 0, vtoc = 0, cu = camera.position.clone(), v = 0;
      let gio = t0; performance.now = () => gio; for (let i = 1; i <= 3600; i++) { gio = t0 + i * 66.7; a.frame(gio); const c = camera.position, h = c.y - cao(c.x, c.z); if (h < thap) { thap = h; o = c.toArray().map((x) => +x.toFixed(1)); } const m = c.distanceTo(cu) / 0.0667; if (i > 60) vtoc = Math.max(vtoc, Math.abs(m - v) / Math.max(20, camera.position.distanceTo(a.controls.target))); v = m; cu.copy(c); if (dao.dich && dao.dich.i !== [...noi].at(-1)) { noi.add(dao.dich.i); chuyen++; } }
      return { thap: +thap.toFixed(1), o, diem: noi.size, vtoc: +vtoc.toFixed(3) };
    });
    ok('4 phút tự bay: không chui vào nhà hay cây', r.thap > 0.8, [r.thap, r.o]); ok('ghé nhiều nơi', r.diem >= 8, `${r.diem} nơi`); ok('bay êm, không giật', r.vtoc < 0.12, r.vtoc);
    const q = await mo(1280, 800, { qs: '?troi=quang' }); await cho(5200); let a = await may(q); await cho(700); let b = await may(q); ok('mở trang để yên thì máy quay tự lượn', cach(a, b) > 0.3, cach(a, b).toFixed(2));
    await q.mouse.move(640, 380); await q.mouse.down(); await q.mouse.move(700, 390, { steps: 4 }); await q.mouse.up(); await cho(3000); a = await may(q); await cho(1200); b = await may(q); ok('chạm vào thì máy quay nhường ngay', cach(a, b) < 0.05, cach(a, b).toFixed(3));
    await q.evaluate(() => __app.tra.moDanhSach({ tapTrung: false })); await cho(1500); a = await may(q); await cho(800); b = await may(q); ok('đang mở bảng bia thì không tự bay', cach(a, b) < 0.05);
    await q.evaluate(() => __app.tra.dong()); await cho(300); await q.click('[data-toggle=bay]'); await q.click('[data-toggle=bay]'); await cho(2500); b = await may(q); ok('bấm bật lại thì bay ngay', cach(a, b) > 1 && (await q.$eval('[data-toggle=bay]', (e) => e.getAttribute('aria-pressed'))) === 'true', cach(a, b).toFixed(1));
  },
  // ô chọn thời tiết bằng chuột, phím
  async tay() {
    const p = await mo(1280, 800, { qs: '?bay=0' }); let t = await troi(p); ok('mặc định là ngẫu nhiên, nhãn ghi đúng trời đang có', t.tuDoi && t.hien && t.chon === 'ngau' && t.nhan.length > 3, t);
    await p.select('#troi select', 'mua'); await cho(1800); const giua = await troi(p); await cho(2300); t = await troi(p); ok('chọn Mưa rào thì mưa kéo tới dần', giua.mua > 0.05 && giua.mua < 0.8 && t.mua === 0.85 && t.nhan === 'Mưa rào' && !t.hien, [giua.mua, t.mua, t.nhan]);
    const o = await p.evaluate(() => __app.dan.nhom.children.find((g) => g.name === 'ô').visible); ok('mưa thì mở ô', o);
    for (const b of ['chieu', 'dem', 'ngay']) { await p.click(`#time [data-time=${b}]`); await cho(150); } t = await troi(p); ok('đổi buổi không làm đổi thời tiết', t.kieu === 'mua'); await cho(1700);
    await p.focus('#troi select'); await p.keyboard.press('ArrowDown'); await cho(200); const sau = await p.evaluate(() => getComputedStyle(document.getElementById('troi')).outlineStyle); ok('dùng được bằng bàn phím, thấy viền chọn', sau === 'solid', sau);
    await p.select('#troi select', 'ngau'); await cho(300); t = await troi(p); ok('chọn Ngẫu nhiên thì tự đổi trở lại', t.tuDoi && t.kieu !== 'mua' && t.hien, t);
    const q = await mo(900, 600, { qs: '?troi=dong' }); t = await troi(q); ok('?troi=dong mở thẳng vào dông', t.kieu === 'dong' && !t.tuDoi && t.mua === 1, t); let sang = 0; for (let i = 0; i < 130; i++) { sang = Math.max(sang, await q.evaluate(() => __app.post.troi.uChop.value)); await cho(60); } ok('có sét', sang > 0.4, sang.toFixed(2));
    await q.close(); const f = await p.evaluate(async () => { __app.setTroi('mua'); __app.setView('front'); let n = 0; const t0 = performance.now(); await new Promise((r) => { const v = () => { n++; performance.now() - t0 < 4000 ? requestAnimationFrame(v) : r(); }; v(); }); return n / 4; }); ok('mưa vẫn mượt', f > 50, `${f.toFixed(0)} khung hình/giây`);
  },
  async dt() {
    for (const [w, h] of [[390, 844], [320, 568], [360, 640]]) {
      const p = await mo(w, h, { qs: '?troi=mua&bay=0' }); await cho(1300); const r = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), c = q('troi'), t = q('tools'), i = q('intro'); return { co: [Math.round(c.width), Math.round(c.height)], trong: c.left >= 0 && c.right <= innerWidth, tachRoi: c.bottom <= t.top && c.top >= i.bottom, cham: document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)?.tagName }; });
      ok(`${w}×${h}: ô thời tiết vừa ngón tay, không đè bảng khác`, r.co[1] >= 40 && r.trong && r.tachRoi && r.cham === 'SELECT', r); await p.close();
    }
  },
  // máy đặt giảm chuyển động: mọi thứ đứng yên, đổi trời thì đổi ngay
  async yen() {
    const p = await mo(1000, 640, { calm: true }), d = () => p.evaluate(() => [...__app.dan.data.slice(0, 64)].concat(__app.camera.position.toArray())); const a = await d(); await cho(2500); const b = await d(); ok('giảm chuyển động: người, xe, máy quay đứng yên', a.every((x, i) => x === b[i]));
    ok('không tự đổi trời, Tự bay tắt sẵn', !(await troi(p)).tuDoi && (await p.$eval('[data-toggle=bay]', (e) => e.getAttribute('aria-pressed'))) === 'false'); await p.select('#troi select', 'dong'); await cho(300); const t = await troi(p), o = await p.evaluate(() => __app.dan.nhom.children.find((g) => g.name === 'ô').visible); ok('chọn dông thì đổi ngay, có ô', t.mua === 1 && o, t);
    let sang = 0; for (let i = 0; i < 80; i++) { sang = Math.max(sang, await p.evaluate(() => __app.post.troi.uChop.value)); await cho(60); } ok('không chớp sét', sang === 0);
  },
};
try { await T[what](); ok('console sạch', !loi.size, [...loi].slice(0, 5).join(' | ')); } catch (e) { hong++; console.log('HỎNG  lỗi khi chạy:', e.message); } finally { await Promise.race([browser.close(), cho(3000)]); }
console.log(`${what}: ${hong ? `${hong} mục hỏng` : 'tất cả đạt'}`); process.exit(hong ? 1 : 0);
