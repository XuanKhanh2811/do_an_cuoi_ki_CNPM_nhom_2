# HomeRent System — Module RR7: Chăm Sóc Khách Hàng & Quản Lý Sự Cố Toàn Diện

> **Bài Cuối Kỳ Môn Công Nghệ Phần Mềm**
> Trường Đại học Sư phạm — Đại học Đà Nẵng | Khoa Toán – Tin | Lớp `24CNTT3` | **Nhóm 02**

---

## Cấu Trúc Gói Sản Phẩm Cuối Kỳ (Đúng 4 Hạng Mục Yêu Cầu)

| STT | Hạng mục yêu cầu | Thư mục / Tệp trong Repository | Mô tả chi tiết |
| :-: | :--- | :--- | :--- |
| **1** | **Requirement & Design** | [`docs/`](docs/) | Báo cáo cuối kỳ hoàn chỉnh ([`02_RR7_Bao_Cao_Cuoi_Ky.docx`](docs/02_RR7_Bao_Cao_Cuoi_Ky.docx)), tài liệu đặc tả Markdown ([`REQUIREMENT_AND_DESIGN.md`](docs/REQUIREMENT_AND_DESIGN.md)), sơ đồ kiến trúc/ERD/Sequence, lược đồ SQL chuẩn 3NF ([`homerent_rr7.sql`](docs/database/homerent_rr7.sql)) và 20 ca kiểm thử tầng CSDL ([`test_homerent_rr7.sql`](docs/database/test_homerent_rr7.sql)). |
| **2** | **Source Code** | [`src/`](src/), [`index.html`](index.html), [`customer.html`](customer.html), [`staff.html`](staff.html), [`manager.html`](manager.html), [`admin.html`](admin.html), [`server.js`](server.js) | **Backend Node.js RESTful API** (`src/apiServer.js`, lưu tập trung `data/tickets.json`) + 7 Core Business Logic Modules chuẩn UMD (`src/*.js`) + 4 giao diện vai trò (Customer, Staff, Manager, Admin), hỗ trợ chạy cả local (`npm start`) lẫn GitHub Pages. |
| **3** | **Unit Test** | [`tests/`](tests/), [`jest.config.js`](jest.config.js), [`docs/UNIT_TEST_REPORT.md`](docs/UNIT_TEST_REPORT.md) | **8 bộ kiểm thử tự động bằng Jest (143/143 PASS)**: 7 bộ Unit Test nghiệp vụ lõi + phân quyền RBAC + 1 bộ **REST API Integration Test** (`tests/api.test.js`), đạt **95.28% Statements / 87.00% Branches / 100% Functions / 96.61% Lines**, chạy tự động trên GitHub Actions CI. |
| **4** | **Release Notes** | [`RELEASE_NOTES.md`](RELEASE_NOTES.md), [`docs/PHAN_CONG_GIT.md`](docs/PHAN_CONG_GIT.md) | Thông tin thành viên Nhóm 02, bảng phân công & **% đóng góp**, hướng dẫn chia nhánh Git 5 người, lịch sử thay đổi và **chú giải chi tiết cách chạy Source Code & Unit Test**. |

---

## Kiến Trúc Mã Nguồn (Modular Architecture)

```text
homerent-rr7-final/
├── docs/
│   ├── 02_RR7_Bao_Cao_Cuoi_Ky.docx        # Báo cáo Cuối kỳ hoàn chỉnh (đủ 4 phần + ảnh Coverage)
│   ├── REQUIREMENT_AND_DESIGN.md          # Tóm tắt đặc tả yêu cầu, thiết kế & máy trạng thái
│   ├── UNIT_TEST_REPORT.md                # Đặc tả kịch bản Unit Test & kết quả Code Coverage
│   ├── DEMO_AND_QA_GUIDE.md               # Kịch bản Demo 5 phút & hướng dẫn vấn đáp 5 thành viên
│   ├── PHAN_CONG_GIT.md                   # Hướng dẫn chia file & Pull Request cho 5 thành viên
│   ├── database/
│   │   ├── homerent_rr7.sql               # Lược đồ CSDL MySQL chuẩn 3NF (5 bảng + dữ liệu mẫu)
│   │   └── test_homerent_rr7.sql          # 20 ca kiểm thử ràng buộc tầng CSDL (FK, CHECK, UNIQUE, CASCADE)
│   └── images/                            # Sơ đồ quy trình, Sequence, ERD Workbench, ảnh Jest Coverage
├── src/                                   # Core JS Modules + Node.js RESTful API Backend
│   ├── apiServer.js                       # RESTful API (/api/tickets, /api/dashboard/metrics, static security)
│   ├── authService.js                     # Mock Auth Stub thay cho RR1 + Role Guard bảo vệ phân quyền RBAC
│   ├── constants.js                       # Trạng thái, vòng đời chuyển trạng thái, danh mục, giới hạn biên
│   ├── sanitizer.js                       # Chống XSS (escapeHtml, sanitizeText, containsDangerousHtml)
│   ├── validation.js                      # Kiểm tra hợp lệ đầu vào (Form, Lịch hẹn, Chat, Rating 1-5)
│   ├── ticketService.js                   # Nghiệp vụ lõi (Tạo, Chống trùng, Gán thợ, Hẹn lịch, Đóng phiếu, Chat, Đánh giá)
│   ├── filterService.js                   # Lọc theo phòng, nhân viên, lọc đa tiêu chí AND & sắp xếp
│   ├── dashboardService.js                # Tính toán KPI Dashboard & số tin nhắn chưa đọc theo vai trò
│   ├── syncService.js                     # Đồng bộ tự động với Backend /api/tickets (local) hoặc Firebase (Pages)
│   └── index.js                           # Module entrypoint cho Node.js
├── tests/                                 # Bộ Unit Test & API Integration Test tự động (Jest - 143 tests)
│   ├── authService.test.js                # Unit Test Mock Auth RR1 & bảo vệ phân quyền 4 vai trò (RBAC)
│   ├── sanitizer.test.js
│   ├── validation.test.js
│   ├── ticketService.test.js
│   ├── filterService.test.js
│   ├── dashboardService.test.js
│   ├── syncService.test.js
│   └── api.test.js                        # Integration Test đầy đủ các REST API endpoint & bảo mật Path Traversal
├── index.html                             # Cổng điều hướng 4 vai trò (GitHub Pages entry)
├── customer.html                          # Giao diện Cư dân (Tạo phiếu, Chat, Đánh giá 1–5 sao)
├── staff.html                             # Giao diện Kỹ thuật viên (Xếp lịch, Cập nhật tiến độ, Chat)
├── manager.html                           # Giao diện Quản lý tòa nhà (Phân công thợ, Đóng phiếu, Chat)
├── admin.html                             # Trung tâm Super Admin (KPI, Lọc đa tiêu chí, Audit Chat, Xóa)
├── server.js                              # Local HTTP Server (Node.js thuần, không cần cài thêm thư viện)
├── package.json
├── jest.config.js
└── RELEASE_NOTES.md
```

---

## Chạy Nhanh (Quick Start)

Xem hướng dẫn chi tiết đầy đủ tại [`RELEASE_NOTES.md`](RELEASE_NOTES.md).

```bash
# 1. Cài đặt thư viện kiểm thử (Jest)
npm install

# 2. Chạy toàn bộ Unit Test + Báo cáo độ phủ (Code Coverage)
npm run test:coverage

# 3. Khởi chạy ứng dụng web tại http://localhost:3000
npm start
```
