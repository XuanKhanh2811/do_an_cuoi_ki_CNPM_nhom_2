# KỊCH BẢN DEMO & HƯỚNG DẪN VẤN ĐÁP CUỐI KỲ — NHÓM 02 (MODULE RR7)

> Tài liệu nội bộ giúp cả 5 thành viên Nhóm 02 phối hợp demo mượt mà trong **5 phút** và trả lời tự tin mọi câu hỏi vấn đáp của cô Vũ Thị Trà.

---

## PHẦN A — KỊCH BẢN DEMO TRỰC TIẾP (5 PHÚT GHI ĐIỂM TỐI ĐA)

### Chuẩn bị trước khi lên trình bày (1 phút)
1. Mở sẵn **Terminal** tại thư mục dự án, chạy `npm start` (`http://localhost:3000`).
2. Mở sẵn **4 tab trình duyệt** (`customer.html`, `manager.html`, `staff.html`, `admin.html`).
3. Vào tab `admin.html` bấm nút **🔄 Khôi phục dữ liệu mẫu** để đảm bảo dữ liệu sạch chuẩn 5 phiếu (`#TK101`–`#TK105`).
4. Mở sẵn tab **GitHub Repository** (có tab *Actions* hiện dấu tick xanh chạy CI Unit Test).

### Luồng Demo 5 bước liền mạch
1. **Bước 1 — Customer tạo phiếu & Demo chặn tạo trùng lặp (`customer.html`, 1 phút):**
   - Chọn phòng `P.501 - Võ Quốc Anh`, nhập tiêu đề `"Vòi nước bồn rửa mặt bị gãy"`, mô tả `"Bị rò từ sáng nay cần sửa gấp"`, bấm **Gửi Đến Ban Quản Lý** → sinh mã `#TK106` trạng thái *Chờ xử lý*.
   - **Điểm ăn điểm trực tiếp từ góp ý cô Trà:** Nhập lại **y hệt** tiêu đề đó bấm Gửi lần 2 → hệ thống hiện khung cảnh báo đỏ chặn trùng lặp kèm mã `#TK106`, không cho tạo thêm phiếu rác.
   - Thử gửi tin nhắn `<script>alert('xss')</script>` trong khung chat → hiển thị an toàn dạng chữ thuần, không bật popup script (chứng minh chống XSS).
2. **Bước 2 — Manager phân công nhân sự (`manager.html`, 45 giây):**
   - Thấy phiếu `#TK106` tự xuất hiện ở bảng Quản lý.
   - Chọn kỹ thuật viên `Nguyễn Văn Thu (Điện Nước)` → bấm **Lưu Gán** → trạng thái tự chuyển sang *Đang xử lý (`In_Progress`)* và sinh tin nhắn `[ĐIỀU PHỐI]`.
3. **Bước 3 — Staff xếp lịch & Hoàn tất (`staff.html`, 45 giây):**
   - Chọn nhân viên `Nguyễn Văn Thu (Điện Nước)` → thấy `#TK106` đã lọc đúng cho anh Thu.
   - Chọn ngày giờ sửa → bấm **Lưu & Báo Lịch** → tự gửi tin nhắn `[THÔNG BÁO LỊCH HẸN]` sang Cư dân.
   - Chuyển tiến độ sang **Đã sửa xong hoàn tất (`Resolved`)** → bấm **Cập nhật**.
4. **Bước 4 — Customer đánh giá 5 sao & Manager Đóng phiếu + Admin KPI (`customer.html` → `manager.html` → `admin.html`, 1 phút):**
   - Ở `customer.html`: khung đánh giá sao tự hiện trên `#TK106` → chọn **5 sao** + nhận xét → bấm **Gửi đánh giá**.
   - Ở `manager.html`: bấm nút **Đóng phiếu** trên `#TK106` → chuyển sang *Đã đóng phiếu (`Closed`)*.
   - Ở `admin.html`: chỉ 5 thẻ KPI nhảy số tức thời (Tổng phiếu, Tỷ lệ hoàn tất, Đánh giá TB) và thử bộ lọc kết hợp Danh mục + Trạng thái.
5. **Bước 5 — Chạy Unit Test & Coverage trực tiếp (`Terminal`, 1.5 phút):**
   - Mở tab terminal thứ 2, gõ: `npm run test:coverage`.
   - Chỉ bảng kết quả xanh toàn bộ **6 Test Suites / 114 Unit Tests PASS**, Coverage **>96% Statements, 100% Functions**.
   - Mở `coverage/index.html` trên trình duyệt cho cô xem chi tiết từng dòng code đã phủ test.

---

## PHẦN B — PHÂN CÔNG TRẢ LỜI VẤN ĐÁP CHO 5 THÀNH VIÊN

### 1. Bùi Xuân Khánh (`3120224073`) — Kiến trúc Core JS, Sync Cloud & CI
- **Câu hỏi hay gặp:** *"Tại sao nhóm tách file ra `src/` thay vì viết trong HTML như giữa kỳ?"*
  - **Trả lời:** Để tách biệt **Business Logic** khỏi **DOM** theo mô hình phân tầng (Layered Architecture). Nhờ dùng chuẩn UMD (`src/*.js`), cả 4 trang HTML lẫn Jest đều dùng chung **1 bộ mã nguồn thật duy nhất**, đảm bảo Unit Test kiểm chứng đúng logic chạy ngoài web.
- **Câu hỏi hay gặp:** *"Đồng bộ Cloud làm sao tránh vòng lặp vô tận (Infinite Loop)?"*
  - **Trả lời:** Dùng cờ khóa `isSyncing` trong `src/syncService.js` và so sánh chuỗi JSON (`localStr !== cloudStr`) — chỉ ghi và render lại khi dữ liệu thực sự thay đổi; dùng Dependency Injection (`storage`, `fetchFn`) để mock và test được cả lỗi mạng HTTP 500 lẫn lỗi đầy bộ nhớ `QuotaExceededError`.

### 2. Trần Quốc Trường (`3120224167`) — `customer.html`, `staff.html`, `sanitizer` & `validation`
- **Câu hỏi hay gặp:** *"Em chống XSS bằng cách nào? Nếu người dùng nhập `<img src=x onerror=alert(1)>` thì sao?"*
  - **Trả lời:** Mọi chuỗi do người dùng nhập trước khi đưa vào `innerHTML` đều đi qua `sanitizer.escapeHtml()` chuyển `< > & " '` thành HTML entities (`&lt;`, `&gt;`, `&quot;`...), được kiểm chứng tại `tests/sanitizer.test.js` (`UT-SAN-01` → `UT-SAN-09`).
- **Câu hỏi hay gặp:** *"Em áp dụng kỹ thuật gì khi viết `tests/validation.test.js`?"*
  - **Trả lời:** Áp dụng **Phân hoạch tương đương (EP)** (5 danh mục hợp lệ vs. danh mục lạ; nhân viên hợp lệ vs. ngoài danh sách) và **Phân tích giá trị biên (BVA)** (số phòng `1/2/30/31`, tiêu đề `4/5/200/201`, đánh giá sao `0/1/5/6/3.5`, thời gian hẹn quá khứ vs. hiện tại).

### 3. Trương Quốc Anh (`3120224005`) — `manager.html`, `admin.html`, `filterService` & `dashboardService`
- **Câu hỏi hay gặp:** *"Bộ lọc Admin xử lý tìm kiếm đa tiêu chí như thế nào?"*
  - **Trả lời:** Hàm `filterTickets()` trong `src/filterService.js` áp dụng logic giao nhau **AND** trên 3 tiêu chí (Từ khóa tìm trên `#TK`, số phòng, tên cư dân, tiêu đề, mô tả + Danh mục + Trạng thái), không phân biệt chữ hoa/thường (`UT-FLT-05` → `UT-FLT-08`).
- **Câu hỏi hay gặp:** *"Các chỉ số KPI trên Admin tính ở đâu?"*
  - **Trả lời:** Tập trung tại `calculateDashboardMetrics()` trong `src/dashboardService.js`, tính tổng phiếu, số phiếu theo từng trạng thái, tỷ lệ hoàn tất `(Resolved + Closed) / Total * 100%` và điểm sao trung bình làm tròn 1 chữ số thập phân (`UT-DSH-01` → `UT-DSH-04`).

### 4. Đặng Nhật Thanh (`3120224131`) — SQL 3NF, `ticketService.test.js` & `syncService.test.js`
- **Câu hỏi hay gặp:** *"Hôm bữa cô bảo tạo phiếu rồi tạo thêm cái nữa không được, nhóm xử lý và test ở đâu?"*
  - **Trả lời:** Xử lý tại `findDuplicateOpenTicket()` và `countOpenTicketsByRoom()` trong `src/ticketService.js`, kiểm chứng bằng 3 test case `UT-TKT-05b`, `UT-TKT-05c`, `UT-TKT-05d`:
    - Tạo trùng *(cùng phòng + danh mục + tiêu đề)* khi phiếu cũ đang `Pending`/`In_Progress` → **chặn**.
    - Phiếu cũ đã `Resolved`/`Closed` hoặc khác phòng → **cho tạo lại**.
    - Vượt giới hạn phiếu đang mở/phòng (`maxOpenPerRoom`) → **chặn chống spam**.
- **Câu hỏi hay gặp:** *"Máy trạng thái có chặn chuyển trạng thái sai không?"*
  - **Trả lời:** Có! `validateStatusTransition()` chỉ cho phép luồng hợp lệ `Pending → In_Progress → Resolved → Closed` (và mở lại `Resolved → In_Progress`), chặn nhảy cóc `Pending → Closed` hoặc sửa phiếu `Closed`, trừ khi có quyền `isAdmin: true` (`UT-VAL-17`, `UT-TKT-13`).

### 5. Lê Văn Bình (`3120224012`) — Requirement & Design, Báo cáo Cuối kỳ & Release Notes
- **Câu hỏi hay gặp:** *"Lược đồ CSDL 3NF gồm những bảng nào và ánh xạ sang code ra sao?"*
  - **Trả lời:** Gồm 5 bảng chuẩn 3NF trong `docs/database/homerent_rr7.sql`: `Users`, `SupportCategory`, `SupportTickets` (có khóa ngoại `user_id`, `category_id`, `assigned_staff_id` và `scheduled_time`), `TicketResponses`, `TicketFeedback` (`ticket_id UNIQUE` + `CHECK rating_stars BETWEEN 1 AND 5`). Cấu trúc JSON trong `src/constants.js` ánh xạ đồng dạng 1:1.
- **Câu hỏi hay gặp:** *"Nếu cô muốn tải code về tự chạy trên máy cô thì làm sao?"*
  - **Trả lời:** Toàn bộ hướng dẫn cài đặt & lệnh chạy (`npm install`, `npm run test:coverage`, `npm start`) đã ghi rõ từng bước trong `RELEASE_NOTES.md` và `README.md`.

---

## PHẦN C — NẾU CÔ YÊU CẦU "THỬ SỬA CODE CHO TEST FAIL RỒI SỬA LẠI"

Ví dụ cô yêu cầu kiểm chứng Unit Test là thật (không phải test giả):
1. Mở `src/ticketService.js`, tạm comment dòng `if (duplicate) { ... }` (khoảng dòng 130) hoặc đổi `LIMITS.RATING_MAX` từ `5` thành `4` trong `src/constants.js`.
2. Chạy `npm test` → Jest lập tức báo **FAIL ĐỎ** chính xác ở `UT-TKT-05b` (hoặc `UT-VAL-14`).
3. Hoàn tác (`Ctrl + Z`), lưu lại và chạy `npm test` → **PASS XANH 100%** trở lại.
