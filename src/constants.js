(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.constants = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TICKET_STATUS = Object.freeze({
    PENDING: 'Pending',
    IN_PROGRESS: 'In_Progress',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
  });

  const VALID_STATUSES = Object.freeze(Object.values(TICKET_STATUS));

  // Standard lifecycle state machine (without Admin override)
  const VALID_TRANSITIONS = Object.freeze({
    Pending: Object.freeze(['In_Progress']),
    In_Progress: Object.freeze(['Resolved', 'Pending']),
    Resolved: Object.freeze(['Closed', 'In_Progress']),
    Closed: Object.freeze([]),
  });

  const STATUS_LABELS = Object.freeze({
    Pending: 'Chờ xử lý',
    In_Progress: 'Đang xử lý',
    Resolved: 'Đã hoàn thành',
    Closed: 'Đã đóng phiếu',
  });

  const CATEGORIES = Object.freeze([
    'Sự cố Điện / Nước',
    'Hỏng hóc thiết bị căn hộ',
    'Cơ sở hạ tầng & Tiện ích',
    'Hợp đồng, Phí dịch vụ & Tiền cọc',
    'An ninh & Trật tự công cộng',
  ]);

  const STAFF_LIST = Object.freeze([
    'Tổ Kỹ Thuật & Hạ Tầng',
    'Tổ Thiết Bị & Nội Thất',
    'Tổ Vệ Sinh & Tiện Ích Chung',
    'Bộ Phận CSKH & Kế Toán',
    'Ban An Ninh – Trực Ca 24/7',
  ]);

  const SECURITY_HOTLINE = Object.freeze({
    department: 'Ban An Ninh – Trực Ca 24/7',
    phone: '1900 6868 (Nhánh 1)',
    directPhone: '0236 3888 911',
    sla: 'Túc trực 100% — có mặt sau 3–5 phút',
  });

  // Quy tắc điều phối tự động tức thì cho các sự cố khẩn cấp (không cần chờ Manager duyệt)
  const AUTO_DISPATCH_RULES = Object.freeze({
    'An ninh & Trật tự công cộng': Object.freeze({
      assignedStaff: 'Ban An Ninh – Trực Ca 24/7',
      priority: 'Urgent',
    }),
  });

  const DEMO_CUSTOMERS = Object.freeze([
    { room: 'P.302', name: 'Lê Hoàng Nam' },
    { room: 'P.105', name: 'Phạm Thu Trang' },
    { room: 'P.408', name: 'Hoàng Minh Tuấn' },
    { room: 'P.204', name: 'Đặng Mai Lan' },
    { room: 'P.501', name: 'Võ Quốc Anh' },
  ]);

  const LIMITS = Object.freeze({
    ROOM_MIN_LEN: 2,
    ROOM_MAX_LEN: 30,
    SENDER_MIN_LEN: 2,
    SENDER_MAX_LEN: 100,
    TITLE_MIN_LEN: 5,
    TITLE_MAX_LEN: 200,
    DESC_MIN_LEN: 5,
    DESC_MAX_LEN: 2000,
    MESSAGE_MIN_LEN: 1,
    MESSAGE_MAX_LEN: 1000,
    RATING_MIN: 1,
    RATING_MAX: 5,
    FEEDBACK_COMMENT_MAX_LEN: 500,
    MAX_OPEN_TICKETS_PER_ROOM: 5,
  });

  const STORAGE_KEYS = Object.freeze({
    TICKETS: 'homerent_tickets',
    CURRENT_USER: 'hr_current_user',
  });

  const FIREBASE_API = 'https://homerent-rr7-default-rtdb.firebaseio.com/tickets.json';

  const SEED_TICKETS = [
    {
      id: 101,
      room: 'P.302',
      sender: 'Lê Hoàng Nam',
      category: 'Sự cố Điện / Nước',
      title: 'Vòi sen phòng tắm bị rò rỉ nước',
      desc: 'Vòi sen rò ở chân van từ tối qua làm ướt sàn nhà vệ sinh.',
      priority: 'Normal',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedStaff: 'Tổ Kỹ Thuật & Hạ Tầng',
      scheduledTime: '2026-10-10T14:00',
      createdAt: '2026-10-10T08:30:00.000Z',
      updatedAt: '2026-10-10T09:00:00.000Z',
      unreadManager: 0,
      unreadCustomer: 1,
      feedback: null,
      chats: [
        {
          sender: 'renter',
          name: 'Khách (P.302)',
          text: 'Vòi sen rò chân van từ tối qua, nhờ anh kỹ thuật ghé xem giúp ạ.',
          timestamp: '2026-10-10T08:31:00.000Z',
        },
        {
          sender: 'manager',
          name: 'Kỹ thuật (Tổ Kỹ Thuật & Hạ Tầng)',
          text: 'Chào bạn Nam, 14h chiều nay tổ kỹ thuật bên mình sẽ sang thay ron cao su nhé.',
          timestamp: '2026-10-10T09:00:00.000Z',
        },
      ],
    },
    {
      id: 102,
      room: 'P.105',
      sender: 'Phạm Thu Trang',
      category: 'Hỏng hóc thiết bị căn hộ',
      title: 'Máy lạnh phòng ngủ không làm mát',
      desc: 'Bật 16 độ cả tiếng nhưng chỉ có gió thoảng, nhờ thợ kiểm tra bảo dưỡng gas.',
      priority: 'Normal',
      status: TICKET_STATUS.RESOLVED,
      assignedStaff: 'Tổ Thiết Bị & Nội Thất',
      scheduledTime: '2026-10-09T15:00',
      createdAt: '2026-10-09T14:15:00.000Z',
      updatedAt: '2026-10-09T16:30:00.000Z',
      unreadManager: 0,
      unreadCustomer: 0,
      feedback: {
        rating: 5,
        comment: 'Nhân viên hỗ trợ nhiệt tình, xử lý ngay trong buổi chiều.',
        createdAt: '2026-10-09T17:00:00.000Z',
      },
      chats: [
        {
          sender: 'renter',
          name: 'Khách (P.105)',
          text: 'Máy lạnh phòng 105 bật mãi không mát ạ.',
          timestamp: '2026-10-09T14:20:00.000Z',
        },
        {
          sender: 'manager',
          name: 'Kỹ thuật (Tổ Thiết Bị & Nội Thất)',
          text: 'Kỹ thuật đã nạp gas R32 và vệ sinh lưới lọc hoàn tất rồi bạn nhé.',
          timestamp: '2026-10-09T16:30:00.000Z',
        },
      ],
    },
    {
      id: 103,
      room: 'P.408',
      sender: 'Hoàng Minh Tuấn',
      category: 'Cơ sở hạ tầng & Tiện ích',
      title: 'Khóa cửa thông minh báo pin yếu và kẹt chốt',
      desc: 'Khóa cửa phát tiếng kêu bíp liên tục và mở bằng mã số rất khó khăn.',
      priority: 'Normal',
      status: TICKET_STATUS.PENDING,
      assignedStaff: null,
      scheduledTime: null,
      createdAt: '2026-10-11T09:10:00.000Z',
      updatedAt: '2026-10-11T09:10:00.000Z',
      unreadManager: 1,
      unreadCustomer: 0,
      feedback: null,
      chats: [
        {
          sender: 'renter',
          name: 'Khách (P.408)',
          text: 'Khóa cửa kêu tít tít từ sáng, nhờ BQL cho bộ phận kỹ thuật đổi pin giúp mình.',
          timestamp: '2026-10-11T09:10:00.000Z',
        },
      ],
    },
    {
      id: 104,
      room: 'P.204',
      sender: 'Đặng Mai Lan',
      category: 'Hợp đồng, Phí dịch vụ & Tiền cọc',
      title: 'Sai lệch chỉ số tiền điện nước tháng 09/2026',
      desc: 'Phòng mình đi công tác 2 tuần nhưng số điện lại tăng gấp đôi so với tháng trước.',
      priority: 'Normal',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedStaff: 'Bộ Phận CSKH & Kế Toán',
      scheduledTime: null,
      createdAt: '2026-10-10T11:20:00.000Z',
      updatedAt: '2026-10-10T11:45:00.000Z',
      unreadManager: 0,
      unreadCustomer: 1,
      feedback: null,
      chats: [
        {
          sender: 'renter',
          name: 'Khách (P.204)',
          text: 'Nhờ ban quản lý kiểm tra lại đồng hồ cơ giúp mình nhé.',
          timestamp: '2026-10-10T11:25:00.000Z',
        },
        {
          sender: 'manager',
          name: 'BQL (Bộ Phận CSKH & Kế Toán)',
          text: 'Chào chị Lan, bộ phận kế toán đang rà soát lại ảnh chụp công tơ đầu tháng và sẽ báo lại ngay.',
          timestamp: '2026-10-10T11:45:00.000Z',
        },
      ],
    },
    {
      id: 105,
      room: 'P.501',
      sender: 'Võ Quốc Anh',
      category: 'An ninh & Trật tự công cộng',
      title: 'Phòng bên cạnh mở nhạc to quá giờ quy định',
      desc: 'Căn phòng bên cạnh mở nhạc to và ồn ào lúc 23h30 làm ảnh hưởng giấc ngủ.',
      priority: 'Urgent',
      status: TICKET_STATUS.IN_PROGRESS,
      assignedStaff: 'Ban An Ninh – Trực Ca 24/7',
      scheduledTime: null,
      createdAt: '2026-10-11T00:15:00.000Z',
      updatedAt: '2026-10-11T00:15:00.000Z',
      unreadManager: 1,
      unreadCustomer: 1,
      feedback: null,
      chats: [
        {
          sender: 'renter',
          name: 'Khách (P.501)',
          text: 'Nhờ bảo vệ trực ca nhắc nhở phòng bên cạnh giữ trật tự chung giúp mình với ạ.',
          timestamp: '2026-10-11T00:15:00.000Z',
        },
        {
          sender: 'manager',
          name: 'Hệ thống Phản Ứng Nhanh 24/7',
          text: '[PHẢN ỨNG NHANH 24/7]: Yêu cầu khẩn cấp đã được chuyển thẳng tới Ban An Ninh – Trực Ca 24/7 (không cần chờ Quản lý duyệt). Nhân viên trực ca đang di chuyển lên xử lý ngay! Hotline: 1900 6868 (Nhánh 1).',
          timestamp: '2026-10-11T00:15:00.000Z',
        },
      ],
    },
  ];

  function cloneSeedTickets() {
    return JSON.parse(JSON.stringify(SEED_TICKETS));
  }

  return {
    TICKET_STATUS,
    VALID_STATUSES,
    VALID_TRANSITIONS,
    STATUS_LABELS,
    CATEGORIES,
    STAFF_LIST,
    SECURITY_HOTLINE,
    AUTO_DISPATCH_RULES,
    DEMO_CUSTOMERS,
    LIMITS,
    STORAGE_KEYS,
    FIREBASE_API,
    SEED_TICKETS,
    cloneSeedTickets,
  };
}));
