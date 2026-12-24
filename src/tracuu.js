// Bảng tra cứu 82 bia tiến sĩ: danh sách khoa thi, tìm người, nội dung từng khoa và từng người đỗ.
import { KHOA, CHO } from './bia.js';
import { coVan } from './matbia.js';

// ---------------------------------------------------------------- chữ nghĩa
const an = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const so = (n) => n.toLocaleString('vi-VN'), hoa = (s) => s[0].toUpperCase() + s.slice(1);
export const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const nguoiCua = (d) => d.g.flatMap((g) => g[2]), soNguoi = (d) => nguoiCua(d).length;
export const tenKhoa = (d) => `Khoa ${d.cc} ${d.y}`;
export const nhanBia = (i) => `${tenKhoa(KHOA[i])} · ${soNguoi(KHOA[i])} người đỗ`;
const HANG = (d, h) => (d.l === 1 ? ['', 'Đệ nhất giáp chế khoa', 'Đệ nhị giáp chế khoa'][h] : ['Trúng cách thi Hội', 'Đệ nhất giáp, tiến sĩ cập đệ', 'Đệ nhị giáp, tiến sĩ xuất thân', 'Đệ tam giáp, đồng tiến sĩ xuất thân'][h]);
const DANH = { T: 'Trạng nguyên', B: 'Bảng nhãn', H: 'Thám hoa' };
// danh sách phẳng 1.307 lượt người, kèm danh hiệu và chuỗi để tìm
const NGUOI = KHOA.flatMap((d, i) => { let j = 0; return d.g.flatMap(([h, , ds]) => ds.map((p, n) => { const x = p[7] ?? {}, dh = h === 1 && !d.l ? (DANH[(d.dh ?? (ds.length === 3 ? 'TBH' : ''))[n]] ?? '') : ''; return { i, j: j++, h, p, x, dh, ten: ` ${boDau(p[0])}`, phu: ` ${boDau([...(x.k ?? []), x.h ?? '', x.u ?? '', dh, h === 2 && !d.l ? 'hoàng giáp' : ''].join(' '))}`, que: ` ${boDau([p[2], p[5], x.g ?? '', x.r ?? ''].join(' ').replace(/,/g, ''))}`, han: p[1] }; })); });
const theoKhoa = KHOA.map((_, i) => NGUOI.filter((n) => n.i === i));
const TRA_KHOA = KHOA.map((d) => ` ${boDau([d.y, d.cc, d.nh, d.nt, d.v, ...d.so.map((s) => s[0]), d.cc, `khoa ${d.cc}`].join(' '))}`);
export const TONG = NGUOI.length;
export const nguoi = (i, j) => theoKhoa[i][j];

export function tim(q) {
  const s = boDau(q), t = s.split(' ').filter(Boolean), tho = q.normalize('NFC').toLowerCase().trim(); if (!t.length) return { khoa: [], nguoi: [] };
  const co = (h) => t.every((w) => h.includes(` ${w}`)), han = /[\u3400-\u9fff]/.test(q), kq = [];
  for (const n of NGUOI) {
    let d = 0;
    if (han) d = n.han.includes(q.trim()) ? 9 : 0;
    else if (n.ten === ` ${s}`) d = 9; else if (n.ten.startsWith(` ${s}`) || n.ten.endsWith(` ${s}`)) d = 8; else if (co(n.ten)) d = 7; else if (n.phu.includes(` ${s}`)) d = 5; else if (n.que.includes(` ${s}`)) d = 4; else if (co(`${n.ten}${n.phu}${n.que}`)) d = 3;
    if (d) { const rieng = [n.p[0], ...(n.x.k ?? []), n.p[2], n.p[5]].join(' ').toLowerCase().includes(tho); kq.push([d + (rieng && tho !== s ? 10 : 0), n]); } // gõ có dấu thì người khớp cả dấu đứng trước
  }
  kq.sort((a, b) => b[0] - a[0] || a[1].i - b[1].i || a[1].j - b[1].j);
  return { khoa: han ? [] : KHOA.map((_, i) => i).filter((i) => t.every((w) => TRA_KHOA[i].includes(` ${w}`))), nguoi: kq.map((k) => k[1]) };
}
// tô đậm phần khớp, so theo chữ không dấu nhưng giữ nguyên chữ gốc
function to(goc, q) {
  const t = boDau(q).split(' ').filter(Boolean); if (!t.length) return an(goc);
  return goc.split(/(\s+)/).map((w) => { const k = boDau(w), m = t.filter((x) => k.startsWith(x)).sort((a, b) => b.length - a.length)[0]; return m ? `<mark>${an(w.slice(0, m.length))}</mark>${an(w.slice(m.length))}` : an(w); }).join('');
}

const NHOM = [[1, 'Dựng từ 1484 đến 1536'], [2, 'Dựng năm 1653'], [3, 'Dựng từ 1717 đến 1780']];
const I = (d) => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const TRAI = I('M12 4.5 6.5 10l5.5 5.5'), PHAI = I('M8 4.5 13.5 10 8 15.5'), DONG = I('M5 5l10 10M15 5 5 15');

const NGUON = [
  ['Bản dịch 82 bài văn bia', 'Viện Nghiên cứu Hán Nôm, chép lại ở honinh.com', 'https://honinh.com/82-van-bia-tai-van-mieu-ha-noi-tu-khoa-thi-1442-den-khoa-thi-1779/'],
  ['Giới thiệu và ảnh chụp từng bia', 'Trung tâm Văn Miếu – Quốc Tử Giám', 'https://data.vanmieu.baotangso.com/welcome/biatiensy'],
  ['Đăng khoa lục 1779, chữ Hán', 'Wikisource', 'https://zh.wikisource.org/wiki/鼎鍥大越歷朝登科錄'],
  ['Nguyên văn chữ Hán 16 bài văn bia', 'Wikisource', 'https://vi.wikisource.org/wiki/Thể_loại:Bia_Văn_miếu_Hà_Nội'],
  ['Hồ sơ 82 bia đề danh tiến sĩ', 'Cục Di sản văn hoá', 'https://dsvh.gov.vn/bia-de-danh-tien-si-tai-van-mieu-quoc-tu-giam-(ha-noi)'],
];

export function makeTraCuu({ chon, roi, sang, toiTen, doiVung }) {
  const hop = document.getElementById('bia'), mo0 = document.getElementById('mo'), hep = matchMedia('(max-width: 760px)');
  hop.innerHTML = `<div class="keo"><button type="button" aria-label="Kéo hoặc bấm để đổi chiều cao bảng"></button></div><header></header><div class="tim"><input type="search" id="tim" placeholder="Tìm tên, quê, năm hoặc đời vua" aria-label="Tìm tên, quê, năm hoặc đời vua" autocomplete="off" spellcheck="false" enterkeyhint="search"></div><div class="cuon" tabindex="-1"></div><p class="an" aria-live="polite"></p>`;
  const dau = hop.querySelector('header'), oTim = hop.querySelector('.tim'), nhap = hop.querySelector('input'), cuon = hop.querySelector('.cuon'), noi = hop.querySelector('.an'), keo = hop.querySelector('.keo');
  let che = '', dang = -1, mo1 = -1, nhoCuon = 0, muc = 'vua', gioi = 40, tieuDiem = null;

  // ---------------------------------------------------------------- danh sách và tìm kiếm
  const dongKhoa = (i, q = '') => { const d = KHOA[i]; return `<li><button type="button" class="k" data-i="${i}"><b>${d.y}</b><span>${to(d.cc, q)}, ${to(`${d.nh} ${d.nt}`, q)}</span><i>${soNguoi(d)} người</i></button></li>`; };
  const dongNguoi = (n, q) => { const khop = boDau(q).split(' ').filter(Boolean), a = n.x.k?.find((k) => khop.every((w) => ` ${boDau(k)}`.includes(` ${w}`)) && !khop.every((w) => n.ten.includes(` ${w}`))), que = [n.p[2], n.p[5]].find((s) => s && khop.some((w) => ` ${boDau(s)}`.includes(` ${w}`)) && !khop.every((w) => n.ten.includes(` ${w}`))) ?? n.p[2]; return `<li><button type="button" class="n" data-i="${n.i}" data-j="${n.j}"><b>${to(n.p[0], q)}</b><i>${n.dh ? `${n.dh} ` : ''}${KHOA[n.i].y}</i>${a ? `<span>Tên khác: ${to(a, q)}</span>` : ''}<span>${to(hoa(que), q)}</span></button></li>`; };
  function veDanhSach() {
    const q = nhap.value;
    if (!q.trim()) {
      cuon.innerHTML = `<p class="mo">Mỗi bia khắc tên những người đỗ một khoa thi. Cả thảy ${so(TONG)} lượt người, từ năm 1442 đến năm 1779.</p>` + NHOM.map(([k, t]) => { const ds = KHOA.map((d, i) => [d, i]).filter(([d]) => d.k === k); return `<h3>${t}<i>${ds.length} bia</i></h3><ul>${ds.map(([, i]) => dongKhoa(i)).join('')}</ul>`; }).join('') + `<h3>Nguồn</h3><ul class="nguon">${NGUON.map(([a, b, u]) => `<li><a href="${an(u)}" target="_blank" rel="noreferrer">${a}</a><span>${b}</span></li>`).join('')}</ul><p class="ghi">Không có tài liệu nào ghi thứ tự 80 bia trong tám nhà, nên sa bàn xếp theo năm thi. Hai bia 1442 và 1448 đặt trong hai đình.</p>`;
      noi.textContent = ''; return;
    }
    const kq = tim(q), n = kq.nguoi.length, k = kq.khoa.length, dem = [n && `${so(n)} người`, k && `${k} khoa`].filter(Boolean).join(', ');
    cuon.innerHTML = !n && !k ? `<p class="mo">Không tìm thấy “${an(q.trim())}”. Thử gõ riêng họ tên, tên huyện hoặc năm thi.</p>` : `<p class="dem">${dem}</p>${k ? `<ul>${kq.khoa.slice(0, 30).map((i) => dongKhoa(i, q)).join('')}</ul>` : ''}${n ? `<ul class="${k ? 'cach' : ''}">${kq.nguoi.slice(0, gioi).map((m) => dongNguoi(m, q)).join('')}</ul>` : ''}${n > gioi ? `<button type="button" class="them">Hiện thêm ${so(Math.min(60, n - gioi))} người</button>` : ''}`;
    noi.textContent = dem || 'Không tìm thấy';
  }

  // ---------------------------------------------------------------- một khoa thi
  const muc2 = (a, b) => (b ? `<div><dt>${a}</dt><dd>${b}</dd></div>` : ''), lienKet = ([t, u]) => (u ? `<a href="#khoa-${u.split('/')[0]}" data-toi="${u}">${an(t)}</a>` : an(t));
  const viTriNha = (b) => (b.nha.dinh ? `Đình phía ${b.nha.side > 0 ? 'đông' : 'tây'}` : `Phía ${b.nha.side > 0 ? 'đông' : 'tây'}, dãy ${[0, 2, 4, 6].includes(b.nha.j) ? 'trong' : 'ngoài'}, nhà ${b.nha.j % 4 < 2 ? 'nam' : 'bắc'}, tấm thứ ${b.nha.bia.indexOf(b) + 1} từ trái sang`);
  const cm = (q) => String(q).replace('.', ',');
  function chiTiet(n) {
    const { p, x } = n, nam = p[4], s = (t) => t && an(t);
    return `<div class="ct" id="ct-${n.j}">${x.c ? `<p>${s(x.c)}</p>` : ''}<dl>${muc2(nam.includes('–') ? 'Năm sinh, mất' : 'Năm sinh', nam && s(nam.replace('–', ' – ')))}${muc2('Khi đi thi', p[3] && s(hoa(p[3])))}${muc2('Làm quan', p[6] ? s(p[6]) : x.cr ? 'Chưa rõ' : '')}${muc2('Đi sứ', x.s && (x.s === 'có' ? 'Có' : `Nhà ${s(x.s)}`))}${muc2('Phong tặng', x.t && s(hoa(x.t)))}${muc2('Tên hiệu', s(x.h))}${muc2('Tên tự', s(x.u))}${muc2('Tên khác', x.k && s(x.k.join(', ')))}${muc2('Họ hàng', x.q && x.q.map(([v, t, u]) => `${hoa(an(v))} của ${lienKet([t, u])}`).join('<br>'))}${muc2('Nguyên quán', s(x.g))}${muc2('Trú quán', s(x.r))}${muc2('Địa danh trước 2008', s(p[5]))}</dl>${x.n ? `<p class="ghi">Năm sinh: ${s(x.n)}.</p>` : ''}<button type="button" class="xem" data-xem="${n.j}">Xem tên trên bia</button></div>`;
  }
  const dongTen = (n) => `<li${n.j === mo1 ? ' class="mo"' : ''}><button type="button" class="t" data-t="${n.j}" aria-expanded="${n.j === mo1}"><b>${an(n.p[0])}</b><i lang="zh-Hant">${n.p[1]}</i><span>${n.dh ? `<em>${n.dh}</em>` : ''}${an(hoa(n.p[2]))}</span></button>${n.j === mo1 ? chiTiet(n) : ''}</li>`;
  function veKhoa() {
    const d = KHOA[dang], b = CHO[dang], ng = theoKhoa[dang], ai = (t) => t && an(t);
    cuon.innerHTML = `<h2 tabindex="-1">${tenKhoa(d)}</h2><p class="han" lang="zh-Hant">${d.h}</p>
      <dl>${muc2('Đời vua', `${an(d.v)}, năm ${an(d.nh)} thứ ${d.nt}`)}${muc2('Người đỗ', `${ng.length}${d.th ? `, trong ${an(d.th)} dự thi` : ''}`)}${muc2('Dựng bia', `${/\d{4}/.test(d.d) ? an(hoa(d.d)) : `${an(hoa(d.d))} (${d.dy})`}`)}${muc2('Soạn văn', d.so.map(lienKet).join(', '))}${muc2('Nhuận sắc', ai(d.nx))}${muc2('Viết chữ', ai(d.vc))}${muc2('Viết chữ triện', ai(d.tr))}${muc2('Khắc bia', ai(d.kc))}${muc2('Bia', d.s ? `Cao ${cm(d.s[0])}, rộng ${cm(d.s[1])}${d.s[2] ? `, dày ${cm(d.s[2])}` : ''} cm${d.u ? ' (đo trên bản dập)' : ''}` : 'Chưa có số đo')}${muc2('Rùa', d.r && `Dài ${cm(d.r[0])}, rộng ${cm(d.r[1])}, cao ${cm(d.r[2])} cm`)}${muc2('Trong sa bàn', viTriNha(b))}</dl>
      ${d.q ? `<blockquote><p>${an(d.q)}</p><footer>Trích văn bia</footer></blockquote>` : ''}${d.gc ? `<p class="ghi">${an(d.gc)}</p>` : ''}
      ${d.g.map(([h, , ds]) => `<h3>${HANG(d, h)}<i>${ds.length} người</i></h3><ul class="ten" data-h="${h}">${ng.filter((n) => n.h === h).map(dongTen).join('')}</ul>`).join('')}
      <p class="ghi">${coVan(d) ? 'Bài văn trên mặt bia là nguyên văn chữ Hán.' : 'Bài văn khoa này chưa có bản chép chữ Hán, nên thân bia chỉ vẽ nét tượng trưng. Nhan đề và tên người là chữ thật.'}${d.k > 1 ? ' Nhan đề trên bia thật phần nhiều viết lối chữ triện.' : ''}</p>`;
  }
  function veDau() {
    dau.innerHTML = che === 'khoa' ? `<button type="button" class="lui">${TRAI}Danh sách</button><span class="nhay"><button type="button" data-nhay="-1" aria-label="Khoa trước"${dang === 0 ? ' disabled' : ''}>${TRAI}</button><button type="button" data-nhay="1" aria-label="Khoa sau"${dang === KHOA.length - 1 ? ' disabled' : ''}>${PHAI}</button></span><button type="button" class="dong" aria-label="Đóng bảng">${DONG}</button>` : `<h2>Bia tiến sĩ</h2><button type="button" class="dong" aria-label="Đóng bảng">${DONG}</button>`;
    oTim.hidden = che === 'khoa';
  }
  // mở hoặc gập chi tiết một người mà không vẽ lại cả danh sách
  function moNguoi(j, { cuonToi = false } = {}) {
    const doi = (k) => { const li = cuon.querySelector(`[data-t="${k}"]`)?.parentNode; if (li) li.outerHTML = dongTen(theoKhoa[dang][k]); }, cu = mo1;
    mo1 = j; if (cu >= 0) doi(cu); if (j >= 0) doi(j); sang(dang, j >= 0 ? j : null);
    if (!cuonToi && j >= 0) { const li = cuon.querySelector(`[data-t="${j}"]`).parentNode, du = li.offsetTop + li.offsetHeight + 34 - cuon.scrollTop - cuon.clientHeight; if (du > 0) cuon.scrollBy({ top: Math.min(du, li.offsetTop - cuon.scrollTop - 8), behavior: 'smooth' }); }
    if (cuonToi && j >= 0) { const li = cuon.querySelector(`[data-t="${j}"]`).parentNode; cuon.scrollTo({ top: li.offsetTop - Math.max(16, (cuon.clientHeight - li.offsetHeight) * 0.3), behavior: 'smooth' }); }
  }

  // ---------------------------------------------------------------- đổi màn
  const dat = (c) => { che = c; c ? (document.body.dataset.bia = c) : delete document.body.dataset.bia; hop.inert = !c; mo0?.setAttribute('aria-expanded', !!c); };
  const dia = () => { const h = dang >= 0 ? `#khoa-${KHOA[dang].y}` : ''; if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
  function moDanhSach({ tapTrung = true, bay = true } = {}) {
    if (che === 'danhsach') { if (tapTrung) nhap.focus(); return; } if (!che) tieuDiem = document.activeElement; const cu = dang; dat('danhsach'); dang = mo1 = -1; veDau(); veDanhSach(); dia(); datMuc('vua');
    cuon.scrollTop = nhoCuon; if (cu >= 0) { roi(bay); const b = cuon.querySelector(`.k[data-i="${cu}"]`); if (b && (b.offsetTop < cuon.scrollTop || b.offsetTop > cuon.scrollTop + cuon.clientHeight - 60)) cuon.scrollTop = b.offsetTop - cuon.clientHeight / 2; b?.focus({ preventScroll: true }); } else { doiVung(); if (tapTrung && !hep.matches) nhap.focus({ preventScroll: true }); }
  }
  function mo(i, j = -1, { bay = true } = {}) {
    if (che === 'khoa' && i === dang) { if (j >= 0) moNguoi(j, { cuonToi: true }); return; }
    if (!che) tieuDiem = document.activeElement; if (che === 'danhsach') nhoCuon = cuon.scrollTop; const trong = hop.contains(document.activeElement) || !che;
    dang = i; mo1 = -1; dat('khoa'); veDau(); veKhoa(); cuon.scrollTop = 0; dia(); if (muc === 'cao') datMuc('vua'); chon(i, bay); if (trong) cuon.querySelector('h2').focus({ preventScroll: true });
    if (j >= 0) moNguoi(j, { cuonToi: true }); noi.textContent = nhanBia(i);
  }
  function dong() { if (!che) return; const cu = dang; dat(''); nhap.value = ''; nhoCuon = 0; dang = mo1 = -1; dia(); datMuc('vua'); cu >= 0 ? roi(true) : doiVung(); (tieuDiem?.isConnected && tieuDiem !== document.body ? tieuDiem : mo0)?.focus({ preventScroll: true }); }

  // ---------------------------------------------------------------- bảng kéo trên điện thoại: thấp (chỉ đầu bảng), vừa, cao
  const CAO = { thap: () => 118, vua: () => Math.round(innerHeight * 0.56), cao: () => innerHeight - 44 };
  function datMuc(m, bao = true) { const doi = m !== muc; muc = m; hop.dataset.muc = m; hop.style.setProperty('--cao', `${CAO[m]()}px`); if (doi && bao && hep.matches && che) doiVung(); }
  let kd = null;
  const bat = (e) => { if (!hep.matches || (e.target.closest('button') && !keo.contains(e.target))) return; kd = { y: e.clientY, h: hop.offsetHeight, t: e.timeStamp, di: 0 }; hop.classList.add('dangkeo'); e.currentTarget.setPointerCapture(e.pointerId); };
  const di = (e) => { if (!kd) return; kd.di = kd.y - e.clientY; hop.style.setProperty('--cao', `${Math.max(100, Math.min(innerHeight - 30, kd.h + kd.di))}px`); };
  const tha = (e) => { if (!kd) return; const v = kd.di / Math.max(1, e.timeStamp - kd.t), h = kd.h + kd.di, bam = Math.abs(kd.di) < 6; hop.classList.remove('dangkeo'); kd = null; const M = ['thap', 'vua', 'cao']; if (bam) return datMuc(muc === 'vua' ? 'cao' : 'vua'); const toi = h + v * 250; datMuc(M.reduce((a, b) => (Math.abs(CAO[b]() - toi) < Math.abs(CAO[a]() - toi) ? b : a))); };
  for (const p of [keo, dau]) { p.addEventListener('pointerdown', bat); p.addEventListener('pointermove', di); p.addEventListener('pointerup', tha); p.addEventListener('pointercancel', tha); }
  keo.querySelector('button').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); datMuc(muc === 'vua' ? 'cao' : 'vua'); } });

  // ---------------------------------------------------------------- sự kiện
  const nhay = (n) => { const i = dang + n; if (KHOA[i]) mo(i); };
  hop.addEventListener('click', (e) => {
    const b = e.target.closest('button, a'); if (!b || b.closest('.keo')) return; const { i, j, t, xem, nhay: s, toi } = b.dataset;
    if (toi) { e.preventDefault(); const [y, k] = toi.split('/').map(Number); mo(KHOA.findIndex((d) => d.y === y), k); }
    else if (b.classList.contains('dong')) dong(); else if (b.classList.contains('lui')) moDanhSach({ tapTrung: false }); else if (b.classList.contains('them')) { gioi += 60; const c = cuon.scrollTop; veDanhSach(); cuon.scrollTop = c; }
    else if (s) nhay(+s); else if (xem != null) { if (hep.matches) { datMuc('thap', false); cuon.scrollTop = cuon.querySelector(`[data-t="${xem}"]`).offsetTop - 4; } toiTen(dang, +xem); } else if (t != null) { moNguoi(+t === mo1 ? -1 : +t); cuon.querySelector(`[data-t="${t}"]`)?.focus({ preventScroll: true }); } else if (i != null) mo(+i, j != null ? +j : -1);
  });
  nhap.addEventListener('input', () => { gioi = 40; cuon.scrollTop = 0; veDanhSach(); }); nhap.addEventListener('focus', () => { if (hep.matches) datMuc('cao'); });
  const lui = () => (che === 'khoa' && mo1 >= 0 ? moNguoi(-1) : dong());
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const go = e.target.matches?.('input');
    if (e.key === '/' && !go) { e.preventDefault(); moDanhSach(); nhap.focus(); }
    else if (e.key === 'Escape' && che) { if (go && nhap.value) { nhap.value = ''; veDanhSach(); } else lui(); }
    else if (che === 'khoa' && !go && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); nhay(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (hop.contains(e.target) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const ds = [...cuon.querySelectorAll('ul button, .them')], k = ds.indexOf(document.activeElement), n = k < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : k + (e.key === 'ArrowDown' ? 1 : -1); if (k < 0 && !go) return; e.preventDefault(); n < 0 ? !oTim.hidden && nhap.focus() : ds[n]?.focus(); }
    else if (go && e.key === 'Enter') cuon.querySelector('ul button')?.click();
  });
  const theoDiaChi = (tuc) => { const y = +(/^#khoa-(\d{4})$/.exec(location.hash)?.[1] ?? 0), i = KHOA.findIndex((d) => d.y === y); if (i >= 0 && i !== dang) mo(i, -1, { bay: !tuc }); };
  addEventListener('hashchange', () => theoDiaChi(false)); mo0?.addEventListener('click', () => moDanhSach()); addEventListener('resize', () => datMuc(muc, false)); dat(''); datMuc('vua', false);

  // vùng còn trống để xem sa bàn, tính theo điểm ảnh
  function vung() {
    const w = innerWidth, h = innerHeight; if (!che || 'an' in document.body.dataset) return { l: 0, t: 0, r: w, b: h };
    if (hep.matches) return { l: 0, t: 8, r: w, b: h - Math.min(CAO[muc](), CAO.vua()) };
    const l = hop.offsetLeft + hop.offsetWidth, cum = document.getElementById('tools'), x = cum.offsetLeft, y = cum.offsetTop + cum.offsetHeight, co = (W, H) => Math.min(W / 0.62, H);
    if (che !== 'khoa' || (l + w) / 2 + co(w - l, h) * 0.31 < x) return { l, t: 0, r: w, b: h };
    return co(x - l, h) > co(w - l, h - y) ? { l, t: 0, r: x, b: h } : { l, t: y, r: w, b: h }; // bia chạm cụm nút buổi ở góc phải thì né sang trái hoặc xuống dưới, bên nào bia to hơn
  }
  return { mo, moDanhSach, dong, vung, theoDiaChi, moNguoi, datMuc, get che() { return che; }, get dang() { return dang; }, get nguoi() { return mo1; } };
}
