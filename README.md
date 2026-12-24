# Văn Miếu – Quốc Tử Giám 3D

Mô hình 3D khu di tích Văn Miếu – Quốc Tử Giám (Hà Nội) chạy ngay trong trình duyệt, dựng bằng [three.js](https://threejs.org/). Bạn có thể xoay, phóng to, bay tới từng công trình, xem mưa nắng ngày đêm và tra cứu 82 bia tiến sĩ.

![Toàn cảnh khu di tích giữa khu phố xung quanh](docs/toan-canh.jpg)

🌐 [Mở mô hình trên web](https://quoctugiam.vercel.app/) · 🎬 [Xem đoạn phim giới thiệu 15 giây](phim/gioi-thieu-15s.mp4)

## Có gì trong mô hình

| | |
|---|---|
| ![Khuê Văn Các bên giếng Thiên Quang](docs/khue-van-cac.jpg)<br>**Toàn khu di tích.** Từ nghi môn, Khuê Văn Các, giếng Thiên Quang tới Đại Thành và nhà Thái Học, đặt đúng theo mặt bằng OpenStreetMap. | ![Bia tiến sĩ và bảng tra cứu](docs/bia-tien-si.jpg)<br>**82 bia tiến sĩ.** Bấm vào bia để đọc năm thi, đời vua, người soạn văn và danh sách người đỗ. Tìm được theo tên, quê, năm trong 1.307 lượt người. |
| ![Phố Văn Miếu trong mưa](docs/pho-mua.jpg)<br>**Bảy kiểu thời tiết.** Quang, nhiều mây, sương mù, trở gió, mưa rào, dông, tạnh mưa. Trời tự đổi ngẫu nhiên hoặc giữ yên theo ý bạn. | ![Trước cổng lúc tạnh mưa](docs/tanh-mua.jpg)<br>**Người và xe.** Khách đi dạo theo lối, mở ô khi mưa. Xe chạy trên phố và dừng nhường người sang đường. |
| ![Nhà Thái Học ban đêm](docs/thai-hoc-dem.jpg)<br>**Ngày, chiều, đêm.** Đèn lồng, đèn đường và cửa sổ nhà phố sáng dần khi trời tối. | ![Toàn cảnh ban đêm](docs/len-den.jpg)<br>**Máy quay tự bay.** Để yên một lúc, máy quay tự dạo quanh khu di tích. Chạm vào là dừng. |

Giao diện dùng được bằng chuột, bàn phím và cảm ứng, trên cả máy tính lẫn điện thoại:

| Máy tính | Điện thoại |
|---|---|
| <img src="docs/giao-dien.jpg" alt="Giao diện trên máy tính" width="640"> | <img src="docs/dien-thoai.jpg" alt="Giao diện trên điện thoại" width="330"> |

## Chạy thử

Cần Node.js 20.19 trở lên (hoặc 22.12 trở lên) và trình duyệt có WebGL 2.

```bash
npm install
npm run dev      # mở http://127.0.0.1:5173/
npm run build    # gói tất cả vào một tệp dist/index.html
```

Tệp `dist/index.html` mở thẳng bằng trình duyệt được, không cần mạng.

**Tên miền khi đưa lên mạng.** Ảnh thu nhỏ, canonical và `sitemap.xml` cần địa chỉ đầy đủ, mặc định là `https://quoctugiam.vercel.app/`. Đổi tên miền thì sửa `TEN_MIEN` trong `seo.js`, hoặc đặt biến khi build:

```bash
SITE_URL=https://ten-mien-cua-ban npm run build
```

**Phím tắt:** `H` ẩn hoặc hiện giao diện · `/` tìm bia · `←` `→` sang bia trước, bia sau · `Esc` quay lại.

**Tham số trên địa chỉ:**

| Tham số | Tác dụng |
|---|---|
| `?troi=mua` | Giữ yên một kiểu trời: `quang`, `may`, `suong`, `gio`, `mua`, `dong`, `tanh` |
| `?bay=0` | Tắt máy quay tự bay |
| `#khoa-1442` | Mở thẳng bia của khoa thi năm đó |

## Mã nguồn

Công trình, cây cối, hoạ tiết bề mặt đều sinh bằng mã, không dùng mô hình hay ảnh có sẵn.

| Tệp | Nội dung |
|---|---|
| `src/layout.js`, `site.js`, `buildings.js`, `roof.js`, `ornaments.js` | Mặt bằng, sân vườn, công trình, mái ngói, hoa văn |
| `src/materials.js`, `textures.js`, `lighting.js`, `post.js`, `water.js` | Vật liệu, ánh sáng, hậu kỳ, mặt nước |
| `src/thoitiet.js` | Thời tiết và ba buổi trong ngày |
| `src/dongdan.js`, `loidi.js` | Người đi bộ, xe cộ và lối đi |
| `src/khupho.js` | Khu phố xung quanh |
| `src/dao.js` | Máy quay tự bay |
| `src/bia.js`, `matbia.js`, `tracuu.js` | Bia tiến sĩ và bảng tra cứu |
| `src/data/` | Dữ liệu 82 khoa thi, văn bia chữ Hán, khu phố, lời giới thiệu từng khu |
| `seo.js`, `public/` | Thẻ chia sẻ, dữ liệu có cấu trúc, robots, sitemap; ảnh thu nhỏ và biểu tượng |
| `scripts/` | Kiểm thử, đo tốc độ, dựng dữ liệu khu phố |
| `progress/`, `TIEU-CHI.md` | Ảnh từng bước dựng và tiêu chí nghiệm thu phần bia |

Chạy kiểm thử khi `npm run dev` đang bật (cần Google Chrome; các tệp ghi sẵn đường dẫn trên macOS):

```bash
node scripts/check-ui.mjs desktop     # hoặc phone, flight, size, an
node scripts/check-troi.mjs doi       # hoặc di, bay, tay, dt, yen
node scripts/check-bia.mjs bia        # hoặc bia-dt, tim, man, tuongphan
node scripts/check-data.mjs
```

Phần SEO kiểm trên bản build, còn ảnh thu nhỏ dựng lại từ chính sa bàn:

```bash
npm run build && npm run preview   # rồi ở cửa sổ khác:
node scripts/check-seo.mjs
node scripts/thumbnail.mjs            # cần npm run dev, ghi vào public/
```

Skill [`seo-audit`](https://github.com/coreyhaines31/marketingskills) (MIT, bản `52e78c7`) đặt sẵn trong `.claude/skills/`, gọi bằng `/seo-audit` trong Claude Code.

## Nguồn tư liệu

| Tư liệu | Nguồn |
|---|---|
| Mặt bằng di tích, đường phố, nhà xung quanh | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), giấy phép ODbL |
| Bản dịch 82 bài văn bia | Viện Nghiên cứu Hán Nôm, chép lại ở [honinh.com](https://honinh.com/82-van-bia-tai-van-mieu-ha-noi-tu-khoa-thi-1442-den-khoa-thi-1779/) |
| Giới thiệu và ảnh chụp từng bia (để đối chiếu) | [Trung tâm Văn Miếu – Quốc Tử Giám](https://data.vanmieu.baotangso.com/welcome/biatiensy) |
| Đăng khoa lục 1779, chữ Hán | [Wikisource](https://zh.wikisource.org/wiki/鼎鍥大越歷朝登科錄) |
| Nguyên văn chữ Hán 16 bài văn bia | [Wikisource](https://vi.wikisource.org/wiki/Thể_loại:Bia_Văn_miếu_Hà_Nội) |
| Hồ sơ 82 bia đề danh tiến sĩ | [Cục Di sản văn hoá](https://dsvh.gov.vn/bia-de-danh-tien-si-tai-van-mieu-quoc-tu-giam-(ha-noi)) |

Dữ liệu khu phố trong `src/data/khupho.json` được rút ra từ OpenStreetMap nên cũng theo giấy phép ODbL.

## Giới hạn

- Đây là mô hình minh hoạ, không phải bản đo vẽ kiến trúc. Vị trí lấy theo bản đồ, còn chiều cao và chi tiết công trình là ước lượng theo tư liệu.
- Trong 1.770 khối nhà xung quanh, 201 khối lấy từ OpenStreetMap. Số còn lại là nhà ước lượng, chèn vào những ô phố bản đồ chưa vẽ.
- Chỗ các nguồn về bia không khớp nhau thì có ghi chú ngay trong bảng tra cứu.
