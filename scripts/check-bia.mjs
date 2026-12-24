// Kiểm thử phần bia tiến sĩ: node scripts/check-bia.mjs <bia|bia-dt|tim|man|tuongphan> [--url=]
//   bia [--size=768x1024], bia-dt: cả 82 bia trên máy tính và điện thoại — đúng mặt chữ, bấm trúng, lọt khung, không bị che
//   tim: tìm đủ 1.307 lượt người, bàn phím, địa chỉ trang      man: bố cục và cảm ứng từ 320 đến 2560 px      tuongphan: độ tương phản chữ ba buổi
import puppeteer from 'puppeteer-core';
const phan = process.argv[2], url = (process.argv.find((a) => a.startsWith('--url=')) ?? '--url=http://127.0.0.1:5173/').slice(6), het = setTimeout(() => { console.log('✗ quá 110 giây'); process.exit(2); }, 110000);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
let hong = 0, dat = 0; const ok = (dk, ten, them = '') => { dk ? dat++ : hong++; if (!dk || !ten.startsWith('.')) console.log(`${dk ? '✓' : '✗'} ${ten}${them !== '' ? ` — ${them}` : ''}`); };
const loi = [], cho = (ms) => new Promise((r) => setTimeout(r, ms));
async function trang(w, h, { dt = w <= 760, dpr = 1, calm = false, hash = '' } = {}) {
  const p = await b.newPage(); p.on('pageerror', (e) => loi.push(e.message)); p.on('console', (m) => ['error', 'warn'].includes(m.type()) && loi.push(m.text()));
  await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: dt, hasTouch: dt }); if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.goto(url + (url.includes('?') ? '' : '?troi=quang&bay=0') + hash); await p.waitForFunction('window.__app?.ready', { timeout: 30000 }); await p.evaluate(() => { __app.quality(1); window.cho = (ms) => new Promise((r) => setTimeout(r, ms)); }); return p;
}

// ------------------------------------------------------------------ 82 bia
async function bia(w, h) {
  const p = await trang(w, h, { calm: true });
  const r = await p.evaluate(async () => {
    const a = __app, { THREE, CHO, renderer, scene, camera, tra } = a, V = THREE.Vector3, ra = { uv: [], bam: [], nhan: [], khung: [], che: [], nhoNhat: 1, dist: [] };
    const nha = new Map(); for (const c of CHO) nha.set(c.nha, (nha.get(c.nha) ?? 0) + 1); ra.nha = [...nha].map(([n, k]) => [!!n.dinh, k]);
    // mặt trước của từng khối bia trong sa bàn lấy đúng ô chữ của khoa mình
    const o = new Map(); a.world.root.updateMatrixWorld(true);
    a.world.root.traverse((m) => { if (m.material !== a.world.mats.bia) return; const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, U = m.geometry.attributes.uv, v = new V(), n = new V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(N, i).transformDirection(m.matrixWorld); const c = CHO.find((c) => c.hop[1].distanceToPoint(v) < 0.02); if (!c) { ra.uv.push('đỉnh lạc'); break; } if (n.dot(c.huong) > 0.9) { const k = Math.floor(U.getX(i) * 16) + Math.floor((1 - U.getY(i)) * 6) * 16; if (!o.has(c.i)) o.set(c.i, new Set()); o.get(c.i).add(k); } } });
    for (const c of CHO) if (!(o.get(c.i)?.size === 1 && o.get(c.i).has(c.i))) ra.uv.push(c.d.y);
    const cv = document.getElementById('scene'), rt = new THREE.WebGLRenderTarget(480, Math.round((480 * innerHeight) / innerWidth)), px = new Uint8Array(rt.width * rt.height * 4), hong = new THREE.MeshBasicMaterial({ color: '#ff00ff', side: 2, toneMapped: false }), tam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hong); scene.add(tam); tam.visible = false;
    const dem = () => { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px); renderer.setRenderTarget(null); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 235 && px[i + 1] < 20 && px[i + 2] > 235) n++; return n; };
    const chieu = (v) => { const q = v.clone().project(camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; }; let gio = performance.now();
    const chay = (n) => { for (let i = 0; i < n; i++) a.frame((gio += 100)); };
    const bam = (x, y) => { for (const t of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'mouse' })); };
    for (const c of CHO) {
      // đứng ngoài nhìn vào rồi bấm giữa mặt bia
      tra.dong(); const t = c.p.clone().setY(c.p.y + c.h * 0.5); a.controls.minDistance = 1; a.setView({ pos: t.clone().addScaledVector(c.huong, 3.2).setY(t.y + 0.25).toArray(), target: t.toArray() }); chay(1);
      const [x, y] = chieu(t.clone().addScaledVector(c.huong, c.t / 2)); cv.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' })); if (!document.querySelector('.tip.show')?.textContent.includes(c.d.y)) ra.nhan.push(c.d.y);
      bam(x, y); if (tra.dang !== c.i || !document.querySelector('#bia .cuon h2')?.textContent.endsWith(c.d.y)) { ra.bam.push(c.d.y); tra.mo(c.i); }
      chay(8); // tới nơi: lọt khung và không bị che
      const q = tra.vung(), tools = document.getElementById('tools'), tr = getComputedStyle(tools).visibility === 'hidden' ? null : tools.getBoundingClientRect(); let [l, tt, rr, bb] = [1e9, 1e9, -1e9, -1e9];
      for (const h of c.hop) for (let i = 0; i < 8; i++) { const [x, y] = chieu(new V(i & 1 ? h.max.x : h.min.x, i & 2 ? h.max.y : h.min.y, i & 4 ? h.max.z : h.min.z)); l = Math.min(l, x); rr = Math.max(rr, x); tt = Math.min(tt, y); bb = Math.max(bb, y); }
      if (l < q.l || rr > q.r || tt < q.t || bb > q.b + 6 || (tr && rr > tr.left && tt < tr.bottom)) ra.khung.push(`${c.d.y} [${[l, tt, rr, bb].map(Math.round)}] trong [${[q.l, q.t, q.r, q.b]}]`);
      tam.visible = true; tam.scale.set(c.w * 0.94, c.h * 0.86, 1); tam.rotation.y = c.ry; tam.position.copy(c.p).setY(c.p.y + c.h * 0.45).addScaledVector(c.huong, c.t / 2 + 0.008); tam.updateMatrixWorld(); const thay = dem(); tam.layers.set(5); camera.layers.set(5); const ca = dem(); tam.layers.set(0); camera.layers.set(0); tam.visible = false;
      const ti = thay / ca; ra.nhoNhat = Math.min(ra.nhoNhat, ti); if (ti < 0.985 || ca < 500) ra.che.push(`${c.d.y} ${(ti * 100).toFixed(1)}%`); ra.dist.push(a.controls.getDistance());
    }
    return ra;
  });
  const n = r.nha.filter((x) => !x[0]).map((x) => x[1]), d = r.nha.filter((x) => x[0]).map((x) => x[1]);
  ok(n.length === 8 && n.every((x) => x === 10) && d.join() === '1,1', '82 bia: 8 nhà mỗi nhà 10 tấm, 2 đình mỗi đình 1 tấm', `${n.join('+')} và ${d.join('+')}`);
  ok(!r.uv.length, 'mặt chữ của từng khối bia đúng khoa của nó', r.uv.length ? r.uv.join(', ') : '82/82'); ok(!r.nhan.length, 'trỏ vào bia hiện đúng tên khoa', r.nhan.length ? r.nhan.join(', ') : '82/82');
  ok(!r.bam.length, 'bấm bia nào mở đúng khoa đó', r.bam.length ? r.bam.join(', ') : '82/82'); ok(!r.khung.length, 'bay tới thì bia và rùa nằm trọn trong vùng trống', r.khung.length ? r.khung.slice(0, 6).join('; ') : `82/82, cách ${Math.min(...r.dist).toFixed(1)}–${Math.max(...r.dist).toFixed(1)} m`);
  ok(!r.che.length, 'mặt bia không bị vật khác che', r.che.length ? r.che.join(', ') : `82/82, thấp nhất ${(r.nhoNhat * 100).toFixed(1)}%`);
}

// ------------------------------------------------------------------ tìm kiếm, bàn phím, địa chỉ
async function tim() {
  const p = await trang(1280, 800, { calm: true });
  const r = await p.evaluate(async () => {
    const { tim, boDau, nguoi } = await import('/src/tracuu.js'), { KHOA } = await import('/src/bia.js'), ra = { codau: [], khongdau: [], nam: [], que: [], han: [], cc: [], n: 0 }, nho = new Map(), T = (q) => { if (!nho.has(q)) nho.set(q, tim(q)); return nho.get(q); };
    KHOA.forEach((d, i) => {
      if (!T(String(d.y)).khoa.includes(i)) ra.nam.push(d.y); if (!T(`${d.cc} ${d.y}`).khoa.includes(i) || !T(`${d.nh} ${d.nt}`).khoa.includes(i) || !T(d.v).khoa.includes(i)) ra.cc.push(d.y);
      d.g.flatMap((g) => g[2]).forEach((q, j) => { ra.n++; const co = (t, dau) => { const s = T(t).nguoi; return s.some((n) => n.i === i && n.j === j) && (!dau || s[0].p[0] === q[0] || s[0].x.k?.includes(q[0])); }; if (!co(q[0], true)) ra.codau.push(`${q[0]} ${d.y}`); if (!co(boDau(q[0]))) ra.khongdau.push(`${q[0]} ${d.y}`); if (!co(q[1])) ra.han.push(`${q[1]} ${d.y}`); if (j % 5 === 0 && q[2] && !co(q[2].split(',')[0])) ra.que.push(`${q[2]} ${d.y}`); });
    }); return ra;
  });
  ok(r.n === 1307, 'đủ 1.307 lượt người trong bảng', r.n); for (const [k, t] of [['codau', 'tìm theo tên có dấu'], ['khongdau', 'tìm theo tên không dấu'], ['han', 'tìm theo tên chữ Hán'], ['que', 'tìm theo quê'], ['nam', 'tìm theo năm thi'], ['cc', 'tìm theo can chi, niên hiệu, đời vua']]) ok(!r[k].length, t, r[k].length ? r[k].slice(0, 6).join('; ') : 'đủ');
  const S = () => p.evaluate(() => ({ che: __app.tra.che, dang: __app.tra.dang, ng: __app.tra.nguoi, soi: __app.bia.soi, hash: location.hash, o: document.activeElement?.className || document.activeElement?.id || document.activeElement?.tagName, dem: document.querySelector('#bia .dem')?.textContent, xem: __app.xem }));
  await p.keyboard.press('/'); await cho(80); let s = await S(); ok(s.che === 'danhsach' && s.o === 'tim', 'phím / mở bảng và đặt con trỏ vào ô tìm');
  await p.keyboard.type('luong the vinh'); await cho(80); ok((await p.$eval('#bia .n b', (e) => e.textContent)) === 'Lương Thế Vinh', 'gõ không dấu ra Lương Thế Vinh ở đầu danh sách'); await p.keyboard.press('Enter'); await cho(150);
  s = await S(); ok(s.dang === 2 && s.ng === 0 && s.soi?.join() === '2,0' && s.hash === '#khoa-1463' && s.xem === 2, 'Enter mở đúng bia 1463, đúng người, tên sáng trên đá', JSON.stringify(s));
  await p.keyboard.press('ArrowRight'); await cho(80); s = await S(); ok(s.dang === 3 && s.ng === -1 && !s.soi, 'phím → sang khoa sau, khung sáng tắt'); await p.keyboard.press('ArrowLeft'); await cho(80); ok((await S()).dang === 2, 'phím ← về khoa trước');
  await p.click('[data-t="1"]'); await p.keyboard.press('Escape'); await cho(60); s = await S(); ok(s.dang === 2 && s.ng === -1, 'Esc gập người đang mở'); await p.keyboard.press('Escape'); await cho(120); s = await S(); ok(!s.che && s.xem === -1 && !s.hash, 'Esc lần nữa đóng bảng, máy rời bia');
  ok(await p.evaluate(() => document.activeElement?.id === 'mo' || document.activeElement === document.body), 'đóng bảng thì con trỏ về nút mở'); await p.click('#mo'); await cho(80); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); ok(await p.evaluate(() => document.activeElement?.dataset.i === '1'), 'phím ↓ đi trong danh sách'); await p.keyboard.press('Enter'); await cho(100); ok((await S()).dang === 1, 'Enter mở khoa đang chọn');
  await p.click('.lui'); await cho(100); ok(await p.evaluate(() => __app.tra.che === 'danhsach' && document.activeElement?.dataset.i === '1'), 'nút Danh sách trở lại đúng dòng vừa xem');
  await p.evaluate(() => { location.hash = '#khoa-1775'; }); await cho(200); s = await S(); ok(s.che === 'khoa' && s.hash === '#khoa-1775', 'đổi địa chỉ #khoa-1775 mở đúng khoa'); const lk = await p.$$eval('#bia a[data-toi]', (e) => e.length); await p.click('#bia dl a[data-toi]').catch(() => {}); await cho(150); ok(lk > 0 && (await S()).dang !== s.dang, 'bấm tên người soạn văn sang đúng khoa của người ấy');
  await p.click('.lui'); await p.evaluate(() => { const i = document.getElementById('tim'); i.value = 'zzz qqq'; i.dispatchEvent(new Event('input')); }); ok((await p.$eval('#bia .cuon', (e) => e.textContent)).includes('Không tìm thấy'), 'không có kết quả thì báo rõ');
  const q = await trang(1280, 800, { calm: true, hash: '#khoa-1766' }); ok(await q.evaluate(() => __app.tra.dang === 76 && __app.xem === 76), 'mở thẳng địa chỉ #khoa-1766 vào đúng bia'); await q.close();
  // chuột thật: bấm bia trong khung hình, bấm tên trên mặt bia, cuộn ra xa để rời bia
  await p.evaluate(() => { __app.tra.dong(); __app.setView({ pos: [-9, 6, 9], target: [-24, 1.3, 9] }); }); await cho(300);
  const at = (i, u, v) => p.evaluate(async (i, u, v) => { const { tren } = await import('/src/bia.js'), q = tren(__app.CHO[i], u, v).project(__app.camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; }, i, u, v);
  await p.mouse.click(...(await at(6, 0.5, 0.6))); await cho(300); ok((await S()).dang === 6, 'chuột: bấm bia 1481 từ ngoài sân'); const [u0, v0, u1, v1] = await p.evaluate(() => __app.bia.khungTen(6)[4]), giua = await at(6, (u0 + u1) / 2, (v0 + v1) / 2);
  await p.mouse.move(...giua); await cho(60); const tip = await p.$eval('.tip', (e) => e.textContent), ten = await p.evaluate(() => document.querySelector('[data-t="4"] b').textContent); ok(tip.startsWith(ten), 'chuột: trỏ vào tên chữ Hán hiện tên quốc ngữ', tip); await p.mouse.click(...giua); await cho(80); ok((await S()).ng === 4, 'chuột: bấm tên trên bia mở đúng người');
  await p.mouse.move(800, 420); for (let i = 0; i < 30 && (await S()).che === 'khoa'; i++) { await p.mouse.wheel({ deltaY: 240 }); await cho(40); } s = await S(); ok(s.che === 'danhsach' && s.xem === -1, 'chuột: cuộn lùi ra xa thì rời bia, bảng về danh sách');
}

// ------------------------------------------------------------------ bố cục
async function man() {
  const p = await trang(1440, 900, { calm: true }), tomTat = [];
  for (const [w, h] of [[320, 568], [360, 740], [390, 844], [600, 960], [760, 1000], [768, 1024], [844, 390], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w <= 760, hasTouch: w <= 760 }); if (w <= 760 || w === 768) { await p.goto(url); await p.waitForFunction('window.__app?.ready'); await p.evaluate(() => __app.quality(0.6)); } await cho(250);
    const L = await p.evaluate(async () => {
      const loi = [], hien = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.02 && r.width > 1 && r.height > 1; }, ngu = (ms) => new Promise((r) => setTimeout(r, ms));
      const soat = (ten) => {
        const K = ['intro', 'tools', 'plan', 'bia'].map((i) => document.getElementById(i)).filter(hien).map((e) => [e.id, e.getBoundingClientRect()]);
        for (const [id, r] of K) if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) loi.push(`${ten}: #${id} tràn màn hình`);
        for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const [a, x] = K[i], [b, y] = K[j]; if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) loi.push(`${ten}: #${a} đè #${b}`); }
        for (const [id] of K) { const g = document.getElementById(id), R = g.getBoundingClientRect(); for (const e of g.querySelectorAll('h1,h2,h3,p,button,span,b,i,dd,dt,a,em,input')) { if (!hien(e) || e.closest('.an') || (e.closest('#places') && !e.matches('#places'))) continue; const r = e.getBoundingClientRect(); if (r.left < R.left - 1 || r.right > R.right + 1) loi.push(`${ten}: <${e.tagName}> “${e.textContent.slice(0, 24)}” tràn ngang`); for (const n of e.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim() || getComputedStyle(e).fontSize === '0px') continue; const g = document.createRange(); g.selectNodeContents(n); const c = [...g.getClientRects()]; if (c.some((q) => q.left < r.left - 1.5 || q.right > r.right + 1.5) || (getComputedStyle(e).display !== 'inline' && c.some((q) => q.top < r.top - 4 || q.bottom > r.bottom + 4))) loi.push(`${ten}: <${e.tagName}> “${n.textContent.slice(0, 24)}” bị cắt chữ`); } if (e.matches('button') && innerWidth <= 760 && !e.closest('#map') && !e.closest('.keo') && (r.height < 33 || r.width < 40)) loi.push(`${ten}: nút “${(e.textContent || e.ariaLabel).slice(0, 20)}” nhỏ ${Math.round(r.width)}×${Math.round(r.height)}`); } }
      };
      __app.tra.dong(); await ngu(350); soat('đầu'); document.getElementById('mo').click(); await ngu(350); soat('danh sách'); const i = document.getElementById('tim'); i.value = 'nguyen dang'; i.dispatchEvent(new Event('input')); await ngu(60); soat('kết quả'); i.value = ''; i.dispatchEvent(new Event('input'));
      let xau = null; for (const [k, n] of [[9, 0], [76, 0], [81, 2], [40, 3], [34, 1]]) { __app.tra.mo(k, n); await ngu(330); soat(`khoa ${__app.CHO[k].d.y}`); const c = __app.CHO[k], q = __app.tra.vung(); let [t, bb] = [1e9, -1e9]; for (const h of c.hop) for (const y of [h.min.y, h.max.y]) for (const x of [h.min.x, h.max.x]) for (const z of [h.min.z, h.max.z]) { const v = new __app.THREE.Vector3(x, y, z).project(__app.camera), Y = (0.5 - v.y * 0.5) * innerHeight; t = Math.min(t, Y); bb = Math.max(bb, Y); } if (t < q.t - 1 || bb > q.b + 6) xau = `${c.d.y}: ${Math.round(t)}–${Math.round(bb)} ngoài ${q.t}–${q.b}`; }
      if (xau) loi.push(`bia tràn khung ${xau}`); return loi;
    }); ok(!L.length, `${w}×${h}: không đè, không tràn, không cắt chữ`, L.length ? [...new Set(L)].slice(0, 6).join('; ') : '');
  }
  // cảm ứng
  const m = await trang(390, 844, { calm: true }); await m.tap('#mo'); await cho(200); ok(await m.evaluate(() => __app.tra.che === 'danhsach'), 'chạm: nút Bia tiến sĩ mở bảng'); await m.tap('.k[data-i="4"]'); await cho(400); ok(await m.evaluate(() => __app.tra.dang === 4), 'chạm: chọn khoa 1475');
  const keo = async (y0, y1) => { const t = await m.touchscreen.touchStart(195, y0); for (let i = 1; i <= 8; i++) { await t.move(195, y0 + ((y1 - y0) * i) / 8); await cho(30); } await cho(260); await t.end(); await cho(450); }, cao = () => m.$eval('#bia', (e) => e.offsetHeight), y = async () => m.$eval('#bia .keo', (e) => e.getBoundingClientRect().top + 11);
  const h0 = await cao(); await keo(await y(), 90); const h1 = await cao(); ok(h1 > h0 + 200, 'chạm: kéo bảng lên cao', `${h0} → ${h1}`); await keo(await y(), 800); const h2 = await cao(); ok(h2 < 140, 'chạm: kéo bảng xuống thấp', `→ ${h2}`); await cho(300);
  ok(await m.evaluate(() => { const c = __app.CHO[4], v = c.p.clone().setY(c.p.y + c.h).project(__app.camera), u = c.p.clone().setY(c.y).project(__app.camera), t = (0.5 - v.y * 0.5) * innerHeight, d = (0.5 - u.y * 0.5) * innerHeight; return t > 0 && d < __app.tra.vung().b + 6 && d - t > innerHeight * 0.4; }), 'chạm: bảng xuống thấp thì bia tự phóng to theo chỗ trống');
  await m.tap('#bia .keo button'); await cho(400); ok((await cao()) === h0, 'chạm: bấm tay nắm trở về mức vừa'); const at = await m.evaluate(async () => { const { tren } = await import('/src/bia.js'), k = __app.bia.khungTen(4)[0], q = tren(__app.CHO[4], (k[0] + k[2]) / 2, (k[1] + k[3]) / 2).project(__app.camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; });
  await m.touchscreen.tap(...at); await cho(250); ok(await m.evaluate(() => __app.tra.nguoi === 0), 'chạm: chạm tên trên bia mở đúng người'); await m.evaluate(() => document.querySelector('.xem').scrollIntoView({ block: 'center' })); await cho(80); await m.tap('.xem'); await cho(500); ok(await m.evaluate(() => __app.controls.getDistance() < 2.6 && document.getElementById('bia').dataset.muc === 'thap'), 'chạm: “Xem tên trên bia” hạ bảng và tới sát tên'); await m.tap('.dong'); await cho(300); ok(await m.evaluate(() => !__app.tra.che), 'chạm: nút đóng');
}

// ------------------------------------------------------------------ tương phản chữ
async function tuongPhan() {
  const p = await trang(1440, 900, { calm: true });
  for (const [t, ten] of [['ngay', 'Ngày'], ['chieu', 'Chiều'], ['dem', 'Đêm']]) {
    const r = await p.evaluate(async (t) => {
      __app.setTime(t); document.head.append(Object.assign(document.createElement('style'), { textContent: '*{transition:none!important}' })); const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = c.canvas.height = 1;
      const doc = (m, nen) => { c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgb(${nen})`; c.fillRect(0, 0, 1, 1); c.fillStyle = m; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, L = (q) => { const [r, g, b] = q.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, tp = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      let thap = [99, '']; const soat = () => { for (const e of document.querySelectorAll('#bia *')) { const chu = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!chu && !e.matches('input')) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || !e.getClientRects().length || e.closest(':disabled') || e.closest('.an')) continue; const lop = []; for (let n = e; n && n !== document.body; n = n.parentElement) lop.unshift(getComputedStyle(n).backgroundColor); for (const xa of [[0, 0, 0], [255, 255, 255]]) { let nen = xa; for (const l of lop) nen = doc(l, nen); const mau = e.matches('input') ? getComputedStyle(e, '::placeholder').color : s.color, k = tp(doc(mau, nen), nen); if (k < thap[0]) thap = [k, `<${e.tagName.toLowerCase()} class="${e.className}"> ${e.textContent.slice(0, 20)}`]; } } };
      __app.tra.moDanhSach({ tapTrung: false }); soat(); const i = document.getElementById('tim'); i.value = 'le quy don'; i.dispatchEvent(new Event('input')); soat(); i.value = ''; i.dispatchEvent(new Event('input')); __app.tra.mo(9, 0); soat(); __app.tra.mo(70); __app.tra.moNguoi(0); soat(); return [thap[0].toFixed(2), thap[1]];
    }, t); ok(+r[0] >= 4.5, `${ten}: chữ trong bảng tương phản thấp nhất ${r[0]}:1`, r[1]);
  }
}
const co = (process.argv.find((a) => a.startsWith('--size=')) ?? '').slice(7).split('x').map(Number);
await ({ bia: () => bia(co[0] || 1440, co[1] || 900), 'bia-dt': () => bia(390, 844), tim, man, tuongphan: tuongPhan })[phan]();
ok(!loi.length, 'không có lỗi trong console', loi.slice(0, 5).join(' | ')); console.log(`${phan}: ${dat} đạt, ${hong} hỏng`); clearTimeout(het); await Promise.race([b.close(), cho(2000)]); process.exit(hong ? 1 : 0);
