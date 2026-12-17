# 1. REQUIREMENT & DESIGN — MODULE RR7 (HOMERENT SYSTEM)

> Báo cáo Cuối kỳ bản Word đầy đủ nằm tại: [`02_RR7_Bao_Cao_Cuoi_Ky.docx`](02_RR7_Bao_Cao_Cuoi_Ky.docx).  
> Tài liệu Markdown này tổng hợp chuẩn hóa phần Đặc tả Yêu cầu & Thiết kế phiên bản cuối kỳ (đã cập nhật đồng bộ 100% với Source Code và Unit Test).

---

## 1.1. Tổng Quan Nghiệp Vụ & Phân Quyền 4 Tác Nhân (RACI)

**Phân hệ RR7 — Chăm Sóc Khách Hàng & Quản Lý Sự Cố Toàn Diện** giải quyết trọn vẹn vòng đời một yêu cầu hỗ trợ của cư dân trong hệ thống quản lý cho thuê nhà **HomeRent**:

| Vai trò (Actor) | Giao diện | Quyền hạn & Nghiệp vụ chính |
| :--- | :--- | :--- |
| **Customer (Cư dân)** | `customer.html` | Tạo phiếu khiếu nại/sự cố (US-01), xem lịch sử phòng, chat trực tiếp với BQL/Kỹ thuật, nghiệm thu & đánh giá 1–5 sao sau khi hoàn tất. |
| **Manager (Quản lý)** | `manager.html` | Giám sát danh sách phiếu toàn tòa nhà, phân công hoặc thay đổi kỹ thuật viên (US-02), trao đổi chỉ đạo, duyệt **Đóng phiếu (`Closed`)** sau khi hoàn tất. |
| **Staff (Kỹ thuật viên)** | `staff.html` | Lọc tác vụ được giao cho bản thân (US-03), đặt lịch hẹn sửa chữa (`datetime-local`), tự động gửi tin báo lịch, cập nhật tiến độ sang `Resolved`, chat với cư dân. |
| **Super Admin** | `admin.html` | Giám sát 5 chỉ số KPI (Tổng phiếu, Chờ tiếp nhận, Đang xử lý, Hoàn tất/Đóng, Điểm đánh giá TB), lọc đa tiêu chí AND, đọc Audit Log hội thoại, ghi đè trạng thái và xóa phiếu rác (US-04). |

---

## 1.2. Đặc Tả User Stories & Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- **US-01 (Customer):** Gửi phiếu với số phòng (`2–30` ký tự), họ tên (`2–100` ký tự), danh mục thuộc 5 nhóm chuẩn, tiêu đề (`5–200` ký tự), mô tả (`5–2000` ký tự). Phiếu mới sinh mã tăng dần `#TKxxx`, trạng thái khởi tạo `Pending`. Hệ thống **chặn tạo phiếu trùng lặp** (cùng phòng + danh mục + tiêu đề khi phiếu cũ đang ở trạng thái `Pending` hoặc `In_Progress`) và **giới hạn tối đa 5 phiếu đang mở/phòng** nhằm chống spam. Khi phiếu đạt `Resolved`/`Closed`, cư dân gửi đánh giá số nguyên `1–5` sao (duy nhất 1 lần/phiếu theo ràng buộc `UNIQUE`).
- **US-02 (Manager):** Gán kỹ thuật viên thuộc `STAFF_LIST` tự động chuyển `Pending → In_Progress` và sinh tin nhắn `[ĐIỀU PHỐI]`. Sau khi kỹ thuật hoàn tất (`Resolved`), Quản lý duyệt đóng phiếu (`Closed`).
- **US-03 (Staff):** Lọc chính xác phiếu theo `assignedStaff`. Lưu lịch hẹn bắt buộc không được rỗng và đúng định dạng ngày giờ; tự sinh tin nhắn `[THÔNG BÁO LỊCH HẸN]`. Cập nhật tiến độ lên `Resolved` kèm tin nhắn `[HOÀN TẤT]`.
- **US-04 (Super Admin):** Dashboard tính toán chính xác số lượng từng trạng thái, tỷ lệ hoàn tất (%), điểm sao trung bình. Bộ lọc kết hợp đồng thời Từ khóa + Danh mục + Trạng thái (logic AND). Toàn quyền ghi đè trạng thái và xóa vĩnh viễn phiếu vi phạm.

---

## 1.3. Máy Trạng Thái Vòng Đời Phiếu (Ticket Lifecycle State Machine)

```mermaid
stateDiagram-v2
    [*] --> Pending: Customer tạo phiếu (US-01)
    Pending --> In_Progress: Manager phân công Staff (US-02)
    In_Progress --> Resolved: Staff hoàn tất sửa chữa (US-03)
    In_Progress --> Pending: Trả về chờ điều phối lại
    Resolved --> In_Progress: Mở lại nếu chưa đạt yêu cầu
    Resolved --> Closed: Manager duyệt đóng phiếu (US-02)
    Closed --> [*]: Kết thúc vòng đời
```

> *Ghi chú:* Quyền **Super Admin** (`isAdmin = true`) được phép can thiệp ghi đè chuyển đổi bất kỳ trạng thái hợp lệ nào trong trường hợp xử lý sự cố đặc biệt.

---

## 1.4. Thiết Kế Kiến Trúc Phần Mềm (Layered Modular Architecture)

Hệ thống được tách thành 3 tầng rõ ràng nhằm đảm bảo tính bảo trì và khả năng kiểm thử đơn vị (Testability):

1. **Presentation Layer (4 trang HTML độc lập theo vai trò):** `customer.html`, `staff.html`, `manager.html`, `admin.html` + cổng `index.html`. Chỉ chịu trách nhiệm hiển thị DOM, bắt sự kiện người dùng và escape dữ liệu bằng `sanitizer.escapeHtml`.
2. **Core Business Logic Layer (`src/`):**
   - `constants.js`: Trạng thái, bảng chuyển trạng thái, danh mục, giới hạn biên, dữ liệu seed.
   - `sanitizer.js`: Chống tấn công XSS & chuẩn hóa chuỗi đầu vào.
   - `validation.js`: Kiểm tra hợp lệ đầu vào (Equivalence Partitioning & Boundary Value).
   - `ticketService.js`: Các hàm thuần (pure/immutable) xử lý toàn bộ nghiệp vụ phiếu, chat, đánh giá.
   - `filterService.js`: Lọc theo vai trò, tìm kiếm đa tiêu chí AND, sắp xếp.
   - `dashboardService.js`: Tính toán KPI vận hành & thống kê unread.
3. **Persistence & Sync Layer (`src/syncService.js` + `docs/database/homerent_rr7.sql`):**
   - Áp dụng **Dependency Injection** cho `storage` và `fetchFn`, hỗ trợ đồng bộ 2 chiều với Firebase Realtime Database, khóa cờ `isSyncing` chống vòng lặp vô tận và tự khôi phục `SEED_TICKETS` khi bộ nhớ rỗng/lỗi.
   - Lược đồ MySQL chuẩn 3NF gồm 5 bảng: `Users`, `SupportCategory`, `SupportTickets`, `TicketResponses`, `TicketFeedback` (xem [`database/homerent_rr7.sql`](database/homerent_rr7.sql)).
