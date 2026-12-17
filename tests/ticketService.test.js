'use strict';

const { cloneSeedTickets, TICKET_STATUS, STAFF_LIST, CATEGORIES } = require('../src/constants');
const {
  generateTicketId,
  getTicketById,
  findDuplicateOpenTicket,
  countOpenTicketsByRoom,
  createTicket,
  assignStaff,
  scheduleTicket,
  updateTicketStatus,
  closeTicket,
  adminUpdateTicket,
  deleteTicket,
  addChatMessage,
  markTicketAsRead,
  submitFeedback,
} = require('../src/ticketService');

describe('Module: ticketService (Nghiệp vụ cốt lõi RR7)', () => {
  const FIXED_NOW = '2026-10-12T09:00:00.000Z';

  describe('generateTicketId() & getTicketById()', () => {
    test('UT-TKT-01: Khởi tạo ID từ 101 khi danh sách rỗng hoặc không hợp lệ', () => {
      expect(generateTicketId([])).toBe(101);
      expect(generateTicketId(null)).toBe(101);
    });

    test('UT-TKT-02: Sinh ID tăng dần duy nhất (max + 1), không trùng lặp', () => {
      const tickets = [{ id: 105 }, { id: 101 }, { id: 120 }];
      expect(generateTicketId(tickets)).toBe(121);
    });

    test('UT-TKT-03: Tìm phiếu theo ID số/chuỗi và xử lý không tìm thấy', () => {
      const seeds = cloneSeedTickets();
      expect(getTicketById(seeds, 101).room).toBe('P.302');
      expect(getTicketById(seeds, '102').room).toBe('P.105');
      expect(getTicketById(seeds, 999)).toBeNull();
      expect(getTicketById(seeds, 'abc')).toBeNull();
      expect(getTicketById(null, 101)).toBeNull();
    });
  });

  describe('createTicket() - Cư dân gửi yêu cầu mới (US-01 / TC-02)', () => {
    test('UT-TKT-04: Tạo phiếu mới thành công với trạng thái Pending và tin nhắn khởi tạo', () => {
      const seeds = cloneSeedTickets();
      const res = createTicket(seeds, {
        room: 'P.602',
        sender: 'Nguyễn Minh Khôi',
        category: CATEGORIES[0],
        title: 'Bóng đèn hành lang bị cháy',
        desc: 'Bóng đèn trước cửa P.602 chớp tắt từ tối qua.',
      }, FIXED_NOW);

      expect(res.success).toBe(true);
      expect(res.ticket.id).toBe(106);
      expect(res.ticket.priority).toBe('Normal');
      expect(res.ticket.status).toBe(TICKET_STATUS.PENDING);
      expect(res.ticket.assignedStaff).toBeNull();
      expect(res.autoDispatched).toBe(false);
      expect(res.ticket.unreadManager).toBe(1);
      expect(res.ticket.unreadCustomer).toBe(0);
      expect(res.ticket.chats).toHaveLength(1);
      expect(res.ticket.createdAt).toBe(FIXED_NOW);
      expect(res.tickets).toHaveLength(seeds.length + 1);
      expect(res.tickets[0].id).toBe(106);
      // Không làm thay đổi mảng đầu vào (immutability)
      expect(seeds).toHaveLength(5);
    });

    test('UT-TKT-04b (Phản ứng nhanh An ninh 24/7): Tạo phiếu An ninh tự động chuyển thẳng tới Ban An Ninh (In_Progress, Urgent), không chờ Quản lý duyệt', () => {
      const seeds = cloneSeedTickets();
      const res = createTicket(seeds, {
        room: 'P.602',
        sender: 'Nguyễn Minh Khôi',
        category: 'An ninh & Trật tự công cộng',
        title: 'Người lạ đập cửa hành lang tầng 6 lúc nửa đêm',
        desc: 'Cần bảo vệ trực ca lên kiểm tra ngay hành lang tầng 6.',
      }, FIXED_NOW);

      expect(res.success).toBe(true);
      expect(res.autoDispatched).toBe(true);
      expect(res.ticket.priority).toBe('Urgent');
      expect(res.ticket.status).toBe(TICKET_STATUS.IN_PROGRESS);
      expect(res.ticket.assignedStaff).toBe('Ban An Ninh – Trực Ca 24/7');
      expect(res.ticket.unreadCustomer).toBe(1);
      expect(res.ticket.unreadManager).toBe(1);
      expect(res.ticket.chats).toHaveLength(2);
      expect(res.ticket.chats[1].text).toContain('[PHẢN ỨNG NHANH 24/7]');
      expect(res.ticket.chats[1].text).toContain('Ban An Ninh – Trực Ca 24/7');
    });

    test('UT-TKT-05: Chặn tạo phiếu khi thiếu trường bắt buộc (TC-01)', () => {
      const res = createTicket(cloneSeedTickets(), {
        room: 'P.302',
        sender: 'Lê Hoàng Nam',
        category: CATEGORIES[0],
        title: '',
        desc: 'Thiếu tiêu đề',
      });
      expect(res.success).toBe(false);
      expect(res.errors.title).toBeDefined();
    });

    test('UT-TKT-05b (Chống tạo trùng lặp): Đã tạo phiếu thành công -> tạo thêm phiếu giống hệt lần 2 sẽ BỊ CHẶN', () => {
      const payload = {
        room: 'P.602',
        sender: 'Nguyễn Minh Khôi',
        category: CATEGORIES[0],
        title: 'Bóng đèn hành lang bị cháy',
        desc: 'Bóng đèn trước cửa P.602 chớp tắt từ tối qua.',
      };

      // Lần 1: tạo thành công
      const first = createTicket(cloneSeedTickets(), payload, FIXED_NOW);
      expect(first.success).toBe(true);
      expect(first.ticket.id).toBe(106);

      // Lần 2: tạo lại đúng phiếu đó khi phiếu cũ đang Pending -> KHÔNG ĐƯỢC
      const second = createTicket(first.tickets, payload, FIXED_NOW);
      expect(second.success).toBe(false);
      expect(second.errors.duplicate).toContain('#TK106');
      expect(second.error).toContain('Không thể tạo trùng lặp');

      // Lần 3: viết hoa/thường và thêm khoảng trắng thừa -> VẪN BỊ CHẶN
      const third = createTicket(first.tickets, {
        ...payload,
        room: '  p.602 ',
        title: '  BÓNG ĐÈN   HÀNH LANG BỊ CHÁY  ',
      }, FIXED_NOW);
      expect(third.success).toBe(false);
      expect(third.errors.duplicate).toBeDefined();
    });

    test('UT-TKT-05c (Vòng đời trùng lặp): Phiếu cũ đã Resolved/Closed thì được phép tạo phiếu mới; khác phòng/khác sự cố vẫn tạo được', () => {
      const seeds = cloneSeedTickets(); // #102 ở P.105 đang Resolved
      // P.105 báo lại sự cố máy lạnh sau khi #102 đã Resolved -> ĐƯỢC PHÉP
      const reReport = createTicket(seeds, {
        room: 'P.105',
        sender: 'Phạm Thu Trang',
        category: CATEGORIES[1],
        title: 'Máy lạnh phòng ngủ không làm mát',
        desc: 'Sau 1 tuần máy lạnh lại hết lạnh, nhờ kiểm tra lại.',
      }, FIXED_NOW);
      expect(reReport.success).toBe(true);

      // Phòng khác (P.999) báo cùng tiêu đề với P.302 (#101 đang In_Progress) -> ĐƯỢC PHÉP
      const otherRoom = createTicket(seeds, {
        room: 'P.999',
        sender: 'Trần Gia Bảo',
        category: CATEGORIES[0],
        title: 'Vòi sen phòng tắm bị rò rỉ nước',
        desc: 'Phòng 999 cũng bị rò nước ở vòi sen.',
      }, FIXED_NOW);
      expect(otherRoom.success).toBe(true);
    });

    test('UT-TKT-05d (Chống spam - Giới hạn phiếu mở/phòng): Vượt maxOpenPerRoom sẽ bị chặn', () => {
      let tickets = [];
      const first = createTicket(tickets, {
        room: 'P.801',
        sender: 'Lê An',
        category: CATEGORIES[0],
        title: 'Sự cố điện số 1',
        desc: 'Mô tả sự cố số 1 chi tiết.',
      }, FIXED_NOW, { maxOpenPerRoom: 2 });
      expect(first.success).toBe(true);

      const second = createTicket(first.tickets, {
        room: 'P.801',
        sender: 'Lê An',
        category: CATEGORIES[1],
        title: 'Sự cố thiết bị số 2',
        desc: 'Mô tả sự cố số 2 chi tiết.',
      }, FIXED_NOW, { maxOpenPerRoom: 2 });
      expect(second.success).toBe(true);
      expect(countOpenTicketsByRoom(second.tickets, 'P.801')).toBe(2);

      // Phiếu thứ 3 khi phòng đã có 2 phiếu đang mở (max=2) -> KHÔNG ĐƯỢC
      const third = createTicket(second.tickets, {
        room: 'P.801',
        sender: 'Lê An',
        category: CATEGORIES[2],
        title: 'Sự cố hạ tầng số 3',
        desc: 'Mô tả sự cố số 3 chi tiết.',
      }, FIXED_NOW, { maxOpenPerRoom: 2 });
      expect(third.success).toBe(false);
      expect(third.errors.limit).toContain('giới hạn tối đa 2 phiếu');

      // Kiểm tra helper với đầu vào rỗng/không hợp lệ
      expect(findDuplicateOpenTicket(null, null)).toBeNull();
      expect(countOpenTicketsByRoom(null, 'P.801')).toBe(0);
    });
  });

  describe('assignStaff() - Quản lý phân công nhân sự (US-02 / TC-03)', () => {
    test('UT-TKT-06: Gán kỹ thuật viên cho phiếu Pending -> tự chuyển In_Progress & gửi tin điều phối', () => {
      const res = assignStaff(cloneSeedTickets(), 103, STAFF_LIST[0], FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.ticket.assignedStaff).toBe(STAFF_LIST[0]);
      expect(res.ticket.status).toBe(TICKET_STATUS.IN_PROGRESS);
      expect(res.ticket.unreadCustomer).toBe(1);
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('[ĐIỀU PHỐI]');
      expect(lastChat.text).toContain(STAFF_LIST[0]);
    });

    test('UT-TKT-07: Đổi nhân sự phụ trách (UC-02 Alternative Flow A1) ghi nhận rõ tin nhắn thay đổi', () => {
      const res = assignStaff(cloneSeedTickets(), 101, STAFF_LIST[1], FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.ticket.assignedStaff).toBe(STAFF_LIST[1]);
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('thay đổi nhân sự phụ trách');
    });

    test('UT-TKT-08: Từ chối gán khi nhân viên không hợp lệ, không thấy phiếu hoặc phiếu đã đóng', () => {
      const seeds = cloneSeedTickets();
      expect(assignStaff(seeds, 103, '').success).toBe(false);
      expect(assignStaff(seeds, 999, STAFF_LIST[0]).success).toBe(false);

      const closedRes = closeTicket(seeds, 102, 'Quản Lý', FIXED_NOW);
      expect(assignStaff(closedRes.tickets, 102, STAFF_LIST[0]).success).toBe(false);
    });
  });

  describe('scheduleTicket() - Kỹ thuật viên đặt lịch hẹn (US-03 / TC-05 & TC-15)', () => {
    test('UT-TKT-09: Lưu lịch hẹn thành công và tự động gửi thông báo lịch đến cư dân', () => {
      const res = scheduleTicket(cloneSeedTickets(), 101, '2026-10-15T15:30', FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.ticket.scheduledTime).toBe('2026-10-15T15:30');
      expect(res.ticket.unreadCustomer).toBe(2); // từ 1 tăng lên 2
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('[THÔNG BÁO LỊCH HẸN]');
      expect(lastChat.text).toContain('2026-10-15 lúc 15:30');
    });

    test('UT-TKT-10: Từ chối khi để trống thời gian hẹn, phiếu không tồn tại hoặc đã đóng', () => {
      const seeds = cloneSeedTickets();
      expect(scheduleTicket(seeds, 101, '').success).toBe(false);
      expect(scheduleTicket(seeds, 999, '2026-10-15T15:30').success).toBe(false);

      const closed = closeTicket(seeds, 102, 'Quản Lý', FIXED_NOW);
      expect(scheduleTicket(closed.tickets, 102, '2026-10-15T15:30').success).toBe(false);
    });
  });

  describe('updateTicketStatus() & closeTicket() - Chuyển trạng thái & Đóng phiếu (TC-06)', () => {
    test('UT-TKT-11: Staff cập nhật In_Progress -> Resolved kèm tin nhắn mời đánh giá', () => {
      const res = updateTicketStatus(cloneSeedTickets(), 101, TICKET_STATUS.RESOLVED, {
        actorName: 'Kỹ thuật (Thu)',
        now: FIXED_NOW,
      });
      expect(res.success).toBe(true);
      expect(res.ticket.status).toBe(TICKET_STATUS.RESOLVED);
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('[HOÀN TẤT]');
    });

    test('UT-TKT-12: Manager duyệt đóng phiếu Resolved -> Closed (US-02)', () => {
      const res = closeTicket(cloneSeedTickets(), 102, 'Quản Lý Tòa Nhà', FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.ticket.status).toBe(TICKET_STATUS.CLOSED);
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('[ĐÓNG PHIẾU]');
    });

    test('UT-TKT-13: Chặn chuyển trạng thái nhảy cóc Pending -> Closed khi không có quyền Admin', () => {
      const res = closeTicket(cloneSeedTickets(), 103);
      expect(res.success).toBe(false);
      expect(res.error).toContain('Không thể chuyển trạng thái');
    });

    test('UT-TKT-14: Hỗ trợ silent=true không tạo tin nhắn tự động và báo lỗi khi không tìm thấy phiếu', () => {
      const seeds = cloneSeedTickets();
      const origLen = getTicketById(seeds, 101).chats.length;
      const res = updateTicketStatus(seeds, 101, TICKET_STATUS.RESOLVED, { silent: true });
      expect(res.success).toBe(true);
      expect(res.ticket.chats).toHaveLength(origLen);
      expect(updateTicketStatus(seeds, 999, TICKET_STATUS.RESOLVED).success).toBe(false);
    });
  });

  describe('adminUpdateTicket() & deleteTicket() - Quyền Super Admin (US-04 / TC-10)', () => {
    test('UT-TKT-15: Super Admin ghi đè trực tiếp trạng thái Pending -> Closed và gỡ phân công', () => {
      const res = adminUpdateTicket(cloneSeedTickets(), 103, {
        status: TICKET_STATUS.CLOSED,
        assignedStaff: null,
      }, FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.ticket.status).toBe(TICKET_STATUS.CLOSED);
      expect(res.ticket.assignedStaff).toBeNull();
    });

    test('UT-TKT-16: adminUpdateTicket từ chối dữ liệu sai hoặc phiếu không tồn tại', () => {
      const seeds = cloneSeedTickets();
      expect(adminUpdateTicket(seeds, 999, { status: TICKET_STATUS.CLOSED }).success).toBe(false);
      expect(adminUpdateTicket(seeds, 103, null).success).toBe(false);
      expect(adminUpdateTicket(seeds, 103, { status: 'InvalidStatus' }).success).toBe(false);
      expect(adminUpdateTicket(seeds, 103, { assignedStaff: 'Fake Staff' }).success).toBe(false);
    });

    test('UT-TKT-17: Xóa vĩnh viễn phiếu rác khỏi danh sách và báo lỗi nếu ID không tồn tại', () => {
      const seeds = cloneSeedTickets();
      const res = deleteTicket(seeds, 105);
      expect(res.success).toBe(true);
      expect(res.deletedId).toBe(105);
      expect(res.tickets).toHaveLength(4);
      expect(getTicketById(res.tickets, 105)).toBeNull();
      expect(deleteTicket(seeds, 888).success).toBe(false);
    });
  });

  describe('addChatMessage() & markTicketAsRead() - Chat hai chiều thời gian thực', () => {
    test('UT-TKT-18: Cư dân gửi tin nhắn -> tăng unreadManager; BQL gửi -> tăng unreadCustomer', () => {
      const seeds = cloneSeedTickets();
      const r1 = addChatMessage(seeds, 101, {
        senderRole: 'renter',
        senderName: 'Khách (P.302)',
        text: 'Mấy giờ anh tới ạ?',
      }, FIXED_NOW);
      expect(r1.success).toBe(true);
      expect(r1.ticket.unreadManager).toBe(1);
      expect(r1.ticket.unreadCustomer).toBe(1);

      const r2 = addChatMessage(r1.tickets, 101, {
        senderRole: 'manager',
        senderName: 'Kỹ thuật',
        text: '14h chiều nhé bạn.',
      }, FIXED_NOW);
      expect(r2.success).toBe(true);
      expect(r2.ticket.unreadCustomer).toBe(2);
    });

    test('UT-TKT-19: Từ chối tin nhắn rỗng, vai trò sai hoặc phiếu không tồn tại', () => {
      const seeds = cloneSeedTickets();
      expect(addChatMessage(seeds, 101, null).success).toBe(false);
      expect(addChatMessage(seeds, 101, { senderRole: 'renter', text: '   ' }).success).toBe(false);
      expect(addChatMessage(seeds, 101, { senderRole: 'hacker', text: 'hi' }).success).toBe(false);
      expect(addChatMessage(seeds, 999, { senderRole: 'renter', text: 'hi' }).success).toBe(false);
    });

    test('UT-TKT-20: Đánh dấu đã đọc reset đúng bộ đếm của vai trò tương ứng', () => {
      const seeds = cloneSeedTickets();
      const rCust = markTicketAsRead(seeds, 101, 'customer');
      expect(rCust.success).toBe(true);
      expect(rCust.ticket.unreadCustomer).toBe(0);

      const rMgr = markTicketAsRead(seeds, 103, 'manager');
      expect(rMgr.success).toBe(true);
      expect(rMgr.ticket.unreadManager).toBe(0);

      expect(markTicketAsRead(seeds, 101, 'guest').success).toBe(false);
      expect(markTicketAsRead(seeds, 999, 'customer').success).toBe(false);
    });
  });

  describe('submitFeedback() - Nghiệm thu & Đánh giá 1-5 sao (TicketFeedback)', () => {
    test('UT-TKT-21: Cho phép đánh giá phiếu Resolved chưa có feedback', () => {
      const resolved = updateTicketStatus(cloneSeedTickets(), 101, TICKET_STATUS.RESOLVED, { silent: true });
      const res = submitFeedback(resolved.tickets, 101, {
        rating: 5,
        comment: 'Sửa rất nhanh và sạch sẽ!',
      }, FIXED_NOW);
      expect(res.success).toBe(true);
      expect(res.feedback).toEqual({
        rating: 5,
        comment: 'Sửa rất nhanh và sạch sẽ!',
        createdAt: FIXED_NOW,
      });
      const lastChat = res.ticket.chats[res.ticket.chats.length - 1];
      expect(lastChat.text).toContain('[ĐÁNH GIÁ CHẤT LƯỢNG]');
      expect(lastChat.text).toContain('★★★★★ (5/5 sao)');
      expect(res.ticket.unreadManager).toBeGreaterThanOrEqual(1);
    });

    test('UT-TKT-22: Chặn đánh giá phiếu đang Pending hoặc In_Progress', () => {
      const seeds = cloneSeedTickets();
      expect(submitFeedback(seeds, 103, { rating: 4 }).success).toBe(false);
      expect(submitFeedback(seeds, 101, { rating: 4 }).success).toBe(false);
    });

    test('UT-TKT-23: Chặn đánh giá trùng lặp (1 ticket - 1 feedback UNIQUE) trừ khi allowUpdate=true', () => {
      const seeds = cloneSeedTickets(); // #102 đã có feedback sẵn
      expect(submitFeedback(seeds, 102, { rating: 4 }).success).toBe(false);
      const updated = submitFeedback(seeds, 102, { rating: 4, comment: 'Cập nhật' }, FIXED_NOW, { allowUpdate: true });
      expect(updated.success).toBe(true);
      expect(updated.feedback.rating).toBe(4);
    });

    test('UT-TKT-24: Chặn đánh giá với số sao ngoài biên [1..5] hoặc phiếu không tồn tại', () => {
      const seeds = cloneSeedTickets();
      expect(submitFeedback(seeds, 102, { rating: 0 }).success).toBe(false);
      expect(submitFeedback(seeds, 102, { rating: 6 }).success).toBe(false);
      expect(submitFeedback(seeds, 999, { rating: 5 }).success).toBe(false);
    });

    test('UT-TKT-25: Hỗ trợ timestamp kiểu Date, mở lại phiếu Resolved -> In_Progress và tên người gửi mặc định', () => {
      const seeds = cloneSeedTickets();
      const dt = new Date('2026-10-12T10:30:00.000Z');
      const created = createTicket(seeds, {
        room: 'P.701',
        sender: 'Trần Văn Minh',
        category: CATEGORIES[1],
        title: 'Bếp từ báo lỗi E2',
        desc: 'Bếp từ báo lỗi không nhận nồi từ sáng nay.',
      }, dt);
      expect(created.success).toBe(true);
      expect(created.ticket.createdAt).toBe('2026-10-12T10:30:00.000Z');

      const reopened = updateTicketStatus(seeds, 102, TICKET_STATUS.IN_PROGRESS, { now: dt });
      expect(reopened.success).toBe(true);
      expect(reopened.ticket.chats[reopened.ticket.chats.length - 1].text).toContain('[TIẾN ĐỘ]');

      const unassigned = adminUpdateTicket(seeds, 101, { assignedStaff: '' }, dt);
      expect(unassigned.success).toBe(true);
      expect(unassigned.ticket.assignedStaff).toBeNull();

      const defaultSenderMsg = addChatMessage(seeds, 101, { senderRole: 'renter', text: 'Xin hỏi tiến độ' }, dt);
      expect(defaultSenderMsg.success).toBe(true);
      expect(defaultSenderMsg.message.name).toBe('Khách (P.302)');

      const defaultMgrMsg = addChatMessage(seeds, 101, { senderRole: 'manager', text: 'Đang kiểm tra' }, dt);
      expect(defaultMgrMsg.success).toBe(true);
      expect(defaultMgrMsg.message.name).toBe('Ban Quản Lý');
    });
  });
});
