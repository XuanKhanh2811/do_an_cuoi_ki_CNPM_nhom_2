'use strict';

const { cloneSeedTickets, CATEGORIES, TICKET_STATUS, STAFF_LIST } = require('../src/constants');
const {
  filterTicketsByRoom,
  filterTicketsByStaff,
  filterTickets,
  sortTickets,
} = require('../src/filterService');

describe('Module: filterService (Lọc đa tiêu chí & Sắp xếp)', () => {
  const seeds = cloneSeedTickets();

  describe('filterTicketsByRoom() (TC-14)', () => {
    test('UT-FLT-01: Lọc chính xác phiếu theo phòng không phân biệt chữ hoa/thường', () => {
      const res = filterTicketsByRoom(seeds, '  p.302  ');
      expect(res).toHaveLength(1);
      expect(res[0].id).toBe(101);
    });

    test('UT-FLT-02: Trả về mảng rỗng khi phòng không có phiếu hoặc tham số không hợp lệ', () => {
      expect(filterTicketsByRoom(seeds, 'P.999')).toEqual([]);
      expect(filterTicketsByRoom(seeds, '')).toEqual([]);
      expect(filterTicketsByRoom(null, 'P.302')).toEqual([]);
    });
  });

  describe('filterTicketsByStaff() (TC-04)', () => {
    test('UT-FLT-03: Chỉ hiển thị các phiếu được phân công cho đúng nhân viên', () => {
      const res = filterTicketsByStaff(seeds, STAFF_LIST[0]);
      expect(res).toHaveLength(1);
      expect(res[0].id).toBe(101);
    });

    test('UT-FLT-04: Trả về mảng rỗng nếu nhân viên chưa được gán việc hoặc input rỗng', () => {
      expect(filterTicketsByStaff(seeds, STAFF_LIST[2])).toEqual([]);
      expect(filterTicketsByStaff(seeds, '')).toEqual([]);
      expect(filterTicketsByStaff(undefined, STAFF_LIST[0])).toEqual([]);
    });
  });

  describe('filterTickets() - Lọc kết hợp đa tiêu chí AND (TC-09 & TC-16)', () => {
    test('UT-FLT-05: Không truyền điều kiện hoặc chọn "all" trả về toàn bộ danh sách', () => {
      expect(filterTickets(seeds)).toHaveLength(5);
      expect(filterTickets(seeds, { keyword: '', category: 'all', status: 'all' })).toHaveLength(5);
    });

    test('UT-FLT-06: Tìm kiếm từ khóa theo mã #TK, số phòng, tên cư dân và nội dung sự cố', () => {
      expect(filterTickets(seeds, { keyword: '#TK102' })).toHaveLength(1);
      expect(filterTickets(seeds, { keyword: 'P.501' })[0].id).toBe(105);
      expect(filterTickets(seeds, { keyword: 'Mai Lan' })[0].id).toBe(104);
      expect(filterTickets(seeds, { keyword: 'vòi sen' })[0].id).toBe(101);
    });

    test('UT-FLT-07: Kết hợp đồng thời Danh mục VÀ Trạng thái (AND logic - TC-16)', () => {
      const match = filterTickets(seeds, {
        category: CATEGORIES[0],
        status: TICKET_STATUS.IN_PROGRESS,
      });
      expect(match).toHaveLength(1);
      expect(match[0].id).toBe(101);

      const noMatch = filterTickets(seeds, {
        category: CATEGORIES[0],
        status: TICKET_STATUS.RESOLVED,
      });
      expect(noMatch).toEqual([]);
    });

    test('UT-FLT-08: Lọc theo phòng + nhân viên + bỏ qua phần tử lỗi', () => {
      const withNull = [...seeds, null];
      const res = filterTickets(withNull, { room: 'P.105', assignedStaff: STAFF_LIST[1] });
      expect(res).toHaveLength(1);
      expect(res[0].id).toBe(102);
      expect(filterTickets(null, {})).toEqual([]);
    });
  });

  describe('sortTickets()', () => {
    test('UT-FLT-09: Sắp xếp theo id_asc, id_desc, newest, oldest, unread_first mà không làm biến đổi mảng gốc', () => {
      const byIdAsc = sortTickets(seeds, 'id_asc');
      expect(byIdAsc.map((t) => t.id)).toEqual([101, 102, 103, 104, 105]);

      const byIdDesc = sortTickets(seeds, 'id_desc');
      expect(byIdDesc.map((t) => t.id)).toEqual([105, 104, 103, 102, 101]);

      const byOldest = sortTickets(seeds, 'oldest');
      expect(byOldest[0].id).toBe(102); // 2026-10-09

      const byNewest = sortTickets(seeds, 'newest');
      expect(byNewest[0].id).toBe(103); // 2026-10-11 09:10

      const byUnread = sortTickets(seeds, 'unread_first');
      expect(byUnread[0].unreadManager).toBe(1);

      expect(sortTickets(null)).toEqual([]);
    });
  });
});
