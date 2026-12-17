-- =====================================================================
-- HOMERENT SYSTEM - MODULE RR7: CHĂM SÓC KHÁCH HÀNG & QUẢN LÝ SỰ CỐ
-- Lược đồ CSDL quan hệ chuẩn 3NF (Đồng bộ 100% giữa Báo cáo & Source Code)
-- Nhóm 02 - Lớp 24CNTT3 - ĐH Sư phạm, ĐH Đà Nẵng
-- =====================================================================

CREATE DATABASE IF NOT EXISTS homerent_rr7
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE homerent_rr7;

-- Lưu ý: Script khởi tạo lại toàn bộ bảng và dữ liệu mẫu; không chạy trên CSDL đang có dữ liệu cần giữ.
DROP TABLE IF EXISTS TicketFeedback;
DROP TABLE IF EXISTS TicketResponses;
DROP TABLE IF EXISTS SupportTickets;
DROP TABLE IF EXISTS SupportCategory;
DROP TABLE IF EXISTS Users;

-- 1. BẢNG USERS: Quản lý người dùng với 4 vai trò nghiệp vụ
CREATE TABLE Users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('Admin', 'Manager', 'Staff', 'Customer') NOT NULL,
    phone VARCHAR(15),
    email VARCHAR(100) UNIQUE
);

-- 2. BẢNG SUPPORTCATEGORY: Danh mục chuẩn hóa loại sự cố
CREATE TABLE SupportCategory (
    category_id INT PRIMARY KEY AUTO_INCREMENT,
    category_name VARCHAR(100) NOT NULL,
    description TEXT
);

-- 3. BẢNG SUPPORTTICKETS: Lưu trữ phiếu sự cố (có scheduled_time & assigned_staff_id)
CREATE TABLE SupportTickets (
    ticket_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    room_code VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('Pending', 'In_Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Pending',
    scheduled_time DATETIME NULL,
    assigned_staff_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_tickets_category FOREIGN KEY (category_id) REFERENCES SupportCategory(category_id),
    CONSTRAINT fk_tickets_staff FOREIGN KEY (assigned_staff_id) REFERENCES Users(user_id) ON DELETE SET NULL
);

-- 4. BẢNG TICKETRESPONSES: Nhật ký trao đổi tin nhắn hai chiều
CREATE TABLE TicketResponses (
    response_id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_id INT NOT NULL,
    responder_id INT NOT NULL,
    message TEXT NOT NULL,
    responded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_responses_ticket FOREIGN KEY (ticket_id) REFERENCES SupportTickets(ticket_id) ON DELETE CASCADE,
    CONSTRAINT fk_responses_user FOREIGN KEY (responder_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

-- 5. BẢNG TICKETFEEDBACK: Đánh giá mức độ hài lòng sau sửa chữa (1-5 sao)
CREATE TABLE TicketFeedback (
    feedback_id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_id INT NOT NULL UNIQUE,
    rating_stars INT NOT NULL CHECK (rating_stars BETWEEN 1 AND 5),
    feedback_comment TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_ticket FOREIGN KEY (ticket_id) REFERENCES SupportTickets(ticket_id) ON DELETE CASCADE
);

-- =====================================================================
-- DỮ LIỆU MẪU ĐỒNG BỘ 100% VỚI SEED_TICKETS TRONG src/constants.js
-- =====================================================================

INSERT INTO Users (user_id, full_name, role, phone, email) VALUES
(1, 'Ban Quản Trị Hệ Thống', 'Admin', '0909999999', 'admin@homerent.com'),
(2, 'Trần Văn Quản Lý', 'Manager', '0901234567', 'manager@homerent.com'),
(3, 'Tổ Kỹ Thuật & Hạ Tầng', 'Staff', '0907654321', 'kythuat@homerent.com'),
(4, 'Tổ Thiết Bị & Nội Thất', 'Staff', '0908888777', 'thietbi@homerent.com'),
(5, 'Ban An Ninh – Trực Ca 24/7', 'Staff', '02363888911', 'anninh247@homerent.com'),
(6, 'Bộ Phận CSKH & Kế Toán', 'Staff', '0905555222', 'cskh.ketoan@homerent.com'),
(7, 'Lê Hoàng Nam', 'Customer', '0912334455', 'nam.p302@gmail.com'),
(8, 'Phạm Thu Trang', 'Customer', '0988776655', 'trang.p105@gmail.com'),
(9, 'Hoàng Minh Tuấn', 'Customer', '0933112233', 'tuan.p408@gmail.com'),
(10, 'Đặng Mai Lan', 'Customer', '0944556677', 'lan.p204@gmail.com'),
(11, 'Võ Quốc Anh', 'Customer', '0966998877', 'anh.p501@gmail.com'),
(12, 'Tổ Vệ Sinh & Tiện Ích Chung', 'Staff', '0905555333', 'vesinh.tienich@homerent.com');

INSERT INTO SupportCategory (category_id, category_name, description) VALUES
(1, 'Sự cố Điện / Nước', 'Rò rỉ ống nước, chập điện, hỏng atomat, bóng đèn cháy'),
(2, 'Hỏng hóc thiết bị căn hộ', 'Lỗi điều hòa, máy giặt, tủ lạnh, bếp từ, bình nóng lạnh'),
(3, 'Cơ sở hạ tầng & Tiện ích', 'Khóa từ vân tay kẹt, cửa ban công không chốt, tường nứt, thấm dột trần, vệ sinh hành lang'),
(4, 'Hợp đồng, Phí dịch vụ & Tiền cọc', 'Thắc mắc hóa đơn điện nước tháng, gia hạn hợp đồng thuê, hoàn tiền cọc'),
(5, 'An ninh & Trật tự công cộng', 'Phản ứng nhanh 24/7: tiếng ồn giờ giới nghiêm, mất an ninh, người lạ đột nhập');

INSERT INTO SupportTickets (ticket_id, user_id, category_id, room_code, title, description, status, scheduled_time, assigned_staff_id, created_at) VALUES
(101, 7, 1, 'P.302', 'Vòi sen phòng tắm bị rò rỉ nước', 'Vòi sen rò ở chân van từ tối qua làm ướt sàn nhà vệ sinh.', 'In_Progress', '2026-10-10 14:00:00', 3, '2026-10-10 08:30:00'),
(102, 8, 2, 'P.105', 'Máy lạnh phòng ngủ không làm mát', 'Bật 16 độ cả tiếng nhưng chỉ có gió thoảng, nhờ thợ kiểm tra bảo dưỡng gas.', 'Resolved', '2026-10-09 15:00:00', 4, '2026-10-09 14:15:00'),
(103, 9, 3, 'P.408', 'Khóa cửa thông minh báo pin yếu và kẹt chốt', 'Khóa cửa phát tiếng kêu bíp liên tục và mở bằng mã số rất khó khăn.', 'Pending', NULL, NULL, '2026-10-11 09:10:00'),
(104, 10, 4, 'P.204', 'Sai lệch chỉ số tiền điện nước tháng 09/2026', 'Phòng mình đi công tác 2 tuần nhưng số điện lại tăng gấp đôi so với tháng trước.', 'In_Progress', NULL, 6, '2026-10-10 11:20:00'),
(105, 11, 5, 'P.501', 'Phòng bên cạnh mở nhạc to quá giờ quy định', 'Căn phòng bên cạnh mở nhạc to và ồn ào lúc 23h30 làm ảnh hưởng giấc ngủ.', 'In_Progress', NULL, 5, '2026-10-11 00:15:00');

INSERT INTO TicketResponses (ticket_id, responder_id, message, responded_at) VALUES
(101, 7, 'Vòi sen rò chân van từ tối qua, nhờ anh kỹ thuật ghé xem giúp ạ.', '2026-10-10 08:31:00'),
(101, 3, 'Chào bạn Nam, 14h chiều nay kỹ thuật bên mình sẽ sang thay ron cao su nhé.', '2026-10-10 09:00:00'),
(102, 8, 'Máy lạnh phòng 105 bật mãi không mát ạ.', '2026-10-09 14:20:00'),
(102, 4, 'Thợ đã nạp gas R32 và vệ sinh lưới lọc hoàn tất rồi bạn nhé.', '2026-10-09 16:30:00'),
(104, 10, 'Nhờ ban quản lý kiểm tra lại đồng hồ cơ giúp mình nhé.', '2026-10-10 11:25:00'),
(104, 6, 'Chào chị Lan, kế toán đang rà soát lại ảnh chụp công tơ đầu tháng và sẽ báo lại ngay.', '2026-10-10 11:45:00');

INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment, created_at) VALUES
(102, 5, 'Kỹ thuật viên nhiệt tình, xử lý ngay trong buổi chiều.', '2026-10-09 17:00:00');
