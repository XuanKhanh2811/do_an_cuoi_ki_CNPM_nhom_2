# RELEASE NOTES — HomeRent System (Module RR7)

**Phiên bản:** `v2.3.0` (Gói sản phẩm Cuối kỳ — Bộ phận Chuyên Trách Toàn Diện, Phản Ứng Nhanh An Ninh 24/7, Đánh Giá Sao Trực Tiếp & Backend RESTful API)  
**Môn học:** Công Nghệ Phần Mềm  
**Giảng viên hướng dẫn:** Cô Vũ Thị Trà  
**Đơn vị:** Khoa Toán – Tin, Trường Đại học Sư phạm – Đại học Đà Nẵng  
**Lớp:** `24CNTT3` — **Nhóm thực hiện:** **Nhóm 02**

---

## 1. Thông Tin Nhóm & Tỷ Lệ Đóng Góp

| STT | Họ và tên | Mã sinh viên | Vai trò / Nhiệm vụ đảm nhiệm | Sản phẩm bàn giao chính | Tỷ lệ đóng góp |
| :-: | :--- | :---: | :--- | :--- | :---: |
| 1 | **Bùi Xuân Khánh** *(Trưởng nhóm)* | `3120224073` | Kiến trúc Modular Core JS (`src/`), xây dựng **Backend Node.js RESTful API (`src/apiServer.js`, `server.js`)**, cơ chế đồng bộ `syncService.js`, cấu hình Jest & CI GitHub Actions, điều phối và tích hợp gói cuối kỳ. | `src/apiServer.js`, `src/syncService.js`, `src/constants.js`, `server.js`, cấu hình Jest & CI, quản lý GitHub repo. | **20%** |
| 2 | **Trần Quốc Trường** | `3120224167` | Xây dựng & nâng cấp giao diện Cư dân (`customer.html`) và Kỹ thuật viên (`staff.html`); bổ sung chức năng nghiệm thu & đánh giá chất lượng 1–5 sao, phòng vệ XSS và viết Unit Test cho `sanitizer` & `validation`. | `customer.html`, `staff.html`, `tests/sanitizer.test.js`, `tests/validation.test.js`. | **20%** |
| 3 | **Trương Quốc Anh** | `3120224005` | Xây dựng & nâng cấp giao diện Quản lý (`manager.html`) và Super Admin (`admin.html`); hoàn thiện quy trình duyệt đóng phiếu (`Closed`), KPI Dashboard (tỷ lệ hoàn tất, điểm sao TB) và Unit Test cho `filterService` & `dashboardService`. | `manager.html`, `admin.html`, `tests/filterService.test.js`, `tests/dashboardService.test.js`. | **20%** |
| 4 | **Đặng Nhật Thanh** | `3120224131` | Thiết kế CSDL MySQL chuẩn 3NF (`homerent_rr7.sql`) + **20 ca kiểm thử tầng CSDL (`test_homerent_rr7.sql`)**, đặc tả kịch bản kiểm thử (EP, BVA, State Transition), viết Unit Test cho `ticketService`, `syncService` và **REST API Integration Test (`tests/api.test.js`)**. | `docs/database/homerent_rr7.sql`, `test_homerent_rr7.sql`, `tests/ticketService.test.js`, `tests/syncService.test.js`, `tests/api.test.js`, `docs/UNIT_TEST_REPORT.md`. | **20%** |
| 5 | **Lê Văn Bình** | `3120224012` | Soạn thảo và chuẩn hóa Báo cáo Cuối kỳ (`docs/02_RR7_Bao_Cao_Cuoi_Ky.docx`, `REQUIREMENT_AND_DESIGN.md`), sơ đồ quy trình/Sequence/ERD, `RELEASE_NOTES.md`, `README.md` và kịch bản Demo & vấn đáp (`DEMO_AND_QA_GUIDE.md`). | `docs/02_RR7_Bao_Cao_Cuoi_Ky.docx`, `docs/REQUIREMENT_AND_DESIGN.md`, `docs/DEMO_AND_QA_GUIDE.md`, `RELEASE_NOTES.md`, `README.md`. | **20%** |
| | **Tổng cộng** | | **5 thành viên** | **Hoàn thành 100% 4 hạng mục cuối kỳ** | **100%** |

> *Lưu ý: Tỷ lệ đóng góp được nhóm thống nhất chia đều 20%/thành viên theo khối lượng công việc thực tế hoàn thành 100% đúng hạn (có thể điều chỉnh trước khi nộp nếu nhóm họp lại).*

---

## 2. Những Điểm Cải Tiến Nổi Bật Ở Phiên Bản Cuối Kỳ (`v2.0.0`)

So với bản Prototype Giữa kỳ (`v1.0.0`), phiên bản Cuối kỳ đã khắc phục toàn diện các tồn đọng kỹ thuật:

1. **Tái cấu trúc kiến trúc (Modular Core JS Architecture):**
   - Tách toàn bộ logic nghiệp vụ khỏi 4 file HTML thành 7 module độc lập trong thư mục `src/` (`constants.js`, `sanitizer.js`, `validation.js`, `ticketService.js`, `filterService.js`, `dashboardService.js`, `syncService.js`).
   - Hỗ trợ chuẩn UMD: vừa nạp trực tiếp trên trình duyệt (không cần build phức tạp, chạy tốt trên GitHub Pages), vừa `require()` trực tiếp trong Jest để **Unit Test trên chính mã nguồn thật**.
2. **Sửa triệt để các lỗi giao diện & đồng bộ:**
   - Khắc phục lỗi lệch tên hàm render (`renderCustomerTickets` / `renderManagerTickets` / `renderAdminTickets`) khiến dữ liệu không tự hiển thị khi mở trang hoặc khi đồng bộ Cloud.
   - Chuyển cơ chế sinh mã phiếu từ `Math.random()` sang tăng tuần tự duy nhất (`generateTicketId`), loại bỏ nguy cơ trùng mã `#TK`.
3. **Hoàn thiện 100% tính năng khớp với Requirement & Design:**
   - Bổ sung chức năng **Chặn tạo phiếu trùng lặp** (cùng phòng + danh mục + tiêu đề đang mở) và giới hạn tối đa 5 phiếu mở/phòng để chống spam (`findDuplicateOpenTicket`, `countOpenTicketsByRoom`).
   - Bổ sung cơ chế **tự chuẩn hóa dữ liệu cũ từ Firebase** (`normalizeTicket`) và nút **Khôi phục dữ liệu mẫu** trên `admin.html` đảm bảo buổi demo luôn sạch dữ liệu.
   - Bổ sung chức năng **Nghiệm thu & Đánh giá 1–5 sao kèm nhận xét ngay trong hộp chat** (`submitFeedback` + `calculateStaffRatings`) đồng bộ với bảng `TicketFeedback` và hiển thị **Bảng Xếp Hạng Độ Uy Tín** (số sao trung bình) của từng bộ phận trên cả 4 vai trò (`Customer`, `Staff`, `Manager`, `Admin`).
   - Mở rộng danh sách **5 Bộ phận / Tổ chuyên trách toàn diện** (`Tổ Kỹ Thuật & Hạ Tầng`, `Tổ Thiết Bị & Nội Thất`, `Tổ Vệ Sinh & Tiện Ích Chung`, `Bộ Phận CSKH & Kế Toán`, `Ban An Ninh – Trực Ca 24/7`) phủ toàn bộ các vấn đề vận hành tòa nhà.
   - Bổ sung cơ chế **Phản Ứng Nhanh An Ninh 24/7 (`AUTO_DISPATCH_RULES` & `SECURITY_HOTLINE`)**: sự cố thuộc danh mục `An ninh & Trật tự công cộng` (hoặc bấm nút **🚨 Báo Động Nhanh 1-Click** / **📞 Gọi Bảo Vệ 24/7** trên `customer.html`) được **tự động chuyển thẳng tới `Ban An Ninh – Trực Ca 24/7`** với mức `Urgent` và trạng thái `In_Progress` ngay lập tức, không cần chờ Quản lý duyệt đơn.
   - Bổ sung trạng thái **Đóng phiếu (`Closed`)** và máy trạng thái kiểm soát chuyển đổi hợp lệ (`Pending → In_Progress → Resolved → Closed`) trên `manager.html` và `admin.html`.
   - Cài đặt cơ chế **chống XSS thực sự** (`escapeHtml`) tại toàn bộ vị trí hiển thị dữ liệu người dùng và tin nhắn chat.
   - Đồng bộ 100% file SQL `docs/database/homerent_rr7.sql` (đầy đủ `scheduled_time`, `assigned_staff_id`, 4 vai trò người dùng và dữ liệu mẫu khớp với `SEED_TICKETS`).
4. **Nâng cấp Backend Node.js RESTful API thật (`src/apiServer.js`) & Kiểm thử tầng CSDL (`test_homerent_rr7.sql`):**
   - Bổ sung bộ RESTful API đầy đủ (`/api/health`, `/api/tickets`, `/api/tickets/:id/assign|schedule|status|close|messages|read|feedback`, `/api/dashboard/metrics`, `/api/tickets/reset`) lưu tập trung trên `data/tickets.json`, tự động đồng bộ khi chạy `npm start` (không phụ thuộc hạn dùng Firebase Test Mode) và có kiểm soát bảo mật chặn Path Traversal (`403`).
   - Bổ sung lớp **Đăng nhập mô phỏng (Mock Auth Stub thay cho Module RR1 – Phân quyền)** tại `src/authService.js` với 4 tài khoản mẫu (`customer`, `staff`, `manager`, `admin` — mật khẩu `123456`) kèm nút vào nhanh 1-click trên `index.html`. Lưu phiên theo từng tab (`sessionStorage`) giúp vừa chặn truy cập URL trái vai trò (Role Guard), vừa mở song song 4 tab demo.
   - Bổ sung **8 bộ test suite với 143/143 Tests PASS** (7 bộ Unit Test nghiệp vụ + RBAC + 1 bộ REST API Integration Test `tests/api.test.js`), đạt **95.28% Statements / 87.00% Branches / 100% Functions / 96.61% Lines**, tự động chạy trên GitHub Actions CI.
   - Bổ sung **20 ca kiểm thử ràng buộc tầng CSDL MySQL** (`docs/database/test_homerent_rr7.sql`) kiểm chứng `FK`, `CHECK`, `UNIQUE`, `ENUM`, `ON DELETE CASCADE` và `ON DELETE SET NULL`.
   - Bổ sung hướng dẫn phân công đẩy Git cho 5 thành viên tại `docs/PHAN_CONG_GIT.md`.

---

## 3. Chú Giải Cách Cài Đặt & Chạy Source Code

### 3.1. Yêu cầu môi trường
- **Node.js** phiên bản `>= 18.x` (khuyến nghị LTS `20.x` hoặc mới hơn) kèm `npm`.
- Trình duyệt web hiện đại (Google Chrome, Microsoft Edge, Firefox hoặc Safari).
- *(Tùy chọn)* **MySQL 8.0+ / MySQL Workbench** nếu muốn nạp và truy vấn trực tiếp file CSDL `docs/database/homerent_rr7.sql`.

Kiểm tra nhanh môi trường trên máy:
```bash
node -v
npm -v
```

### 3.2. Bước 1 — Tải mã nguồn & Cài đặt thư viện
```bash
# Clone repository từ GitHub
git clone https://github.com/XuanKhanh2811/do_an_cuoi_ki_CNPM_nhom_2.git
cd do_an_cuoi_ki_CNPM_nhom_2

# Cài đặt Jest (thư viện phục vụ chạy Unit Test)
npm install
```

### 3.3. Bước 2 — Chạy ứng dụng Web (Source Code)

**Cách A — Chạy Local Server bằng Node.js (Khuyến nghị):**
```bash
npm start
```
Sau khi terminal hiển thị:
```text
HomeRent Module RR7 đang chạy tại: http://localhost:3000
```
Mở trình duyệt truy cập **`http://localhost:3000`** để đăng nhập (mô phỏng RR1, mật khẩu chung `123456`: `customer`, `staff`, `manager`, `admin`) hoặc bấm 4 nút **Đăng nhập nhanh 1-click** vào từng vai trò:
- **Cư dân (Customer):** `http://localhost:3000/customer.html`
- **Kỹ thuật viên (Staff):** `http://localhost:3000/staff.html`
- **Quản lý tòa nhà (Manager):** `http://localhost:3000/manager.html`
- **Quản trị tối cao (Admin):** `http://localhost:3000/admin.html`

> **Mẹo demo thực tế:** Mở song song 2 tab (ví dụ Tab 1 mở `customer.html`, Tab 2 mở `manager.html` hoặc `staff.html`) để quan sát việc tạo phiếu, phân công thợ, xếp lịch, chat hai chiều và đánh giá 1–5 sao đồng bộ tức thời.

**Cách B — Chạy trực tiếp trên trình duyệt hoặc GitHub Pages:**
- Không cần bước build. Có thể mở trực tiếp file `index.html` trên trình duyệt hoặc truy cập link GitHub Pages của nhóm.

### 3.4. Bước 3 — Chạy bộ kiểm thử đơn vị (Unit Test & Coverage)
```bash
# Chạy toàn bộ Unit Test với kết quả chi tiết từng test case
npm test

# Chạy Unit Test kèm thống kê độ phủ mã nguồn (Code Coverage)
npm run test:coverage
```
Sau khi chạy `npm run test:coverage`, báo cáo HTML trực quan được sinh tại `coverage/index.html` (mở bằng trình duyệt để xem chi tiết từng dòng lệnh đã được phủ).

### 3.5. Bước 4 — Nạp & Kiểm thử cơ sở dữ liệu MySQL (Tùy chọn kiểm chứng tầng CSDL)
1. Mở **MySQL Workbench** (hoặc MySQL CLI).
2. Mở file `docs/database/homerent_rr7.sql` và bấm **Execute (⚡)** để khởi tạo 5 bảng chuẩn 3NF (`Users`, `SupportCategory`, `SupportTickets`, `TicketResponses`, `TicketFeedback`) cùng dữ liệu mẫu.
3. Mở tiếp file `docs/database/test_homerent_rr7.sql` và bấm **Execute (⚡)** để chạy **20 ca kiểm thử ràng buộc CSDL (`T01`–`T20`)** tự động kiểm tra `FK`, `CHECK`, `UNIQUE`, `ENUM`, `CASCADE`, `SET NULL` (tự động `ROLLBACK` sạch dữ liệu mẫu).
