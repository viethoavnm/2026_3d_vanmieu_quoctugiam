// Cài đặt SEO lúc build: thẻ chia sẻ, địa chỉ chuẩn, dữ liệu có cấu trúc, robots.txt, sitemap.xml và phần giới thiệu bằng chữ.
// Đổi tên miền thì sửa TEN_MIEN, hoặc đặt biến SITE_URL khi build.
import { readFileSync } from 'node:fs';

const TEN_MIEN = 'https://quoctugiam.vercel.app/';
const TEN = 'Văn Miếu – Quốc Tử Giám 3D', ANH = 'thumbnail.jpg', ALT = 'Khuê Văn Các sáng đèn trong đêm, dựng bằng mô hình 3D';
const doc = (tep) => JSON.parse(readFileSync(new URL(`./src/data/${tep}.json`, import.meta.url), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function layGoc() {
  const v = process.env.SITE_URL || TEN_MIEN;
  const u = new URL(/^https?:\/\//.test(v) ? v : `https://${v}`);
  return u.origin + u.pathname.replace(/\/*$/, '/');
}

function the(goc, title, description) {
  const meta = [['og:type', 'website'], ['og:site_name', TEN], ['og:locale', 'vi_VN'], ['og:title', title], ['og:description', description],
    ['og:url', goc], ['og:image', goc + ANH], ['og:image:type', 'image/jpeg'], ['og:image:width', '1200'], ['og:image:height', '630'], ['og:image:alt', ALT]];
  return [
    `<link rel="canonical" href="${esc(goc)}" />`,
    ...meta.map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(duLieu(goc, title, description)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
}

const duLieu = (goc, name, description) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${goc}#website`, url: goc, name: TEN, inLanguage: 'vi' },
    {
      '@type': 'WebApplication', '@id': `${goc}#app`, url: goc, name, description, image: goc + ANH, inLanguage: 'vi', isPartOf: { '@id': `${goc}#website` },
      applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'WebGL 2', isAccessibleForFree: true,
      about: {
        '@type': 'LandmarksOrHistoricalBuildings', name: 'Văn Miếu – Quốc Tử Giám', alternateName: 'Temple of Literature',
        address: { '@type': 'PostalAddress', addressLocality: 'Hà Nội', addressCountry: 'VN' },
        geo: { '@type': 'GeoCoordinates', latitude: 21.028611, longitude: 105.835556 },
        sameAs: ['https://www.wikidata.org/wiki/Q1202019', 'https://vi.wikipedia.org/wiki/V%C4%83n_Mi%E1%BA%BFu_%E2%80%93_Qu%E1%BB%91c_T%E1%BB%AD_Gi%C3%A1m'],
      },
    },
  ],
});

function gioiThieu() {
  const [toanCanh, ...khu] = doc('khu'), khoa = doc('khoa'), luot = khoa.reduce((s, d) => s + d.g.reduce((t, g) => t + g[2].length, 0), 0);
  return `<section id="gioithieu" aria-label="Giới thiệu">
      <img src="/${ANH}" width="1200" height="630" loading="lazy" alt="${ALT}" />
      <p>${esc(toanCanh.text)}</p>
      <div class="nho" data-nosnippet>Mô hình 3D cần trình duyệt có WebGL 2 và bật JavaScript. Hãy thử Chrome, Edge, Firefox hoặc Safari bản mới.</div>
      ${khu.map((k) => `<h2>${esc(k.name)}</h2>\n      <p>${esc(k.text)}</p>`).join('\n      ')}
      <h2>${khoa.length} bia tiến sĩ</h2>
      <p>Mỗi bia khắc tên những người đỗ một khoa thi. Cả thảy ${luot.toLocaleString('vi-VN')} lượt người, từ năm ${khoa[0].y} đến năm ${khoa.at(-1).y}.</p>
    </section>`;
}

export function seo() {
  const goc = layGoc();
  return {
    name: 'seo', enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const lay = (re) => re.exec(html)[1];
        const cac = the(goc, lay(/<title>(.*?)<\/title>/), lay(/<meta name="description" content="(.*?)"/));
        return html.replace('<!--seo-->', () => cac).replace('<!--gioithieu-->', gioiThieu);
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${goc}sitemap.xml\n` });
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <url>\n    <loc>${esc(goc)}</loc>\n    <image:image><image:loc>${esc(goc + ANH)}</image:loc></image:image>\n  </url>\n</urlset>\n` });
        // mã đã gộp nặng 1,4 MB: đưa xuống cuối trang để chữ, kiểu và thẻ chia sẻ tới trước
        const f = bundle['index.html'], s = String(f.source), a = s.indexOf('<script type="module"'), b = s.indexOf('</script>', a) + 9, con = s.slice(0, a) + s.slice(b), z = con.lastIndexOf('</body>');
        if (a < 0 || z < 0) this.error('SEO: không tìm thấy thẻ script hoặc </body> trong index.html');
        f.source = `${con.slice(0, z)}${s.slice(a, b)}\n  ${con.slice(z)}`;
      },
    },
  };
}
