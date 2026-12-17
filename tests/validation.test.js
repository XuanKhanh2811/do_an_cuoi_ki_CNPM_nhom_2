'use strict';

const { CATEGORIES, STAFF_LIST, LIMITS, TICKET_STATUS } = require('../src/constants');
const {
  validateTicketInput,
  validateStaffName,
  validateScheduleTime,
  validateChatMessage,
  validateFeedback,
  validateStatusTransition,
} = require('../src/validation');

describe('Module: validation (Phân hoạch tương đương & Giá trị biên)', () => {
  const validTicketPayload = {
    room: 'P.501',
    sender: 'Võ Quốc Anh',
    category: CATEGORIES[0],
    title: 'Vòi nước bồn rửa mặt bị gãy',
    desc: 'Vòi nước bị rò từ sáng nay cần thợ kiểm tra gấp.',
  };

  describe('validateTicketInput() - Kiểm thử Form tạo phiếu (US-01)', () => {
    test('UT-VAL-01: Chấp nhận dữ liệu hợp lệ đầy đủ các trường', () => {
      const res = validateTicketInput(validTicketPayload);
      expect(res.valid).toBe(true);
      expect(res.errors).toEqual({});
      expect(res.cleaned.room).toBe('P.501');
    });

    test('UT-VAL-02: Từ chối khi payload là null hoặc không phải object', () => {
      expect(validateTicketInput(null).valid).toBe(false);
      expect(validateTicketInput('invalid').valid).toBe(false);
    });

    test('UT-VAL-03 (BVA - Room): Kiểm tra biên độ dài số phòng [min=2, max=30]', () => {
      expect(validateTicketInput({ ...validTicketPayload, room: '' }).errors.room).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, room: 'A' }).errors.room).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, room: 'P1' }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, room: 'R'.repeat(LIMITS.ROOM_MAX_LEN) }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, room: 'R'.repeat(LIMITS.ROOM_MAX_LEN + 1) }).errors.room).toBeDefined();
    });

    test('UT-VAL-04 (BVA - Sender): Kiểm tra biên độ dài họ tên [min=2, max=100]', () => {
      expect(validateTicketInput({ ...validTicketPayload, sender: '   ' }).errors.sender).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, sender: 'A' }).errors.sender).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, sender: 'An' }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, sender: 'A'.repeat(LIMITS.SENDER_MAX_LEN) }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, sender: 'A'.repeat(LIMITS.SENDER_MAX_LEN + 1) }).errors.sender).toBeDefined();
    });

    test('UT-VAL-05 (EP - Category): Chỉ chấp nhận 5 danh mục chuẩn của hệ thống', () => {
      CATEGORIES.forEach((cat) => {
        expect(validateTicketInput({ ...validTicketPayload, category: cat }).valid).toBe(true);
      });
      expect(validateTicketInput({ ...validTicketPayload, category: '' }).errors.category).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, category: 'Danh mục lạ' }).errors.category).toBeDefined();
    });

    test('UT-VAL-06 (BVA - Title): Kiểm tra biên độ dài tiêu đề [min=5, max=200]', () => {
      expect(validateTicketInput({ ...validTicketPayload, title: '' }).errors.title).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, title: '1234' }).errors.title).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, title: '12345' }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, title: 'T'.repeat(LIMITS.TITLE_MAX_LEN) }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, title: 'T'.repeat(LIMITS.TITLE_MAX_LEN + 1) }).errors.title).toBeDefined();
    });

    test('UT-VAL-07 (BVA - Description): Kiểm tra biên độ dài mô tả [min=5, max=2000]', () => {
      expect(validateTicketInput({ ...validTicketPayload, desc: '' }).errors.desc).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, desc: 'ngắn' }).errors.desc).toBeDefined();
      expect(validateTicketInput({ ...validTicketPayload, desc: '12345' }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, desc: 'D'.repeat(LIMITS.DESC_MAX_LEN) }).valid).toBe(true);
      expect(validateTicketInput({ ...validTicketPayload, desc: 'D'.repeat(LIMITS.DESC_MAX_LEN + 1) }).errors.desc).toBeDefined();
    });
  });

  describe('validateStaffName() - Kiểm thử phân công kỹ thuật viên (US-02)', () => {
    test('UT-VAL-08: Chấp nhận tất cả nhân viên có trong danh sách STAFF_LIST', () => {
      STAFF_LIST.forEach((staff) => {
        const res = validateStaffName(staff);
        expect(res.valid).toBe(true);
        expect(res.error).toBeNull();
      });
    });

    test('UT-VAL-09: Từ chối khi để trống hoặc chọn nhân viên không tồn tại', () => {
      expect(validateStaffName('').valid).toBe(false);
      expect(validateStaffName('   ').valid).toBe(false);
      expect(validateStaffName('Người lạ ngoài hệ thống').valid).toBe(false);
    });
  });

  describe('validateScheduleTime() - Kiểm thử lịch hẹn sửa chữa (US-03 / TC-15)', () => {
    test('UT-VAL-10: Từ chối thời gian rỗng hoặc sai định dạng', () => {
      expect(validateScheduleTime('').valid).toBe(false);
      expect(validateScheduleTime('   ').valid).toBe(false);
      expect(validateScheduleTime('not-a-date').valid).toBe(false);
    });

    test('UT-VAL-11: Chấp nhận định dạng datetime-local hợp lệ', () => {
      const res = validateScheduleTime('2026-10-15T14:30');
      expect(res.valid).toBe(true);
      expect(res.cleaned).toBe('2026-10-15T14:30');
    });

    test('UT-VAL-12 (BVA - Past Date): Chặn lịch hẹn quá khứ khi allowPast=false', () => {
      const ref = new Date('2026-10-15T10:00:00');
      expect(validateScheduleTime('2026-10-15T09:59', { referenceDate: ref, allowPast: false }).valid).toBe(false);
      expect(validateScheduleTime('2026-10-15T10:00', { referenceDate: ref, allowPast: false }).valid).toBe(true);
      expect(validateScheduleTime('2026-10-15T10:01', { referenceDate: ref, allowPast: false }).valid).toBe(true);
    });
  });

  describe('validateChatMessage() - Kiểm thử tin nhắn chat', () => {
    test('UT-VAL-13 (BVA - Message): Biên độ dài tin nhắn [min=1, max=1000]', () => {
      expect(validateChatMessage('').valid).toBe(false);
      expect(validateChatMessage('    ').valid).toBe(false);
      expect(validateChatMessage('A').valid).toBe(true);
      expect(validateChatMessage('M'.repeat(LIMITS.MESSAGE_MAX_LEN)).valid).toBe(true);
      expect(validateChatMessage('M'.repeat(LIMITS.MESSAGE_MAX_LEN + 1)).valid).toBe(false);
    });
  });

  describe('validateFeedback() - Kiểm thử đánh giá chất lượng 1-5 sao', () => {
    test.each([1, 2, 3, 4, 5])('UT-VAL-14 (BVA - Rating hợp lệ): Chấp nhận %i sao', (stars) => {
      const res = validateFeedback({ rating: stars, comment: 'Tốt' });
      expect(res.valid).toBe(true);
      expect(res.cleaned.rating).toBe(stars);
    });

    test.each([0, -1, 6, 3.5, NaN, 'abc', null])('UT-VAL-15 (BVA - Rating không hợp lệ): Từ chối giá trị %p', (badRating) => {
      const res = validateFeedback({ rating: badRating, comment: '' });
      expect(res.valid).toBe(false);
    });

    test('UT-VAL-16: Từ chối payload null và kiểm tra biên độ dài comment [max=500]', () => {
      expect(validateFeedback(null).valid).toBe(false);
      expect(validateFeedback({ rating: 5, comment: 'C'.repeat(500) }).valid).toBe(true);
      expect(validateFeedback({ rating: 5, comment: 'C'.repeat(501) }).valid).toBe(false);
    });
  });

  describe('validateStatusTransition() - Kiểm thử chuyển đổi trạng thái (State Transition)', () => {
    test.each([
      [TICKET_STATUS.PENDING, TICKET_STATUS.IN_PROGRESS, false, true],
      [TICKET_STATUS.IN_PROGRESS, TICKET_STATUS.RESOLVED, false, true],
      [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED, false, true],
      [TICKET_STATUS.RESOLVED, TICKET_STATUS.IN_PROGRESS, false, true],
      [TICKET_STATUS.PENDING, TICKET_STATUS.PENDING, false, true],
      [TICKET_STATUS.PENDING, TICKET_STATUS.RESOLVED, false, false],
      [TICKET_STATUS.PENDING, TICKET_STATUS.CLOSED, false, false],
      [TICKET_STATUS.IN_PROGRESS, TICKET_STATUS.CLOSED, false, false],
      [TICKET_STATUS.CLOSED, TICKET_STATUS.PENDING, false, false],
      [TICKET_STATUS.CLOSED, TICKET_STATUS.IN_PROGRESS, false, false],
      [TICKET_STATUS.CLOSED, TICKET_STATUS.IN_PROGRESS, true, true],
      [TICKET_STATUS.PENDING, TICKET_STATUS.CLOSED, true, true],
    ])('UT-VAL-17: %s -> %s (isAdmin=%s) => valid=%s', (from, to, isAdmin, expected) => {
      const res = validateStatusTransition(from, to, { isAdmin });
      expect(res.valid).toBe(expected);
    });

    test('UT-VAL-18: Từ chối trạng thái không thuộc ENUM', () => {
      expect(validateStatusTransition('Unknown', TICKET_STATUS.PENDING).valid).toBe(false);
      expect(validateStatusTransition(TICKET_STATUS.PENDING, 'Deleted').valid).toBe(false);
    });
  });
});
