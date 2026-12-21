'use strict';

const { cloneSeedTickets, TICKET_STATUS, STAFF_LIST } = require('../src/constants');
const {
  calculateDashboardMetrics,
  getTotalUnreadForRole,
  calculateStaffRatings,
  getStaffRatingSummary,
} = require('../src/dashboardService');

describe('Module: dashboardService (KPI Thống kê & Thông báo chưa đọc - TC-08)', () => {
  describe('calculateDashboardMetrics()', () => {
    test('UT-DSH-01: Tính chính xác toàn bộ chỉ số KPI trên bộ dữ liệu mẫu', () => {
      const metrics = calculateDashboardMetrics(cloneSeedTickets());
      expect(metrics.total).toBe(5);
      expect(metrics.pending).toBe(1);
      expect(metrics.inProgress).toBe(3);
      expect(metrics.resolved).toBe(1);
      expect(metrics.closed).toBe(0);
      expect(metrics.completed).toBe(1);
      expect(metrics.completionRate).toBe(20);
      expect(metrics.ratedCount).toBe(1);
      expect(metrics.averageRating).toBe(5);
      expect(metrics.categoryBreakdown['Sự cố Điện / Nước']).toBe(1);
    });

    test('UT-DSH-02: Xử lý giá trị biên mảng rỗng và đầu vào không hợp lệ', () => {
      const empty = calculateDashboardMetrics([]);
      expect(empty.total).toBe(0);
      expect(empty.completionRate).toBe(0);
      expect(empty.averageRating).toBe(0);
      expect(calculateDashboardMetrics(null).total).toBe(0);
    });

    test('UT-DSH-03: Tính đúng điểm sao trung bình (làm tròn 1 chữ số thập phân) và tỷ lệ hoàn tất 100%', () => {
      const custom = [
        { id: 1, status: TICKET_STATUS.RESOLVED, category: 'A', feedback: { rating: 5 } },
        { id: 2, status: TICKET_STATUS.CLOSED, category: 'A', feedback: { rating: 4 } },
        { id: 3, status: TICKET_STATUS.CLOSED, category: 'B', feedback: { rating: 4 } },
      ];
      const m = calculateDashboardMetrics(custom);
      expect(m.completed).toBe(3);
      expect(m.closed).toBe(2);
      expect(m.completionRate).toBe(100);
      expect(m.ratedCount).toBe(3);
      expect(m.averageRating).toBe(4.3);
      expect(m.categoryBreakdown).toEqual({ A: 2, B: 1 });
    });

    test('UT-DSH-04: Bỏ qua phần tử null trong mảng mà không gây crash', () => {
      const m = calculateDashboardMetrics([null, { id: 1, status: TICKET_STATUS.PENDING }]);
      expect(m.total).toBe(2);
      expect(m.pending).toBe(1);
    });
  });

  describe('getTotalUnreadForRole()', () => {
    const seeds = cloneSeedTickets();

    test('UT-DSH-05: Đếm chính xác tin nhắn chưa đọc cho Customer theo từng phòng', () => {
      expect(getTotalUnreadForRole(seeds, 'customer', 'P.302')).toBe(1);
      expect(getTotalUnreadForRole(seeds, 'customer', 'P.105')).toBe(0);
      expect(getTotalUnreadForRole(seeds, 'customer')).toBe(3); // P.302 + P.204 + P.501 (24/7 auto-dispatch)
    });

    test('UT-DSH-06: Đếm chính xác tin nhắn chưa đọc cho Staff, Manager, Admin và vai trò lạ', () => {
      expect(getTotalUnreadForRole(seeds, 'staff', STAFF_LIST[0])).toBe(0);
      expect(getTotalUnreadForRole(seeds, 'staff')).toBe(2);
      expect(getTotalUnreadForRole(seeds, 'manager')).toBe(2);
      expect(getTotalUnreadForRole(seeds, 'admin')).toBe(2);
      expect(getTotalUnreadForRole(seeds, 'unknown')).toBe(0);
      expect(getTotalUnreadForRole(null, 'admin')).toBe(0);
    });
  });

  describe('calculateStaffRatings() & getStaffRatingSummary() - Độ uy tín sao nhân viên', () => {
    test('UT-DSH-07: Tính đúng sao trung bình từng kỹ thuật viên và sắp xếp uy tín giảm dần', () => {
      const tickets = [
        { id: 1, assignedStaff: STAFF_LIST[0], status: TICKET_STATUS.RESOLVED, feedback: { rating: 5 } },
        { id: 2, assignedStaff: STAFF_LIST[0], status: TICKET_STATUS.CLOSED, feedback: { rating: 4 } },
        { id: 3, assignedStaff: STAFF_LIST[1], status: TICKET_STATUS.RESOLVED, feedback: { rating: 5 } },
        { id: 4, assignedStaff: null, status: TICKET_STATUS.PENDING, feedback: null },
        { id: 5, assignedStaff: 'Kỹ thuật viên ngoài', status: TICKET_STATUS.CLOSED, feedback: { rating: 3 } },
      ];

      const rankings = calculateStaffRatings(tickets);
      // STAFF_LIST[1] = 5.0 sao đứng đầu, STAFF_LIST[0] = 4.5 sao đứng thứ 2
      expect(rankings[0]).toMatchObject({
        staffName: STAFF_LIST[1],
        averageRating: 5,
        ratedCount: 1,
        completedTickets: 1,
      });
      expect(rankings[1]).toMatchObject({
        staffName: STAFF_LIST[0],
        averageRating: 4.5,
        ratedCount: 2,
        completedTickets: 2,
      });
      expect(getStaffRatingSummary(tickets, STAFF_LIST[0]).averageRating).toBe(4.5);
      expect(getStaffRatingSummary(tickets, '')).toBeNull();
      expect(getStaffRatingSummary(tickets, 'Không tồn tại')).toBeNull();
      expect(calculateStaffRatings(null)).toHaveLength(STAFF_LIST.length);
    });
  });
});
