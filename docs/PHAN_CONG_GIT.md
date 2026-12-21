# HƯỚNG DẪN PHÂN CÔNG FILE & QUY TRÌNH ĐẨY GIT — NHÓM 02 (5 THÀNH VIÊN)

> Mã nguồn dự án **HomeRent Module RR7** được tách độc lập theo từng file/module để cả **5 thành viên** cùng đóng góp commit & Pull Request trên GitHub mà **không bị xung đột (merge conflict)**, thể hiện rõ phần đóng góp công bằng của từng người khi giảng viên kiểm tra lịch sử Git.

---

## 1. Bảng Phân Quyền Sở Hữu File (5 Thành Viên — Không Chồng Chéo)

| STT | Thành viên (MSSV) | Nhánh Git đề xuất | Danh sách file đẩy lên |
| :-: | :--- | :--- | :--- |
| **1** | **Bùi Xuân Khánh** (`3120224073`) *(Trưởng nhóm)* | `main` *(khởi tạo khung)* | `.gitignore`, `package.json`, `package-lock.json`, `jest.config.js`, `.github/workflows/ci.yml`, `server.js`, `src/constants.js`, `src/syncService.js`, `src/authService.js`, `src/apiServer.js`, `src/index.js`, `tests/authService.test.js`, `index.html` |
| **2** | **Trần Quốc Trường** (`3120224167`) | `truong/customer-staff-validation` | `src/sanitizer.js`, `src/validation.js`, `customer.html`, `staff.html`, `tests/sanitizer.test.js`, `tests/validation.test.js` |
| **3** | **Trương Quốc Anh** (`3120224005`) | `anh/manager-admin-dashboard` | `src/filterService.js`, `src/dashboardService.js`, `manager.html`, `admin.html`, `tests/filterService.test.js`, `tests/dashboardService.test.js` |
| **4** | **Đặng Nhật Thanh** (`3120224131`) | `thanh/core-service-sql-tests` | `src/ticketService.js`, `tests/ticketService.test.js`, `tests/syncService.test.js`, `tests/api.test.js`, `docs/database/homerent_rr7.sql`, `docs/database/test_homerent_rr7.sql`, `docs/UNIT_TEST_REPORT.md` |
| **5** | **Lê Văn Bình** (`3120224012`) | `binh/docs-release-notes` | `README.md`, `RELEASE_NOTES.md`, `docs/02_RR7_Bao_Cao_Cuoi_Ky.docx`, `docs/REQUIREMENT_AND_DESIGN.md`, `docs/DEMO_AND_QA_GUIDE.md`, `docs/PHAN_CONG_GIT.md`, `docs/images/` |

> **Lưu ý bảo mật & vệ sinh repo:** Tuyệt đối **KHÔNG** đẩy `node_modules/`, `coverage/`, `data/` (đã được chặn sẵn trong `.gitignore`).

---

## 2. Thứ Tự Thực Hiện Để GitHub Actions CI Xanh 100%

1. **Bùi Xuân Khánh** tạo repository **Public** trống trên GitHub (ví dụ `homerent-rr7-final`, không tạo sẵn README) và push khung nền tảng lên nhánh `main` đầu tiên.
2. **4 thành viên còn lại** (Trường, Quốc Anh, Nhật Thanh, Văn Bình) lần lượt clone repo, tạo nhánh riêng theo tên bảng trên, copy đúng các file phần mình vào thư mục repo, commit và push nhánh lên GitHub, sau đó mở **Pull Request (PR)** vào `main`.
3. **Bùi Xuân Khánh** review và **Merge** từng Pull Request vào `main`.
4. Sau khi đủ cả 5 phần đã merge xong, mở tab **Actions** trên GitHub để xác nhận workflow **RR7 Unit Test & Coverage CI** chạy xanh toàn bộ 100%.

---

## 3. Lệnh PowerShell Mẫu Cho Từng Thành Viên

### Bước 1 — Trưởng nhóm (Bùi Xuân Khánh) đẩy khung nền tảng lên `main`
```powershell
cd d:\homerent-rr7-final
git init
git branch -M main
git add .gitignore package.json package-lock.json jest.config.js .github server.js index.html src/constants.js src/syncService.js src/authService.js src/apiServer.js src/index.js tests/authService.test.js
git status   # Đảm bảo KHÔNG có node_modules, coverage, data
git commit -m "chore: init RR7 architecture, Node REST API backend, syncService and CI"
git remote add origin https://github.com/<username>/<ten-repo>.git
git push -u origin main
```

### Bước 2 — Thành viên tạo nhánh riêng & gửi Pull Request (ví dụ Trần Quốc Trường)
```powershell
git clone https://github.com/<username>/<ten-repo>.git
cd <ten-repo>
git checkout -b truong/customer-staff-validation
# Chép các file phần mình từ bản hoàn thiện vào đúng đường dẫn trong thư mục repo
git add src/sanitizer.js src/validation.js customer.html staff.html tests/sanitizer.test.js tests/validation.test.js
git commit -m "feat(rr7): add XSS sanitizer, validation, customer/staff UI and unit tests"
git push -u origin truong/customer-staff-validation
```
Sau đó lên GitHub bấm **Compare & pull request** → chọn base `main` → **Create pull request**.

*(Quốc Anh, Nhật Thanh, Văn Bình chạy y hệt, chỉ thay tên nhánh và danh sách file theo đúng hàng của mình trong Mục 1).*

---

## 4. Phương Án Nhanh (Nếu Cần Đẩy Toàn Bộ Trong 1 Lần Để Nộp Gấp)
Trong trường hợp sát giờ nộp (trước giờ báo cáo 24h) mà các thành viên chưa kịp tạo PR riêng lẻ, trưởng nhóm có thể chạy trực tiếp tại `d:\homerent-rr7-final`:
```powershell
cd d:\homerent-rr7-final
git init
git branch -M main
git add .
git status
git commit -m "feat(rr7): final release v2.3.0 - Requirement, REST API, Modular UI, 24/7 Security, 143 Unit & API Tests, Release Notes"
git remote add origin https://github.com/<username>/<ten-repo>.git
git push -u origin main
```
*(Khuyến nghị ưu tiên Cách 2 — chia PR 5 người để lịch sử GitHub hiển thị đẹp cả 5 contributor!)*
