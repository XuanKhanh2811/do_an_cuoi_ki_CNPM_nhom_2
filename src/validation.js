(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const constants = require('./constants');
    const sanitizer = require('./sanitizer');
    module.exports = factory(constants, sanitizer);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.validation = factory(root.HomeRent.constants, root.HomeRent.sanitizer);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (constants, sanitizer) {
  'use strict';

  const {
    CATEGORIES,
    LIMITS,
    STAFF_LIST,
    VALID_STATUSES,
    VALID_TRANSITIONS,
  } = constants;
  const { sanitizeText } = sanitizer;

  /**
   * Validates new support ticket input (US-01 / UC-01).
   * @param {object} input
   * @returns {{ valid: boolean, errors: Record<string, string>, cleaned: object }}
   */
  function validateTicketInput(input) {
    const errors = {};
    if (!input || typeof input !== 'object') {
      return {
        valid: false,
        errors: { form: 'Dữ liệu phiếu không hợp lệ.' },
        cleaned: null,
      };
    }

    const room = sanitizeText(input.room);
    const sender = sanitizeText(input.sender);
    const category = sanitizeText(input.category);
    const title = sanitizeText(input.title);
    const desc = sanitizeText(input.desc);

    if (!room) {
      errors.room = 'Số phòng không được để trống.';
    } else if (room.length < LIMITS.ROOM_MIN_LEN || room.length > LIMITS.ROOM_MAX_LEN) {
      errors.room = `Số phòng phải có từ ${LIMITS.ROOM_MIN_LEN} đến ${LIMITS.ROOM_MAX_LEN} ký tự.`;
    }

    if (!sender) {
      errors.sender = 'Họ và tên người gửi không được để trống.';
    } else if (sender.length < LIMITS.SENDER_MIN_LEN || sender.length > LIMITS.SENDER_MAX_LEN) {
      errors.sender = `Họ và tên phải có từ ${LIMITS.SENDER_MIN_LEN} đến ${LIMITS.SENDER_MAX_LEN} ký tự.`;
    }

    if (!category) {
      errors.category = 'Danh mục sự cố không được để trống.';
    } else if (!CATEGORIES.includes(category)) {
      errors.category = 'Danh mục sự cố không nằm trong danh sách hợp lệ.';
    }

    if (!title) {
      errors.title = 'Tiêu đề tóm tắt không được để trống.';
    } else if (title.length < LIMITS.TITLE_MIN_LEN || title.length > LIMITS.TITLE_MAX_LEN) {
      errors.title = `Tiêu đề phải có từ ${LIMITS.TITLE_MIN_LEN} đến ${LIMITS.TITLE_MAX_LEN} ký tự.`;
    }

    if (!desc) {
      errors.desc = 'Mô tả chi tiết sự cố không được để trống.';
    } else if (desc.length < LIMITS.DESC_MIN_LEN || desc.length > LIMITS.DESC_MAX_LEN) {
      errors.desc = `Mô tả chi tiết phải có từ ${LIMITS.DESC_MIN_LEN} đến ${LIMITS.DESC_MAX_LEN} ký tự.`;
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      cleaned: { room, sender, category, title, desc },
    };
  }

  /**
   * Validates staff assignment selection (US-02 / UC-02).
   * @param {string} staffName
   * @returns {{ valid: boolean, error: string|null, cleaned: string }}
   */
  function validateStaffName(staffName) {
    const cleaned = sanitizeText(staffName);
    if (!cleaned) {
      return { valid: false, error: 'Vui lòng chọn nhân viên kỹ thuật cần phân công.', cleaned };
    }
    if (!STAFF_LIST.includes(cleaned)) {
      return { valid: false, error: 'Nhân viên được chọn không tồn tại trong hệ thống.', cleaned };
    }
    return { valid: true, error: null, cleaned };
  }

  /**
   * Validates a repair appointment datetime string (US-03 / UC-03).
   * Format expected: YYYY-MM-DDTHH:mm (HTML datetime-local) or valid ISO date string.
   * @param {string} scheduledTime
   * @param {{ referenceDate?: Date, allowPast?: boolean }} [options]
   * @returns {{ valid: boolean, error: string|null, cleaned: string }}
   */
  function validateScheduleTime(scheduledTime, options) {
    const opts = options || {};
    const cleaned = sanitizeText(scheduledTime);
    if (!cleaned) {
      return { valid: false, error: 'Vui lòng chọn ngày và giờ hẹn trước khi lưu.', cleaned };
    }

    const parsed = new Date(cleaned);
    if (Number.isNaN(parsed.getTime())) {
      return { valid: false, error: 'Định dạng ngày giờ hẹn không hợp lệ.', cleaned };
    }

    if (opts.allowPast === false) {
      const ref = opts.referenceDate instanceof Date ? opts.referenceDate : new Date();
      if (parsed.getTime() < ref.getTime()) {
        return { valid: false, error: 'Thời gian hẹn sửa chữa không được ở trong quá khứ.', cleaned };
      }
    }

    return { valid: true, error: null, cleaned };
  }

  /**
   * Validates chat message content.
   * @param {string} text
   * @returns {{ valid: boolean, error: string|null, cleaned: string }}
   */
  function validateChatMessage(text) {
    const cleaned = sanitizeText(text);
    if (!cleaned || cleaned.length < LIMITS.MESSAGE_MIN_LEN) {
      return { valid: false, error: 'Nội dung tin nhắn không được để trống.', cleaned };
    }
    if (cleaned.length > LIMITS.MESSAGE_MAX_LEN) {
      return {
        valid: false,
        error: `Nội dung tin nhắn không được vượt quá ${LIMITS.MESSAGE_MAX_LEN} ký tự.`,
        cleaned,
      };
    }
    return { valid: true, error: null, cleaned };
  }

  /**
   * Validates customer satisfaction feedback (1-5 integer stars + optional comment).
   * Matches MySQL TicketFeedback CHECK (rating_stars BETWEEN 1 AND 5).
   * @param {{ rating: number, comment?: string }} input
   * @returns {{ valid: boolean, error: string|null, cleaned: { rating: number, comment: string }|null }}
   */
  function validateFeedback(input) {
    if (!input || typeof input !== 'object') {
      return { valid: false, error: 'Dữ liệu đánh giá không hợp lệ.', cleaned: null };
    }

    const ratingNum = Number(input.rating);
    if (
      !Number.isInteger(ratingNum) ||
      ratingNum < LIMITS.RATING_MIN ||
      ratingNum > LIMITS.RATING_MAX
    ) {
      return {
        valid: false,
        error: `Điểm đánh giá phải là số nguyên từ ${LIMITS.RATING_MIN} đến ${LIMITS.RATING_MAX} sao.`,
        cleaned: null,
      };
    }

    const comment = sanitizeText(input.comment || '');
    if (comment.length > LIMITS.FEEDBACK_COMMENT_MAX_LEN) {
      return {
        valid: false,
        error: `Nhận xét không được vượt quá ${LIMITS.FEEDBACK_COMMENT_MAX_LEN} ký tự.`,
        cleaned: null,
      };
    }

    return {
      valid: true,
      error: null,
      cleaned: { rating: ratingNum, comment },
    };
  }

  /**
   * Validates ticket lifecycle state transitions.
   * @param {string} currentStatus
   * @param {string} nextStatus
   * @param {{ isAdmin?: boolean }} [options]
   * @returns {{ valid: boolean, error: string|null }}
   */
  function validateStatusTransition(currentStatus, nextStatus, options) {
    const opts = options || {};
    if (!VALID_STATUSES.includes(currentStatus)) {
      return { valid: false, error: `Trạng thái hiện tại không hợp lệ: ${currentStatus}` };
    }
    if (!VALID_STATUSES.includes(nextStatus)) {
      return { valid: false, error: `Trạng thái mới không hợp lệ: ${nextStatus}` };
    }
    if (currentStatus === nextStatus) {
      return { valid: true, error: null };
    }
    if (opts.isAdmin) {
      return { valid: true, error: null };
    }
    const allowed = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(nextStatus)) {
      return {
        valid: false,
        error: `Không thể chuyển trạng thái trực tiếp từ "${currentStatus}" sang "${nextStatus}".`,
      };
    }
    return { valid: true, error: null };
  }

  return {
    validateTicketInput,
    validateStaffName,
    validateScheduleTime,
    validateChatMessage,
    validateFeedback,
    validateStatusTransition,
  };
}));
