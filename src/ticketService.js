(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const constants = require('./constants');
    const validation = require('./validation');
    module.exports = factory(constants, validation);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.ticketService = factory(root.HomeRent.constants, root.HomeRent.validation);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (constants, validation) {
  'use strict';

  const { TICKET_STATUS, LIMITS, AUTO_DISPATCH_RULES, SECURITY_HOTLINE } = constants;
  const {
    validateTicketInput,
    validateStaffName,
    validateScheduleTime,
    validateChatMessage,
    validateFeedback,
    validateStatusTransition,
  } = validation;

  function normalizeKey(str) {
    return String(str || '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function isOpenStatus(status) {
    return status === TICKET_STATUS.PENDING || status === TICKET_STATUS.IN_PROGRESS;
  }

  /**
   * Finds an existing open ticket (Pending or In_Progress) matching the same room, category, and title.
   * Prevents duplicate ticket creation for the same ongoing issue.
   * @param {Array} tickets
   * @param {{ room: string, category: string, title: string }} candidate
   * @returns {object|null}
   */
  function findDuplicateOpenTicket(tickets, candidate) {
    if (!Array.isArray(tickets) || !candidate) return null;
    const roomKey = normalizeKey(candidate.room);
    const catKey = normalizeKey(candidate.category);
    const titleKey = normalizeKey(candidate.title);
    return (
      tickets.find(
        (t) =>
          t &&
          isOpenStatus(t.status) &&
          normalizeKey(t.room) === roomKey &&
          normalizeKey(t.category) === catKey &&
          normalizeKey(t.title) === titleKey
      ) || null
    );
  }

  /**
   * Counts how many active (Pending or In_Progress) tickets a room currently has.
   * @param {Array} tickets
   * @param {string} room
   * @returns {number}
   */
  function countOpenTicketsByRoom(tickets, room) {
    if (!Array.isArray(tickets)) return 0;
    const roomKey = normalizeKey(room);
    return tickets.filter((t) => t && isOpenStatus(t.status) && normalizeKey(t.room) === roomKey).length;
  }

  function cloneList(tickets) {
    if (!Array.isArray(tickets)) return [];
    return JSON.parse(JSON.stringify(tickets));
  }

  function resolveTimestamp(now) {
    if (now instanceof Date && !Number.isNaN(now.getTime())) {
      return now.toISOString();
    }
    if (typeof now === 'string' && now.trim()) {
      return now;
    }
    return new Date().toISOString();
  }

  /**
   * Generates a unique sequential Ticket ID (starting from 101 if list is empty).
   * Eliminates random ID collision risk.
   * @param {Array} tickets
   * @returns {number}
   */
  function generateTicketId(tickets) {
    if (!Array.isArray(tickets) || tickets.length === 0) {
      return 101;
    }
    const maxId = tickets.reduce((max, t) => {
      const idNum = Number(t && t.id);
      return Number.isFinite(idNum) && idNum > max ? idNum : max;
    }, 100);
    return maxId + 1;
  }

  /**
   * Finds a ticket by numeric or string ID.
   * @param {Array} tickets
   * @param {number|string} ticketId
   * @returns {object|null}
   */
  function getTicketById(tickets, ticketId) {
    if (!Array.isArray(tickets)) return null;
    const idNum = Number(ticketId);
    if (!Number.isFinite(idNum)) return null;
    return tickets.find((t) => Number(t.id) === idNum) || null;
  }

  /**
   * Creates a new support ticket (US-01 / UC-01).
   * Blocks duplicate open tickets (same room + category + title while Pending/In_Progress)
   * and enforces max concurrent open tickets per room to prevent spam.
   * @param {Array} tickets
   * @param {object} input
   * @param {Date|string} [now]
   * @param {{ maxOpenPerRoom?: number }} [options]
   * @returns {{ success: boolean, ticket?: object, tickets?: Array, errors?: object, error?: string }}
   */
  function createTicket(tickets, input, now, options) {
    const check = validateTicketInput(input);
    if (!check.valid) {
      return { success: false, errors: check.errors };
    }

    const list = cloneList(tickets);
    const { room, sender, category, title, desc } = check.cleaned;

    const duplicate = findDuplicateOpenTicket(list, { room, category, title });
    if (duplicate) {
      const msg = `Phòng ${room} đã có phiếu tương tự (#TK${duplicate.id}) đang ở trạng thái ${duplicate.status}. Không thể tạo trùng lặp khi phiếu cũ chưa hoàn tất.`;
      return {
        success: false,
        error: msg,
        errors: { duplicate: msg },
      };
    }

    const maxOpen =
      options && Number.isInteger(options.maxOpenPerRoom) && options.maxOpenPerRoom > 0
        ? options.maxOpenPerRoom
        : LIMITS.MAX_OPEN_TICKETS_PER_ROOM;
    const currentOpenCount = countOpenTicketsByRoom(list, room);
    if (currentOpenCount >= maxOpen) {
      const msg = `Phòng ${room} đã đạt giới hạn tối đa ${maxOpen} phiếu đang xử lý cùng lúc. Vui lòng chờ hoàn tất phiếu cũ trước khi tạo thêm.`;
      return {
        success: false,
        error: msg,
        errors: { limit: msg },
      };
    }

    const ts = resolveTimestamp(now);
    const newId = generateTicketId(list);
    const autoRule = (AUTO_DISPATCH_RULES && AUTO_DISPATCH_RULES[category]) || null;

    const initialChats = [
      {
        sender: 'renter',
        name: `Khách (${room})`,
        text: desc,
        timestamp: ts,
      },
    ];

    if (autoRule) {
      const hotlineText = SECURITY_HOTLINE && SECURITY_HOTLINE.phone ? ` Hotline trực tiếp: ${SECURITY_HOTLINE.phone}.` : '';
      initialChats.push({
        sender: 'manager',
        name: 'Hệ thống Phản Ứng Nhanh 24/7',
        text: `[PHẢN ỨNG NHANH 24/7]: Yêu cầu khẩn cấp đã được chuyển thẳng tới ${autoRule.assignedStaff} (không cần chờ Quản lý duyệt). Nhân viên trực ca đang tiếp nhận và có mặt ngay!${hotlineText}`,
        timestamp: ts,
      });
    }

    const newTicket = {
      id: newId,
      room,
      sender,
      category,
      title,
      desc,
      priority: autoRule ? autoRule.priority : 'Normal',
      status: autoRule ? TICKET_STATUS.IN_PROGRESS : TICKET_STATUS.PENDING,
      assignedStaff: autoRule ? autoRule.assignedStaff : null,
      scheduledTime: null,
      createdAt: ts,
      updatedAt: ts,
      unreadManager: 1,
      unreadCustomer: autoRule ? 1 : 0,
      feedback: null,
      chats: initialChats,
    };

    list.unshift(newTicket);
    return { success: true, ticket: newTicket, tickets: list, autoDispatched: Boolean(autoRule) };
  }

  /**
   * Assigns a technician to a ticket (US-02 / UC-02).
   * Automatically moves status from Pending -> In_Progress and appends dispatch message.
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {string} staffName
   * @param {Date|string} [now]
   * @returns {{ success: boolean, ticket?: object, tickets?: Array, error?: string }}
   */
  function assignStaff(tickets, ticketId, staffName, now) {
    const staffCheck = validateStaffName(staffName);
    if (!staffCheck.valid) {
      return { success: false, error: staffCheck.error };
    }

    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    if (ticket.status === TICKET_STATUS.CLOSED) {
      return { success: false, error: 'Không thể phân công lại phiếu đã đóng.' };
    }

    const ts = resolveTimestamp(now);
    const previousStaff = ticket.assignedStaff;
    ticket.assignedStaff = staffCheck.cleaned;
    if (ticket.status === TICKET_STATUS.PENDING) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    }
    ticket.updatedAt = ts;
    ticket.chats = Array.isArray(ticket.chats) ? ticket.chats : [];

    const dispatchMsg = previousStaff && previousStaff !== staffCheck.cleaned
      ? `[ĐIỀU PHỐI]: Quản lý đã thay đổi nhân sự phụ trách từ ${previousStaff} sang ${staffCheck.cleaned}.`
      : `[ĐIỀU PHỐI]: Quản lý đã phân công sự cố cho ${staffCheck.cleaned}. Nhân viên sẽ sớm liên hệ và kiểm tra.`;

    ticket.chats.push({
      sender: 'manager',
      name: 'Quản Lý Tòa Nhà',
      text: dispatchMsg,
      timestamp: ts,
    });
    ticket.unreadCustomer = (ticket.unreadCustomer || 0) + 1;

    return { success: true, ticket, tickets: list };
  }

  /**
   * Schedules a repair appointment and auto-notifies customer (US-03 / UC-03).
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {string} scheduledTime
   * @param {Date|string} [now]
   * @param {{ allowPast?: boolean, referenceDate?: Date }} [options]
   */
  function scheduleTicket(tickets, ticketId, scheduledTime, now, options) {
    const timeCheck = validateScheduleTime(scheduledTime, options);
    if (!timeCheck.valid) {
      return { success: false, error: timeCheck.error };
    }

    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    if (ticket.status === TICKET_STATUS.CLOSED) {
      return { success: false, error: 'Không thể xếp lịch cho phiếu đã đóng.' };
    }

    const ts = resolveTimestamp(now);
    ticket.scheduledTime = timeCheck.cleaned;
    ticket.updatedAt = ts;
    const formatted = timeCheck.cleaned.replace('T', ' lúc ');
    ticket.chats = Array.isArray(ticket.chats) ? ticket.chats : [];
    ticket.chats.push({
      sender: 'manager',
      name: `Kỹ thuật (${ticket.assignedStaff || 'BQL'})`,
      text: `[THÔNG BÁO LỊCH HẸN]: Thợ kỹ thuật đã xếp lịch qua kiểm tra vào ${formatted}. Bạn vui lòng sắp xếp có người ở phòng nhé!`,
      timestamp: ts,
    });
    ticket.unreadCustomer = (ticket.unreadCustomer || 0) + 1;

    return { success: true, ticket, tickets: list };
  }

  /**
   * Updates ticket lifecycle status enforcing transition rules (US-03 / US-04).
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {string} nextStatus
   * @param {{ isAdmin?: boolean, actorName?: string, now?: Date|string, silent?: boolean }} [options]
   */
  function updateTicketStatus(tickets, ticketId, nextStatus, options) {
    const opts = options || {};
    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    const transition = validateStatusTransition(ticket.status, nextStatus, {
      isAdmin: Boolean(opts.isAdmin),
    });
    if (!transition.valid) {
      return { success: false, error: transition.error };
    }

    const ts = resolveTimestamp(opts.now);
    ticket.status = nextStatus;
    ticket.updatedAt = ts;

    if (!opts.silent) {
      ticket.chats = Array.isArray(ticket.chats) ? ticket.chats : [];
      let text = '[TIẾN ĐỘ]: Trạng thái phiếu đã được cập nhật.';
      if (nextStatus === TICKET_STATUS.RESOLVED) {
        text = '[HOÀN TẤT]: Sự cố đã được xử lý xong. Bạn vui lòng kiểm tra và gửi đánh giá chất lượng (1–5 sao) nhé!';
      } else if (nextStatus === TICKET_STATUS.IN_PROGRESS) {
        text = '[TIẾN ĐỘ]: Kỹ thuật đang tiến hành kiểm tra và xử lý sự cố.';
      } else if (nextStatus === TICKET_STATUS.CLOSED) {
        text = '[ĐÓNG PHIẾU]: Ban Quản Lý đã nghiệm thu và đóng phiếu hỗ trợ. Cảm ơn bạn đã đồng hành cùng HomeRent!';
      }

      ticket.chats.push({
        sender: 'manager',
        name: opts.actorName || `Kỹ thuật (${ticket.assignedStaff || 'BQL'})`,
        text,
        timestamp: ts,
      });
      ticket.unreadCustomer = (ticket.unreadCustomer || 0) + 1;
    }

    return { success: true, ticket, tickets: list };
  }

  /**
   * Closes a resolved ticket (US-02 Manager approval).
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {string} [actorName]
   * @param {Date|string} [now]
   */
  function closeTicket(tickets, ticketId, actorName, now) {
    return updateTicketStatus(tickets, ticketId, TICKET_STATUS.CLOSED, {
      isAdmin: false,
      actorName: actorName || 'Quản Lý Tòa Nhà',
      now,
    });
  }

  /**
   * Super Admin full metadata override (US-04 / UC-04).
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {{ status?: string, assignedStaff?: string|null }} patch
   * @param {Date|string} [now]
   */
  function adminUpdateTicket(tickets, ticketId, patch, now) {
    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }
    if (!patch || typeof patch !== 'object') {
      return { success: false, error: 'Dữ liệu cập nhật không hợp lệ.' };
    }

    if (patch.status !== undefined) {
      const check = validateStatusTransition(ticket.status, patch.status, { isAdmin: true });
      if (!check.valid) {
        return { success: false, error: check.error };
      }
      ticket.status = patch.status;
    }

    if (patch.assignedStaff !== undefined) {
      if (patch.assignedStaff === null || patch.assignedStaff === '') {
        ticket.assignedStaff = null;
      } else {
        const staffCheck = validateStaffName(patch.assignedStaff);
        if (!staffCheck.valid) {
          return { success: false, error: staffCheck.error };
        }
        ticket.assignedStaff = staffCheck.cleaned;
      }
    }

    ticket.updatedAt = resolveTimestamp(now);
    return { success: true, ticket, tickets: list };
  }

  /**
   * Permanently deletes a spam/invalid ticket (US-04 / UC-04).
   * @param {Array} tickets
   * @param {number} ticketId
   */
  function deleteTicket(tickets, ticketId) {
    const list = cloneList(tickets);
    const exists = getTicketById(list, ticketId);
    if (!exists) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId} để xóa.` };
    }
    const remaining = list.filter((t) => Number(t.id) !== Number(ticketId));
    return { success: true, deletedId: Number(ticketId), tickets: remaining };
  }

  /**
   * Appends a chat message and updates opposite party's unread counter.
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {{ senderRole: 'renter'|'manager', senderName: string, text: string }} payload
   * @param {Date|string} [now]
   */
  function addChatMessage(tickets, ticketId, payload, now) {
    if (!payload || typeof payload !== 'object') {
      return { success: false, error: 'Dữ liệu tin nhắn không hợp lệ.' };
    }
    const msgCheck = validateChatMessage(payload.text);
    if (!msgCheck.valid) {
      return { success: false, error: msgCheck.error };
    }
    if (payload.senderRole !== 'renter' && payload.senderRole !== 'manager') {
      return { success: false, error: 'Vai trò người gửi tin nhắn không hợp lệ.' };
    }

    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    const ts = resolveTimestamp(now);
    const messageObj = {
      sender: payload.senderRole,
      name: payload.senderName || (payload.senderRole === 'renter' ? `Khách (${ticket.room})` : 'Ban Quản Lý'),
      text: msgCheck.cleaned,
      timestamp: ts,
    };

    ticket.chats = Array.isArray(ticket.chats) ? ticket.chats : [];
    ticket.chats.push(messageObj);
    ticket.updatedAt = ts;

    if (payload.senderRole === 'renter') {
      ticket.unreadManager = (ticket.unreadManager || 0) + 1;
    } else {
      ticket.unreadCustomer = (ticket.unreadCustomer || 0) + 1;
    }

    return { success: true, message: messageObj, ticket, tickets: list };
  }

  /**
   * Resets unread counter for either customer or staff/manager/admin.
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {'customer'|'manager'} viewerRole
   */
  function markTicketAsRead(tickets, ticketId, viewerRole) {
    if (viewerRole !== 'customer' && viewerRole !== 'manager') {
      return { success: false, error: 'Vai trò đọc tin nhắn không hợp lệ.' };
    }

    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    if (viewerRole === 'customer') {
      ticket.unreadCustomer = 0;
    } else {
      ticket.unreadManager = 0;
    }

    return { success: true, ticket, tickets: list };
  }

  /**
   * Submits customer rating & feedback for a resolved/closed ticket (TicketFeedback table & Sequence Step 9).
   * @param {Array} tickets
   * @param {number} ticketId
   * @param {{ rating: number, comment?: string }} feedbackInput
   * @param {Date|string} [now]
   * @param {{ allowUpdate?: boolean }} [options]
   */
  function submitFeedback(tickets, ticketId, feedbackInput, now, options) {
    const opts = options || {};
    const check = validateFeedback(feedbackInput);
    if (!check.valid) {
      return { success: false, error: check.error };
    }

    const list = cloneList(tickets);
    const ticket = getTicketById(list, ticketId);
    if (!ticket) {
      return { success: false, error: `Không tìm thấy phiếu #TK${ticketId}.` };
    }

    if (ticket.status !== TICKET_STATUS.RESOLVED && ticket.status !== TICKET_STATUS.CLOSED) {
      return {
        success: false,
        error: 'Chỉ có thể đánh giá sau khi sự cố đã hoàn tất (Resolved) hoặc đã đóng (Closed).',
      };
    }

    if (ticket.feedback && !opts.allowUpdate) {
      return {
        success: false,
        error: 'Phiếu này đã được đánh giá trước đó.',
      };
    }

    const ts = resolveTimestamp(now);
    ticket.feedback = {
      rating: check.cleaned.rating,
      comment: check.cleaned.comment,
      createdAt: ts,
    };
    ticket.updatedAt = ts;

    // Ghi nhận trực tiếp vào khung chat để Khách, Kỹ thuật viên và BQL cùng thấy đánh giá
    const starsVisual = '★'.repeat(check.cleaned.rating) + '☆'.repeat(5 - check.cleaned.rating);
    const commentSuffix = check.cleaned.comment ? ` — "${check.cleaned.comment}"` : '';
    ticket.chats = Array.isArray(ticket.chats) ? ticket.chats : [];
    ticket.chats.push({
      sender: 'renter',
      name: `Khách (${ticket.room})`,
      text: `[ĐÁNH GIÁ CHẤT LƯỢNG]: ${starsVisual} (${check.cleaned.rating}/5 sao)${commentSuffix}`,
      timestamp: ts,
    });
    ticket.unreadManager = (ticket.unreadManager || 0) + 1;

    return { success: true, feedback: ticket.feedback, ticket, tickets: list };
  }

  return {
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
  };
}));
