# 3. BÁO CÁO & ĐẶC TẢ KIỂM THỬ ĐƠN VỊ (UNIT TEST SPECIFICATION & COVERAGE REPORT)

**Dự án:** HomeRent System — Module RR7 (Chăm Sóc Khách Hàng & Quản Lý Sự Cố)  
**Công cụ kiểm thử:** Jest `29.7.0` (`npm run test:coverage`)  
**Nguyên tắc kiểm thử:** Kiểm thử trực tiếp **100% trên mã nguồn nghiệp vụ thật** (`src/*.js`), không sao chép hàm giả; áp dụng Dependency Injection để giả lập (Mock/Stub) `localStorage` và `fetch` mà không phụ thuộc mạng hay trình duyệt.

---

## 3.1. Tổng Hợp Kết Quả Thực Thi Thực Tế

| Chỉ số kiểm thử | Kết quả đạt được | Ngưỡng yêu cầu (`jest.config.js`) | Trạng thái |
| :--- | :---: | :---: | :---: |
| **Test Suites** | **8 / 8** (7 Unit + 1 REST API Integration) | 100% | PASS |
| **Tổng số Automated Tests** | **143 / 143** | 100% | PASS |
| **Statements Coverage** | **95.28%** (`848/890`) | ≥ 90% | PASS |
| **Branches Coverage** | **87.00%** (`797/916`) | ≥ 85% | PASS |
| **Functions Coverage** | **100.00%** (`113/113`) | ≥ 90% | PASS |
| **Lines Coverage** | **96.61%** (`800/828`) | ≥ 90% | PASS |
| **SQL Database Tests** | **20 ca (`T01`–`T20`)** (`docs/database/test_homerent_rr7.sql`) | MySQL 8.0+ | Sẵn sàng chạy |

### Chi tiết độ phủ từng Module nguồn (`src/`)

| Tệp mã nguồn | % Stmts | % Branch | % Funcs | % Lines | Ghi chú |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `src/apiServer.js` | 95.41% | 89.30% | 100% | 95.77% | RESTful API (14 endpoints), lưu file JSON & bảo mật Path Traversal |
| `src/authService.js` | 93.42% | 80.70% | 100% | 97.14% | Mock Auth Stub thay cho RR1, Role Guard 4 trang & ma trận RBAC |
| `src/constants.js` | 90.00% | 50.00% | 100% | 90.00% | Dòng 5–6 là nhánh UMD chạy trên trình duyệt; chứa 5 bộ phận & quy tắc 24/7 |
| `src/sanitizer.js` | 90.00% | 80.00% | 100% | 86.66% | Dòng 5–6 là nhánh UMD chạy trên trình duyệt |
| `src/validation.js` | 97.64% | 93.25% | 100% | 97.64% | Phủ toàn bộ EP, BVA & State Transition |
| `src/ticketService.js` | 98.55% | 90.77% | 100% | 99.00% | Phủ 4 vai trò, chống tạo trùng, đánh giá sao trong chat & tự động chuyển Ban An Ninh 24/7 |
| `src/filterService.js` | 96.66% | 86.73% | 100% | 95.74% | Phủ lọc phòng, nhân viên, đa tiêu chí AND & sắp xếp |
| `src/dashboardService.js` | 94.11% | 87.20% | 100% | 97.14% | Phủ KPI, tỷ lệ hoàn tất, sao TB, bảng xếp hạng độ uy tín bộ phận & unread |
| `src/syncService.js` | 90.67% | 79.56% | 100% | 95.37% | Phủ Mock storage/fetch, tự chọn `/api/tickets` khi chạy local, Reset demo |
| **Tổng cộng** | **95.28%** | **87.00%** | **100%** | **96.61%** | **Đạt chuẩn 100% ngưỡng cấu hình** |

---

## 3.2. Các Kỹ Thuật Thiết Kế Test Case Áp Dụng (Chuẩn CNPM)

1. **Phân hoạch tương đương (Equivalence Partitioning — EP):**
   - Nhóm danh mục hợp lệ (5 danh mục chuẩn) vs. danh mục không thuộc hệ thống / rỗng (`UT-VAL-05`).
   - Nhân viên hợp lệ trong `STAFF_LIST` vs. rỗng / tên ngoài danh sách (`UT-VAL-08`, `UT-VAL-09`).
   - Vai trò gửi tin nhắn hợp lệ (`renter`, `manager`) vs. vai trò trái phép (`UT-TKT-19`).
2. **Phân tích giá trị biên (Boundary Value Analysis — BVA):**
   - Số phòng: `0`, `1` (dưới biên), `2` (biên dưới), `30` (biên trên), `31` (vượt biên) (`UT-VAL-03`).
   - Họ tên: `0`, `1`, `2`, `100`, `101` ký tự (`UT-VAL-04`).
   - Tiêu đề: `0`, `4`, `5`, `200`, `201` ký tự (`UT-VAL-06`).
   - Mô tả: `0`, `4`, `5`, `2000`, `2001` ký tự (`UT-VAL-07`).
   - Tin nhắn chat: `0`, khoảng trắng, `1`, `1000`, `1001` ký tự (`UT-VAL-13`).
   - Đánh giá sao (`TicketFeedback`): `0`, `-1`, `1`, `2`, `3`, `4`, `5`, `6`, `3.5` (không nguyên), `NaN`, chuỗi chữ (`UT-VAL-14`, `UT-VAL-15`).
   - Thời gian lịch hẹn quá khứ (`-1 phút`, `đúng mốc hiện tại`, `+1 phút`) (`UT-VAL-12`).
3. **Kiểm thử chuyển đổi trạng thái (State Transition Testing):**
   - Luồng hợp lệ: `Pending → In_Progress → Resolved → Closed` và mở lại `Resolved → In_Progress`.
   - Chặn luồng bất hợp lệ: `Pending → Resolved`, `Pending → Closed`, `In_Progress → Closed`, `Closed → Pending/In_Progress` khi không có quyền Admin (`UT-VAL-17`, `UT-TKT-13`).
   - Kiểm chứng quyền ghi đè Super Admin (`isAdmin: true`) (`UT-VAL-17`, `UT-TKT-15`).
4. **Kiểm thử bảo mật (XSS Security Testing):**
   - Escape các vector tấn công phổ biến: `<script>alert('hack')</script>`, `<img src="x" onerror="alert(1)">`, `<iframe>`, `javascript:`, `<object>` (`UT-SAN-01` → `UT-SAN-09`).
5. **Kiểm thử ràng buộc nghiệp vụ chống tạo trùng lặp & chống spam (Duplicate & Limit Testing):**
   - Đã tạo phiếu thành công (`Pending`/`In_Progress`) → tạo thêm 1 phiếu giống hệt lần 2 (kể cả khác chữ hoa/thường hoặc thừa khoảng trắng) sẽ **bị chặn** (`UT-TKT-05b`).
   - Sau khi phiếu cũ đạt `Resolved`/`Closed`, hoặc khác phòng/khác sự cố → **cho phép tạo mới** (`UT-TKT-05c`).
   - Vượt giới hạn số phiếu đang mở tối đa của 1 phòng (`maxOpenPerRoom`) → **bị chặn** (`UT-TKT-05d`).
6. **Giả lập phụ thuộc & Kiểm thử ngoại lệ (Mocking / Stubbing & Fault Injection):**
   - Giả lập `localStorage` ném `QuotaExceededError` (Use Case UC-01 Exception Flow E1 — `UT-SYN-06`).
   - Giả lập dữ liệu `localStorage` trống hoặc JSON hỏng tự khôi phục `SEED_TICKETS` (Risk R-01 — `UT-SYN-01`, `UT-SYN-03`).
   - Giả lập `fetch` đồng bộ bất đồng bộ để kiểm chứng cờ khóa `isSyncing` chống vòng lặp vô tận (`UT-SYN-10`), lỗi mạng (`Network down`) và lỗi máy chủ (`HTTP 500`) (`UT-SYN-11`).

---

## 3.3. Danh Mục 8 Bộ Test Suite Chi Tiết

| Tệp kiểm thử | Module mục tiêu | Số nhóm test | Phạm vi chính |
| :--- | :--- | :---: | :--- |
| [`tests/sanitizer.test.js`](../tests/sanitizer.test.js) | `src/sanitizer.js` | `UT-SAN-01` → `09` | Escape HTML/XSS, làm sạch ký tự điều khiển, phát hiện mã độc HTML |
| [`tests/validation.test.js`](../tests/validation.test.js) | `src/validation.js` | `UT-VAL-01` → `18` | Validate form, phân công, lịch hẹn, tin nhắn, sao 1–5, ma trận chuyển trạng thái |
| [`tests/ticketService.test.js`](../tests/ticketService.test.js) | `src/ticketService.js` | `UT-TKT-01` → `25` | Toàn bộ CRUD phiếu, phản ứng nhanh An ninh 24/7 (`UT-TKT-04b`), chống trùng lặp, đánh giá 1–5 sao trong chat |
| [`tests/filterService.test.js`](../tests/filterService.test.js) | `src/filterService.js` | `UT-FLT-01` → `09` | Lọc theo phòng, lọc theo bộ phận, lọc đa tiêu chí AND, sắp xếp 5 chế độ |
| [`tests/dashboardService.test.js`](../tests/dashboardService.test.js) | `src/dashboardService.js` | `UT-DSH-01` → `07` | Tính KPI Dashboard, tỷ lệ hoàn tất, sao trung bình, bảng xếp hạng uy tín bộ phận & unread theo 4 vai trò |
| [`tests/syncService.test.js`](../tests/syncService.test.js) | `src/syncService.js` | `UT-SYN-01` → `13` | Seed dữ liệu rỗng/hỏng, lưu trữ lỗi bộ nhớ đầy, đồng bộ PUT/GET, chuẩn hóa dữ liệu cũ, khóa `isSyncing` |
| [`tests/authService.test.js`](../tests/authService.test.js) | `src/authService.js` | `UT-AUTH-01` → `07` | Mock Auth RR1 (4 tài khoản mẫu), Role Guard chặn URL trái quyền, ma trận RBAC & sessionStorage |
| [`tests/api.test.js`](../tests/api.test.js) | `src/apiServer.js` | `IT-API-01` → `06` | Integration Test toàn bộ REST API (CRUD, chặn trùng 409, 400/404/405, lưu đĩa JSON, bảo mật chặn Path Traversal 403) |

---

## 3.4. Cách Tái Chạy Kiểm Thử Trên Máy Giảng Viên

```bash
npm install
npm run test:coverage
```
Lệnh sẽ tự động chạy toàn bộ **143 test case** (137 Unit Tests + 6 API Integration Tests), kiểm tra ngưỡng độ phủ và in bảng Coverage trực tiếp ra màn hình terminal cũng như xuất báo cáo trực quan tại `coverage/index.html`.
Ngoài ra, kiểm thử tầng CSDL MySQL 8.0+ gồm **20 ca (`T01`–`T20`)** nằm tại [`docs/database/test_homerent_rr7.sql`](database/test_homerent_rr7.sql).
