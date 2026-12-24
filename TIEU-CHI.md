# Tiêu chí: bia đá và thông tin tiến sĩ

Làm đến khi đạt hết 12 tiêu chí thì dừng. Cột cuối ghi kết quả đo gần nhất.

| # | Tiêu chí | Cách kiểm | Kết quả |
|---|---|---|---|
| 1 | Đủ 82 khoa, 1.307 lượt người đỗ; số người mỗi hạng khớp tiêu đề khắc trên bia | `scripts/check-data.mjs` | Đạt. 82 khoa, 1.307 lượt người, số người từng hạng khớp |
| 2 | Mọi tên, năm, quê lấy từ nguồn đã tải; hai bản văn bia khớp nhau; chỗ mâu thuẫn thì ghi chú hoặc bỏ trống | đối chiếu tự động hai nguồn | Đạt. 1.296/1.297 tên khớp bản dịch văn bia; 1 tên sửa theo Đăng khoa lục. Khoa 1565 thiếu trong bản dịch nên lấy theo Đăng khoa lục. Mười hai khoa có ghi chú về chỗ các nguồn khác nhau |
| 3 | Mỗi khoa có can chi, niên hiệu, vua, người soạn, ngày dựng; can chi khớp năm theo phép tính lịch | `scripts/check-data.mjs` | Đạt cả 82 khoa |
| 4 | Đúng 82 bia: 80 trong tám nhà bia, 2 trong đình; kích thước theo số đo thật | đếm trong cảnh | Đạt. Tám nhà mỗi nhà 10 bia, hai đình mỗi đình 1 bia. Bia 1589 và 1598 không có số đo nên dùng cỡ trung bình của cùng kiểu |
| 5 | Ba kiểu bia (1484–1536, 1653, 1717–1780) đặt cạnh ảnh thật thì nhận ra được: vòm trán, diềm, rùa, màu đá | ảnh ghép cạnh nhau | Đạt. So 1466, 1511, 1598, 1652, 1721, 1763 với ảnh của Trung tâm Văn Miếu |
| 6 | Lại gần đọc được nhan đề và tên tiến sĩ chữ Hán của đúng khoa đó | ảnh chụp | Đạt. Xem `progress/10b-ten-tren-bia.jpg` |
| 7 | Bấm bia nào ra đúng khoa đó, thử cả 82; bay tới nơi bia nằm trọn trong khung, không bị che | `scripts/check-bia.mjs` | Đạt 82/82 ở tám cỡ màn hình, từ 320×568 đến 2560×1440; mặt bia lộ 100% |
| 8 | Tìm theo tên (có dấu hoặc không dấu), năm, quê; mở đúng bia | `scripts/check-bia.mjs` | Đạt 27/27 mục; thử đủ 1.307 tên, có dấu và không dấu |
| 9 | Dùng được bằng chuột, bàn phím, cảm ứng; màn hình 320–2560 px; không đè, không cắt chữ; tương phản chữ từ 4,5:1 ở cả ba buổi | `scripts/check-ui.mjs`, `scripts/check-bia.mjs` | Đạt 22/22 mục; tương phản thấp nhất 5,38 (ngày), 5,18 (chiều), 7,15 (đêm) |
| 10 | Không lỗi console; thời gian vẽ khung hình tăng không quá 10% so với trước; bản một tệp chạy khi không có mạng | `scripts/bench.mjs`, `dist/index.html` | Đạt. Trung bình 13,3 → 13,8 ms (thêm 3,5%), góc nặng nhất thêm 6%. Bản một tệp 1,39 MB, không gọi ra ngoài. Trang mở chậm hơn khoảng 0,4 giây |
| 11 | Mọi kiểm thử cũ và mới đều đạt | cả bộ `scripts/check-*.mjs` | Đạt. `check-data`, `check-bia` (5 phần), `check-ui` (4 phần) |
| 12 | Ảnh chụp mọi góc, cả ba buổi, không còn lỗi nhìn thấy được | xem ảnh | Đạt. Xem đủ 82 bia ở cả ngày, chiều, đêm, thêm sân bia và toàn cảnh |
