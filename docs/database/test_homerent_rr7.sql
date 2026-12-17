-- =====================================================================
-- HOMERENT SYSTEM - MODULE RR7: BỘ KIỂM THỬ TẦNG CƠ SỞ DỮ LIỆU (MYSQL 8.0+)
-- Chạy sau khi đã nạp: docs/database/homerent_rr7.sql
-- Tự động kiểm chứng 20 ca ràng buộc (PK, FK, UNIQUE, ENUM, CHECK, CASCADE, SET NULL)
-- Tất cả thay đổi đều được ROLLBACK để giữ sạch dữ liệu mẫu.
-- =====================================================================

USE homerent_rr7;

DROP PROCEDURE IF EXISTS run_rr7_db_tests;

DELIMITER $$

CREATE PROCEDURE run_rr7_db_tests()
BEGIN
    DECLARE v_err INT DEFAULT 0;
    DECLARE v_pass INT DEFAULT 0;
    DECLARE v_fail INT DEFAULT 0;
    DECLARE v_cnt INT DEFAULT 0;
    DECLARE v_staff_val INT DEFAULT NULL;

    DECLARE CONTINUE HANDLER FOR SQLEXCEPTION
    BEGIN
        SET v_err = 1;
    END;

    DROP TEMPORARY TABLE IF EXISTS _rr7_test_results;
    CREATE TEMPORARY TABLE _rr7_test_results (
        test_id VARCHAR(10),
        description VARCHAR(255),
        expected VARCHAR(40),
        actual VARCHAR(40),
        result VARCHAR(10)
    );

    -- T01: Users - Từ chối email trùng lặp (UNIQUE)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO Users (full_name, role, phone, email)
    VALUES ('Trùng Email', 'Customer', '0900000000', 'nam.p302@gmail.com');
    INSERT INTO _rr7_test_results VALUES (
        'T01', 'Users: Chặn email trùng lặp (UNIQUE)', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T02: Users - Từ chối role không thuộc ENUM
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO Users (full_name, role, email)
    VALUES ('Sai Vai Trò', 'SuperHacker', 'hacker@homerent.com');
    INSERT INTO _rr7_test_results VALUES (
        'T02', 'Users: Chặn role ngoài ENUM', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T03: Users - Từ chối full_name NULL (NOT NULL)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO Users (full_name, role, email)
    VALUES (NULL, 'Customer', 'noname@homerent.com');
    INSERT INTO _rr7_test_results VALUES (
        'T03', 'Users: Chặn full_name NULL', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T04: SupportCategory - Thêm danh mục hợp lệ
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportCategory (category_name, description)
    VALUES ('Dịch vụ gửi xe', 'Kiểm thử thêm danh mục mới');
    INSERT INTO _rr7_test_results VALUES (
        'T04', 'SupportCategory: Thêm danh mục hợp lệ', 'OK',
        IF(v_err = 0, 'OK', 'ERROR'), IF(v_err = 0, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T05: SupportCategory - Chặn category_name NULL
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportCategory (category_name, description) VALUES (NULL, 'Thiếu tên');
    INSERT INTO _rr7_test_results VALUES (
        'T05', 'SupportCategory: Chặn category_name NULL', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T06: SupportTickets - Tạo phiếu mới tự mặc định status = 'Pending'
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportTickets (user_id, category_id, room_code, title, description)
    VALUES (7, 1, 'P.302', 'Kiểm tra mặc định Pending', 'Mô tả kiểm thử trạng thái mặc định.');
    SELECT COUNT(*) INTO v_cnt FROM SupportTickets
    WHERE title = 'Kiểm tra mặc định Pending' AND status = 'Pending';
    INSERT INTO _rr7_test_results VALUES (
        'T06', 'SupportTickets: Mặc định status = Pending', 'OK (1 row)',
        IF(v_err = 0 AND v_cnt = 1, 'OK (1 row)', 'ERROR'),
        IF(v_err = 0 AND v_cnt = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T07: SupportTickets - Chặn user_id không tồn tại (FK)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportTickets (user_id, category_id, room_code, title, description)
    VALUES (9999, 1, 'P.302', 'Sai user_id', 'Kiểm tra khóa ngoại user_id.');
    INSERT INTO _rr7_test_results VALUES (
        'T07', 'SupportTickets: Chặn FK user_id không tồn tại', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T08: SupportTickets - Chặn category_id không tồn tại (FK)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportTickets (user_id, category_id, room_code, title, description)
    VALUES (7, 9999, 'P.302', 'Sai category_id', 'Kiểm tra khóa ngoại category_id.');
    INSERT INTO _rr7_test_results VALUES (
        'T08', 'SupportTickets: Chặn FK category_id không tồn tại', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T09: SupportTickets - Chặn assigned_staff_id không tồn tại (FK)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportTickets (user_id, category_id, room_code, title, description, assigned_staff_id)
    VALUES (7, 1, 'P.302', 'Sai staff_id', 'Kiểm tra khóa ngoại assigned_staff_id.', 9999);
    INSERT INTO _rr7_test_results VALUES (
        'T09', 'SupportTickets: Chặn FK assigned_staff_id không tồn tại', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T10: SupportTickets - Chặn status ngoài ENUM ('Pending','In_Progress','Resolved','Closed')
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO SupportTickets (user_id, category_id, room_code, title, description, status)
    VALUES (7, 1, 'P.302', 'Sai status', 'Kiểm tra ENUM status.', 'Cancelled');
    INSERT INTO _rr7_test_results VALUES (
        'T10', 'SupportTickets: Chặn status ngoài ENUM', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T11: SupportTickets - ON DELETE SET NULL khi xóa nhân viên được phân công
    START TRANSACTION;
    SET v_err = 0;
    DELETE FROM Users WHERE user_id = 3;
    SELECT assigned_staff_id INTO v_staff_val FROM SupportTickets WHERE ticket_id = 101;
    INSERT INTO _rr7_test_results VALUES (
        'T11', 'SupportTickets: ON DELETE SET NULL cho assigned_staff_id', 'NULL',
        IF(v_err = 0 AND v_staff_val IS NULL, 'NULL', 'NOT NULL'),
        IF(v_err = 0 AND v_staff_val IS NULL, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T12: TicketResponses - Chặn ticket_id không tồn tại (FK)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketResponses (ticket_id, responder_id, message)
    VALUES (9999, 7, 'Tin nhắn lỗi khóa ngoại');
    INSERT INTO _rr7_test_results VALUES (
        'T12', 'TicketResponses: Chặn FK ticket_id không tồn tại', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T13: TicketResponses - Chặn responder_id không tồn tại (FK)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketResponses (ticket_id, responder_id, message)
    VALUES (101, 9999, 'Sai người gửi');
    INSERT INTO _rr7_test_results VALUES (
        'T13', 'TicketResponses: Chặn FK responder_id không tồn tại', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T14: TicketResponses - ON DELETE CASCADE khi xóa phiếu gốc
    START TRANSACTION;
    SET v_err = 0;
    DELETE FROM SupportTickets WHERE ticket_id = 101;
    SELECT COUNT(*) INTO v_cnt FROM TicketResponses WHERE ticket_id = 101;
    INSERT INTO _rr7_test_results VALUES (
        'T14', 'TicketResponses: ON DELETE CASCADE khi xóa ticket', '0 rows',
        CONCAT(v_cnt, ' rows'), IF(v_err = 0 AND v_cnt = 0, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T15: TicketFeedback - Chặn rating_stars = 0 (dưới biên CHECK 1..5)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment)
    VALUES (101, 0, 'Dưới biên 1 sao');
    INSERT INTO _rr7_test_results VALUES (
        'T15', 'TicketFeedback: Chặn rating_stars = 0 (CHECK)', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T16: TicketFeedback - Chặn rating_stars = 6 (vượt biên CHECK 1..5)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment)
    VALUES (101, 6, 'Vượt biên 5 sao');
    INSERT INTO _rr7_test_results VALUES (
        'T16', 'TicketFeedback: Chặn rating_stars = 6 (CHECK)', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T17: TicketFeedback - Chấp nhận giá trị biên dưới 1 sao
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment)
    VALUES (101, 1, 'Biên dưới 1 sao hợp lệ');
    INSERT INTO _rr7_test_results VALUES (
        'T17', 'TicketFeedback: Chấp nhận biên dưới rating_stars = 1', 'OK',
        IF(v_err = 0, 'OK', 'ERROR'), IF(v_err = 0, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T18: TicketFeedback - Chấp nhận giá trị biên trên 5 sao
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment)
    VALUES (103, 5, 'Biên trên 5 sao hợp lệ');
    INSERT INTO _rr7_test_results VALUES (
        'T18', 'TicketFeedback: Chấp nhận biên trên rating_stars = 5', 'OK',
        IF(v_err = 0, 'OK', 'ERROR'), IF(v_err = 0, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T19: TicketFeedback - Chặn đánh giá trùng lặp cho cùng 1 ticket (UNIQUE ticket_id)
    START TRANSACTION;
    SET v_err = 0;
    INSERT INTO TicketFeedback (ticket_id, rating_stars, feedback_comment)
    VALUES (102, 4, 'Phiếu 102 đã có đánh giá trước đó');
    INSERT INTO _rr7_test_results VALUES (
        'T19', 'TicketFeedback: Chặn đánh giá trùng lặp (UNIQUE ticket_id)', 'ERROR',
        IF(v_err = 1, 'ERROR', 'OK'), IF(v_err = 1, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- T20: TicketFeedback - ON DELETE CASCADE khi xóa phiếu 102
    START TRANSACTION;
    SET v_err = 0;
    DELETE FROM SupportTickets WHERE ticket_id = 102;
    SELECT COUNT(*) INTO v_cnt FROM TicketFeedback WHERE ticket_id = 102;
    INSERT INTO _rr7_test_results VALUES (
        'T20', 'TicketFeedback: ON DELETE CASCADE khi xóa ticket', '0 rows',
        CONCAT(v_cnt, ' rows'), IF(v_err = 0 AND v_cnt = 0, 'PASS', 'FAIL')
    );
    ROLLBACK;

    -- Xuất chi tiết từng ca và tổng hợp kết quả
    SELECT * FROM _rr7_test_results;

    SELECT
        SUM(CASE WHEN result = 'PASS' THEN 1 ELSE 0 END) AS dat,
        SUM(CASE WHEN result = 'FAIL' THEN 1 ELSE 0 END) AS khong_dat,
        COUNT(*) AS tong
    FROM _rr7_test_results;

    DROP TEMPORARY TABLE IF EXISTS _rr7_test_results;
END$$

DELIMITER ;

CALL run_rr7_db_tests();
DROP PROCEDURE IF EXISTS run_rr7_db_tests;
