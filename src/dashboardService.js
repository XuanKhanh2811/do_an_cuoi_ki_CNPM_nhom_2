(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const constants = require('./constants');
    const filterService = require('./filterService');
    module.exports = factory(constants, filterService);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.dashboardService = factory(root.HomeRent.constants, root.HomeRent.filterService);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (constants, filterService) {
  'use strict';

  const { TICKET_STATUS } = constants;
  const { filterTicketsByRoom, filterTicketsByStaff } = filterService;

  /**
   * Computes Executive Dashboard KPIs (US-04 / UC-04 / TC-08).
   * @param {Array} tickets
   * @returns {{
   *   total: number,
   *   pending: number,
   *   inProgress: number,
   *   resolved: number,
   *   closed: number,
   *   completed: number,
   *   completionRate: number,
   *   ratedCount: number,
   *   averageRating: number,
   *   categoryBreakdown: Record<string, number>
   * }}
   */
  function calculateDashboardMetrics(tickets) {
    const list = Array.isArray(tickets) ? tickets : [];
    const total = list.length;
    let pending = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;
    let ratedCount = 0;
    let ratingSum = 0;
    const categoryBreakdown = {};

    for (const t of list) {
      if (!t || typeof t !== 'object') continue;
      if (t.status === TICKET_STATUS.PENDING) pending += 1;
      else if (t.status === TICKET_STATUS.IN_PROGRESS) inProgress += 1;
      else if (t.status === TICKET_STATUS.RESOLVED) resolved += 1;
      else if (t.status === TICKET_STATUS.CLOSED) closed += 1;

      if (t.category) {
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + 1;
      }

      if (t.feedback && Number.isFinite(Number(t.feedback.rating))) {
        ratedCount += 1;
        ratingSum += Number(t.feedback.rating);
      }
    }

    const completed = resolved + closed;
    const completionRate = total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;
    const averageRating = ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : 0;

    return {
      total,
      pending,
      inProgress,
      resolved,
      closed,
      completed,
      completionRate,
      ratedCount,
      averageRating,
      categoryBreakdown,
    };
  }

  /**
   * Calculates total unread message count for a specific role view.
   * @param {Array} tickets
   * @param {'customer'|'staff'|'manager'|'admin'} role
   * @param {string} [filterValue] - room code for customer, staff name for staff
   * @returns {number}
   */
  function getTotalUnreadForRole(tickets, role, filterValue) {
    const list = Array.isArray(tickets) ? tickets : [];
    if (role === 'customer') {
      const scoped = filterValue ? filterTicketsByRoom(list, filterValue) : list;
      return scoped.reduce((sum, t) => sum + (Number(t.unreadCustomer) || 0), 0);
    }
    if (role === 'staff') {
      const scoped = filterValue ? filterTicketsByStaff(list, filterValue) : list;
      return scoped.reduce((sum, t) => sum + (Number(t.unreadManager) || 0), 0);
    }
    if (role === 'manager' || role === 'admin') {
      return list.reduce((sum, t) => sum + (Number(t.unreadManager) || 0), 0);
    }
    return 0;
  }

  /**
   * Computes reputation / average star rating per technician (Staff).
   * Sorted by highest averageRating, then ratedCount descending.
   * @param {Array} tickets
   * @returns {Array<{
   *   staffName: string,
   *   totalTickets: number,
   *   completedTickets: number,
   *   ratedCount: number,
   *   averageRating: number
   * }>}
   */
  function calculateStaffRatings(tickets) {
    const list = Array.isArray(tickets) ? tickets : [];
    const map = new Map();

    // Seed all known staff so even staff with 0 ratings appear cleanly
    (constants.STAFF_LIST || []).forEach((name) => {
      map.set(name, {
        staffName: name,
        totalTickets: 0,
        completedTickets: 0,
        ratedCount: 0,
        ratingSum: 0,
      });
    });

    for (const t of list) {
      if (!t || !t.assignedStaff) continue;
      const name = String(t.assignedStaff).trim();
      if (!name) continue;
      if (!map.has(name)) {
        map.set(name, {
          staffName: name,
          totalTickets: 0,
          completedTickets: 0,
          ratedCount: 0,
          ratingSum: 0,
        });
      }
      const entry = map.get(name);
      entry.totalTickets += 1;
      if (t.status === TICKET_STATUS.RESOLVED || t.status === TICKET_STATUS.CLOSED) {
        entry.completedTickets += 1;
      }
      if (t.feedback && Number.isFinite(Number(t.feedback.rating))) {
        entry.ratedCount += 1;
        entry.ratingSum += Number(t.feedback.rating);
      }
    }

    return Array.from(map.values())
      .map((entry) => ({
        staffName: entry.staffName,
        totalTickets: entry.totalTickets,
        completedTickets: entry.completedTickets,
        ratedCount: entry.ratedCount,
        averageRating: entry.ratedCount > 0 ? Math.round((entry.ratingSum / entry.ratedCount) * 10) / 10 : 0,
      }))
      .sort((a, b) => {
        if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
        if (b.ratedCount !== a.ratedCount) return b.ratedCount - a.ratedCount;
        return b.completedTickets - a.completedTickets;
      });
  }

  /**
   * Returns rating summary for a single staff member (or null if unknown).
   * @param {Array} tickets
   * @param {string} staffName
   */
  function getStaffRatingSummary(tickets, staffName) {
    if (!staffName) return null;
    const target = String(staffName).trim();
    if (!target) return null;
    return calculateStaffRatings(tickets).find((s) => s.staffName === target) || null;
  }

  return {
    calculateDashboardMetrics,
    getTotalUnreadForRole,
    calculateStaffRatings,
    getStaffRatingSummary,
  };
}));
