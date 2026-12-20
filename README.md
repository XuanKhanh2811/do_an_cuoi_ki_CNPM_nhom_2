# HomeRent System — Module RR7: Chăm Sóc Khách Hàng & Quản Lý Sự Cố Toàn Diện

[![RR7 Unit Test & Coverage CI](https://github.com/XuanKhanh2811/do_an_cuoi_ki_CNPM_nhom_2/actions/workflows/ci.yml/badge.svg)](https://github.com/XuanKhanh2811/do_an_cuoi_ki_CNPM_nhom_2/actions)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.x-339933?logo=node.js&logoColor=white)
![Jest](https://img.shields.io/badge/Tests-143%2F143%20PASS-16a34a?logo=jest&logoColor=white)
![Coverage](https://img.shields.io/badge/Coverage-95.28%25%20Stmts%20%7C%20100%25%20Funcs-2563eb)

> **Đồ Án Cuối Kỳ — Môn Công Nghệ Phần Mềm**  
> **Trường:** Đại học Sư phạm — Đại học Đà Nẵng | **Khoa:** Toán – Tin | **Lớp:** `24CNTT3`  
> **Nhóm thực hiện:** **Nhóm 02** | **Giảng viên hướng dẫn:** TS. Vũ Thị Trà  
> **Phiên bản:** `v2.3.0` (Final Release)

---

## 1. Bốn Hạng Mục Bàn Giao Cuối Kỳ

| STT | Hạng mục yêu cầu | Đường dẫn trong Repository | Nội dung chính |
| :-: | :--- | :--- | :--- |
| **1** | **Requirement & Design** | [`docs/`](docs/) | Báo cáo cuối kỳ ([`02_RR7_Bao_Cao_Cuoi_Ky.docx`](docs/02_RR7_Bao_Cao_Cuoi_Ky.docx)), đặc tả yêu cầu & thiết kế ([`REQUIREMENT_AND_DESIGN.md`](docs/REQUIREMENT_AND_DESIGN.md)), kịch bản demo/vấn đáp ([`DEMO_AND_QA_GUIDE.md`](docs/DEMO_AND_QA_GUIDE.md)), CSDL MySQL chuẩn 3NF ([`homerent_rr7.sql`](docs/database/homerent_rr7.sql)) và 20 ca kiểm thử SQL ([`test_homerent_rr7.sql`](docs/database/test_homerent_rr7.sql)). |
| **2** | **Source Code** | [`src/`](src/), [`index.html`](index.html), [`customer.html`](customer.html), [`staff.html`](staff.html), [`manager.html`](manager.html), [`admin.html`](admin.html), [`server.js`](server.js) | Backend Node.js RESTful API (`0` runtime dependency), 9 module lõi chuẩn UMD và 5 giao diện tách biệt theo 4 vai trò (`Customer`, `Staff`, `Manager`, `Admin`). |
| **3** | **Unit Test** | [`tests/`](tests/), [`jest.config.js`](jest.config.js), [`docs/UNIT_TEST_REPORT.md`](docs/UNIT_TEST_REPORT.md) | **8 bộ test suite bằng Jest (143/143 PASS)**: 7 bộ Unit Test nghiệp vụ + RBAC và 1 bộ Integration Test REST API, tự động chạy trên **GitHub Actions CI**. |
| **4** | **Release Notes** | [`RELEASE_NOTES.md`](RELEASE_NOTES.md), [`docs/PHAN_CONG_GIT.md`](docs/PHAN_CONG_GIT.md) | Thông tin nhóm, bảng phân công % đóng góp, quy trình Git và hướng dẫn cài đặt – chạy mã nguồn chi tiết. |

---

## 2. Các Tính Năng Nổi Bật (Module RR7)

- **Chống tạo phiếu trùng lặp & chống spam:** chặn tạo trùng khi cùng phòng, danh mục và tiêu đề đang mở (`Pending`/`In_Progress`), giới hạn tối đa 5 phiếu mở/phòng.
- **5 Bộ phận chuyên trách toàn diện:**
  1. `Tổ Kỹ Thuật & Hạ Tầng`
  2. `Tổ Thiết Bị & Nội Thất`
  3. `Tổ Vệ Sinh & Tiện Ích Chung`
  4. `Bộ Phận CSKH & Kế Toán`
  5. `Ban An Ninh – Trực Ca 24/7`
- **Phản ứng nhanh An ninh 24/7:** yêu cầu thuộc danh mục *An ninh & Trật tự công cộng* (hoặc bấm nút **🚨 Báo Động Nhanh 1-Click** / **📞 Gọi Bảo Vệ** trên `customer.html`) được **chuyển thẳng tới `Ban An Ninh – Trực Ca 24/7`** ở mức `Urgent` (`In_Progress`) ngay lập tức mà không chờ Quản lý phân công.
- **Chat hai chiều & Đánh giá 1–5 sao trực tiếp:** khách hàng gửi đánh giá sao ngay trong khung chat sau khi hoàn tất; hệ thống tự động tính **điểm uy tín trung bình (★/5)** cho từng bộ phận trên cả 4 trang vai trò.
- **Phân quyền & Bảo mật:** Mock Auth Stub mô phỏng phân hệ `RR1` (Role Guard chặn truy cập trái quyền theo từng tab bằng `sessionStorage`), chống **XSS** (`escapeHtml`) và chống **Path Traversal** (`403 Forbidden`) trên server tĩnh.
- **Đồng bộ linh hoạt:** tự động lưu tập trung qua Backend RESTful API (`/api/tickets`) khi chạy local bằng `npm start`, và fallback Firebase RTDB khi chạy tĩnh (GitHub Pages).

---

## 3. Thành Viên Nhóm 02 & Tỷ Lệ Đóng Góp

| STT | Họ và tên | MSSV | GitHub | Vai trò & Nhiệm vụ chính | Đóng góp |
| :-: | :--- | :---: | :--- | :--- | :---: |
| 1 | **Bùi Xuân Khánh** *(Trưởng nhóm)* | `3120224073` | [@XuanKhanh2811](https://github.com/XuanKhanh2811) | Kiến trúc Modular JS, Backend RESTful API (`apiServer.js`, `server.js`), `syncService.js`, `authService.js`, cấu hình Jest & CI GitHub Actions. | **20%** |
| 2 | **Trần Quốc Trường** | `3120224167` | [@QuocSchool](https://github.com/QuocSchool) | Chống XSS (`sanitizer.js`), `validation.js`, giao diện `customer.html`, `staff.html` và Unit Test tương ứng. | **20%** |
| 3 | **Trương Quốc Anh** | `3120224005` | [@quocanh169206](https://github.com/quocanh169206) | `filterService.js`, `dashboardService.js`, giao diện `manager.html`, `admin.html` và Unit Test tương ứng. | **20%** |
| 4 | **Đặng Nhật Thanh** | `3120224131` | [@Thanhsweet](https://github.com/Thanhsweet) | Nghiệp vụ lõi `ticketService.js`, CSDL MySQL 3NF + 20 SQL tests, Unit Test & API Integration Test, `UNIT_TEST_REPORT.md`. | **20%** |
| 5 | **Lê Văn Bình** | `3120224012` | [@mensle99-creator](https://github.com/mensle99-creator) | Báo cáo Cuối kỳ `.docx`, `REQUIREMENT_AND_DESIGN.md`, `RELEASE_NOTES.md`, `README.md`, `DEMO_AND_QA_GUIDE.md` và sơ đồ thiết kế. | **20%** |

---

## 4. Cấu Trúc Thư Mục Dự Án

```text
do_an_cuoi_ki_CNPM_nhom_2/
├── .github/workflows/ci.yml              # Tự động chạy Unit Test & Coverage trên GitHub Actions
├── docs/
│   ├── 02_RR7_Bao_Cao_Cuoi_Ky.docx       # Báo cáo Cuối kỳ hoàn chỉnh (chuẩn Heading & Mục lục tự động)
│   ├── REQUIREMENT_AND_DESIGN.md         # Đặc tả yêu cầu, thiết kế & máy trạng thái
│   ├── UNIT_TEST_REPORT.md               # Báo cáo kiểm thử & độ phủ mã nguồn
│   ├── DEMO_AND_QA_GUIDE.md              # Kịch bản demo & câu hỏi vấn đáp
│   ├── PHAN_CONG_GIT.md                  # Hướng dẫn phân công & quy trình Git 5 thành viên
│   ├── database/
│   │   ├── homerent_rr7.sql              # Lược đồ MySQL chuẩn 3NF (5 bảng + dữ liệu mẫu)
│   │   └── test_homerent_rr7.sql         # 20 ca kiểm thử ràng buộc CSDL (T01–T20)
│   └── images/                           # Sơ đồ quy trình, Sequence, ERD Workbench, ảnh Coverage
├── src/                                  # Core Business Logic Modules (UMD) + REST API Backend
│   ├── apiServer.js                      # RESTful API (14 endpoints) & bảo mật file tĩnh
│   ├── authService.js                    # Mock Auth Stub (RR1) & phân quyền RBAC
│   ├── constants.js                      # Trạng thái, 5 bộ phận, quy tắc An ninh 24/7, seed data
│   ├── sanitizer.js                      # Làm sạch chuỗi & chống XSS
│   ├── validation.js                     # Kiểm tra hợp lệ đầu vào (EP, BVA, State Transition)
│   ├── ticketService.js                  # Tạo/chống trùng/auto-dispatch 24/7/phân công/lịch/chat/sao
│   ├── filterService.js                  # Lọc đa tiêu chí AND & sắp xếp
│   ├── dashboardService.js               # KPI thống kê, unread badge & xếp hạng uy tín bộ phận
│   ├── syncService.js                    # Đồng bộ localStorage / REST API / Firebase
│   └── index.js                          # Barrel export cho Node.js
├── tests/                                # 8 bộ kiểm thử tự động Jest (143/143 PASS)
│   ├── authService.test.js
│   ├── sanitizer.test.js
│   ├── validation.test.js
│   ├── ticketService.test.js
│   ├── filterService.test.js
│   ├── dashboardService.test.js
│   ├── syncService.test.js
│   └── api.test.js                       # Integration Test RESTful API & Path Traversal
├── index.html                            # Cổng đăng nhập (Mock RR1) & chuyển vai trò 1-click
├── customer.html                         # Cổng Cư dân (tạo phiếu, SOS 24/7, chat, đánh giá sao)
├── staff.html                            # Cổng Bộ phận chuyên trách (lịch hẹn, tiến độ, uy tín sao)
├── manager.html                          # Cổng Quản lý tòa nhà (điều phối, bảng sao, đóng phiếu)
├── admin.html                            # Cổng Super Admin (KPI, lọc AND, ghi đè, khôi phục mẫu)
├── server.js                             # Entrypoint Node.js HTTP Server (tự đổi port 3000..3010)
├── jest.config.js                        # Ngưỡng bắt buộc Coverage (90 / 85 / 90 / 90)
├── package.json
└── RELEASE_NOTES.md
```

---

## 5. Hướng Dẫn Cài Đặt & Chạy Nhanh

### Yêu cầu môi trường
- **Node.js** `>= 18.x` kèm `npm`
- Trình duyệt web hiện đại (Chrome, Edge, Firefox...)
- *(Tùy chọn)* **MySQL 8.0+ / MySQL Workbench** để nạp và chạy kiểm thử SQL

### Các bước thực thi

```bash
# 1. Clone repository về máy
git clone https://github.com/XuanKhanh2811/do_an_cuoi_ki_CNPM_nhom_2.git
cd do_an_cuoi_ki_CNPM_nhom_2

# 2. Cài đặt thư viện kiểm thử (Jest)
npm install

# 3. Chạy toàn bộ Unit Test + Integration Test kèm báo cáo độ phủ
npm run test:coverage

# 4. Khởi chạy web ứng dụng (tự động mở cổng 3000, hoặc 3001..3010 nếu cổng 3000 bận)
npm start
```

Mở trình duyệt tại **`http://localhost:3000`** và sử dụng các tài khoản demo (hoặc bấm nút **Đăng nhập nhanh 1-click**):

| Vai trò | Tên đăng nhập | Mật khẩu | Trang truy cập |
| :--- | :---: | :---: | :--- |
| **Cư dân (Customer)** | `customer` | `123456` | `http://localhost:3000/customer.html` |
| **Bộ phận chuyên trách (Staff)** | `staff` | `123456` | `http://localhost:3000/staff.html` |
| **Quản lý tòa nhà (Manager)** | `manager` | `123456` | `http://localhost:3000/manager.html` |
| **Quản trị hệ thống (Admin)** | `admin` | `123456` | `http://localhost:3000/admin.html` |

*(Tùy chọn)* **Kiểm thử tầng CSDL MySQL 8.0+:** mở MySQL Workbench, chạy lần lượt [`docs/database/homerent_rr7.sql`](docs/database/homerent_rr7.sql) → [`docs/database/test_homerent_rr7.sql`](docs/database/test_homerent_rr7.sql) để thực thi **20 ca kiểm thử ràng buộc (`T01`–`T20`)**.

---

## 6. Kết Quả Kiểm Thử Tự Động (Jest)

| Chỉ số | Kết quả | Ngưỡng yêu cầu | Trạng thái |
| :--- | :---: | :---: | :---: |
| **Test Suites** | **8 / 8** | 100% | PASS |
| **Total Tests** | **143 / 143** | 100% | PASS |
| **Statements Coverage** | **95.28%** (`848/890`) | ≥ 90% | PASS |
| **Branches Coverage** | **87.00%** (`797/916`) | ≥ 85% | PASS |
| **Functions Coverage** | **100.00%** (`113/113`) | ≥ 90% | PASS |
| **Lines Coverage** | **96.61%** (`800/828`) | ≥ 90% | PASS |

Xem chi tiết kịch bản kiểm thử tại [`docs/UNIT_TEST_REPORT.md`](docs/UNIT_TEST_REPORT.md) và báo cáo HTML trực quan tại `coverage/index.html` sau khi chạy `npm run test:coverage`.

---

## 7. Liên Kết Tài Liệu Liên Quan
- 📝 [RELEASE_NOTES.md](RELEASE_NOTES.md) — Lịch sử thay đổi phiên bản & hướng dẫn đầy đủ
- 📘 [docs/REQUIREMENT_AND_DESIGN.md](docs/REQUIREMENT_AND_DESIGN.md) — Đặc tả yêu cầu & thiết kế hệ thống
- 🧪 [docs/UNIT_TEST_REPORT.md](docs/UNIT_TEST_REPORT.md) — Báo cáo kiểm thử đơn vị & độ phủ
- 🎤 [docs/DEMO_AND_QA_GUIDE.md](docs/DEMO_AND_QA_GUIDE.md) — Kịch bản demo 5 phút & vấn đáp
