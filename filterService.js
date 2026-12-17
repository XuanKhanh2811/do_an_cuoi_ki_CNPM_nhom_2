(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const sanitizer = require('./sanitizer');
    module.exports = factory(sanitizer);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.filterService = factory(root.HomeRent.sanitizer);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (sanitizer) {
  'use strict';

  const { sanitizeText } = sanitizer;

  /**
   * Filters tickets belonging to a specific apartment room (case-insensitive).
   * @param {Array} tickets
   * @param {string} room
   * @returns {Array}
   */
  function filterTicketsByRoom(tickets, room) {
    if (!Array.isArray(tickets)) return [];
    const target = sanitizeText(room).toLowerCase();
    if (!target) return [];
    return tickets.filter((t) => sanitizeText(t && t.room).toLowerCase() === target);
  }

  /**
   * Filters tickets assigned to a specific technician/staff member.
   * @param {Array} tickets
   * @param {string} staffName
   * @returns {Array}
   */
  function filterTicketsByStaff(tickets, staffName) {
    if (!Array.isArray(tickets)) return [];
    const target = sanitizeText(staffName);
    if (!target) return [];
    return tickets.filter((t) => sanitizeText(t && t.assignedStaff) === target);
  }

  /**
   * Multi-criteria AND filter for Admin Dashboard (TC-09, TC-16).
   * @param {Array} tickets
   * @param {{ keyword?: string, category?: string, status?: string, room?: string, assignedStaff?: string }} [criteria]
   * @returns {Array}
   */
  function filterTickets(tickets, criteria) {
    if (!Array.isArray(tickets)) return [];
    const c = criteria || {};
    const keyword = sanitizeText(c.keyword || '').toLowerCase();
    const category = sanitizeText(c.category || 'all');
    const status = sanitizeText(c.status || 'all');
    const room = sanitizeText(c.room || '').toLowerCase();
    const assignedStaff = sanitizeText(c.assignedStaff || 'all');

    return tickets.filter((t) => {
      if (!t || typeof t !== 'object') return false;

      const ticketCode = `#tk${t.id}`;
      const matchKeyword =
        !keyword ||
        String(t.title || '').toLowerCase().includes(keyword) ||
        String(t.desc || '').toLowerCase().includes(keyword) ||
        String(t.room || '').toLowerCase().includes(keyword) ||
        String(t.sender || '').toLowerCase().includes(keyword) ||
        String(t.assignedStaff || '').toLowerCase().includes(keyword) ||
        String(t.id || '').includes(keyword) ||
        ticketCode.includes(keyword);

      const matchCategory = !category || category === 'all' || t.category === category;
      const matchStatus = !status || status === 'all' || t.status === status;
      const matchRoom = !room || String(t.room || '').toLowerCase() === room;
      const matchStaff = !assignedStaff || assignedStaff === 'all' || t.assignedStaff === assignedStaff;

      return matchKeyword && matchCategory && matchStatus && matchRoom && matchStaff;
    });
  }

  /**
   * Returns a sorted copy of tickets.
   * @param {Array} tickets
   * @param {'newest'|'oldest'|'id_asc'|'id_desc'|'unread_first'} [sortBy]
   * @returns {Array}
   */
  function sortTickets(tickets, sortBy) {
    if (!Array.isArray(tickets)) return [];
    const copy = tickets.slice();
    const mode = sortBy || 'newest';

    copy.sort((a, b) => {
      if (mode === 'id_asc') return Number(a.id) - Number(b.id);
      if (mode === 'id_desc') return Number(b.id) - Number(a.id);
      if (mode === 'unread_first') {
        const diff = (b.unreadManager || 0) - (a.unreadManager || 0);
        if (diff !== 0) return diff;
        return Number(b.id) - Number(a.id);
      }
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (mode === 'oldest') return timeA - timeB;
      return timeB - timeA;
    });

    return copy;
  }

  return {
    filterTicketsByRoom,
    filterTicketsByStaff,
    filterTickets,
    sortTickets,
  };
}));
