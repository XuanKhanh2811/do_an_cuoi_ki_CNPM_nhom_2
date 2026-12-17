(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const sanitizer = require('./sanitizer');
    module.exports = factory(sanitizer);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.authService = factory(root.HomeRent.sanitizer);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (sanitizer) {
  'use strict';

  const { sanitizeText } = sanitizer;

  const SESSION_KEY = 'homerent_rr7_session';

  const ROLES = Object.freeze({
    CUSTOMER: 'Customer',
    STAFF: 'Staff',
    MANAGER: 'Manager',
    ADMIN: 'Admin',
  });

  /**
   * Mock accounts simulating Module RR1 (Phân quyền) for standalone RR7 execution & demo.
   * When integrated with RR1, this stub is replaced by RR1 JWT/Session verification.
   */
  const DEMO_ACCOUNTS = Object.freeze([
    Object.freeze({
      username: 'customer',
      password: '123456',
      role: ROLES.CUSTOMER,
      fullName: 'Lê Hoàng Nam',
      room: 'P.302',
      homePage: 'customer.html',
    }),
    Object.freeze({
      username: 'staff',
      password: '123456',
      role: ROLES.STAFF,
      fullName: 'Tổ Kỹ Thuật & Hạ Tầng',
      room: null,
      homePage: 'staff.html',
    }),
    Object.freeze({
      username: 'manager',
      password: '123456',
      role: ROLES.MANAGER,
      fullName: 'Trần Văn Quản Lý',
      room: null,
      homePage: 'manager.html',
    }),
    Object.freeze({
      username: 'admin',
      password: '123456',
      role: ROLES.ADMIN,
      fullName: 'Ban Quản Trị Hệ Thống',
      room: null,
      homePage: 'admin.html',
    }),
  ]);

  const PAGE_PERMISSIONS = Object.freeze({
    'customer.html': Object.freeze([ROLES.CUSTOMER]),
    'staff.html': Object.freeze([ROLES.STAFF]),
    'manager.html': Object.freeze([ROLES.MANAGER, ROLES.ADMIN]),
    'admin.html': Object.freeze([ROLES.ADMIN]),
  });

  const ACTION_PERMISSIONS = Object.freeze({
    createTicket: Object.freeze([ROLES.CUSTOMER]),
    submitFeedback: Object.freeze([ROLES.CUSTOMER]),
    assignStaff: Object.freeze([ROLES.MANAGER, ROLES.ADMIN]),
    scheduleTicket: Object.freeze([ROLES.STAFF]),
    updateStatus: Object.freeze([ROLES.STAFF, ROLES.ADMIN]),
    closeTicket: Object.freeze([ROLES.MANAGER, ROLES.ADMIN]),
    adminOverride: Object.freeze([ROLES.ADMIN]),
    deleteTicket: Object.freeze([ROLES.ADMIN]),
    resetDemo: Object.freeze([ROLES.ADMIN]),
    chat: Object.freeze([ROLES.CUSTOMER, ROLES.STAFF, ROLES.MANAGER, ROLES.ADMIN]),
  });

  function toPublicUser(acc) {
    return {
      username: acc.username,
      role: acc.role,
      fullName: acc.fullName,
      room: acc.room,
      homePage: acc.homePage,
    };
  }

  /**
   * Authenticates username + password against RR1 mock accounts.
   * @param {string} username
   * @param {string} password
   */
  function authenticate(username, password) {
    const cleanUser = sanitizeText(username).toLowerCase();
    const cleanPass = String(password === null || password === undefined ? '' : password);

    if (!cleanUser) {
      return { success: false, error: 'Vui lòng nhập tên đăng nhập.' };
    }
    if (!cleanPass) {
      return { success: false, error: 'Vui lòng nhập mật khẩu.' };
    }

    const matched = DEMO_ACCOUNTS.find(
      (a) => a.username === cleanUser && a.password === cleanPass
    );
    if (!matched) {
      return { success: false, error: 'Sai tên đăng nhập hoặc mật khẩu (tài khoản mẫu: customer/staff/manager/admin, mật khẩu: 123456).' };
    }

    return { success: true, user: toPublicUser(matched) };
  }

  /**
   * Checks whether a session user is allowed to open a specific role page.
   * @param {object|null} user
   * @param {string} pageName
   */
  function canAccessPage(user, pageName) {
    const allowedRoles = PAGE_PERMISSIONS[pageName];
    if (!allowedRoles) {
      return { allowed: false, code: 'UNKNOWN_PAGE', reason: 'Trang không tồn tại trong hệ thống phân quyền.' };
    }
    if (!user || !user.role) {
      return { allowed: false, code: 'UNAUTHENTICATED', reason: 'Vui lòng đăng nhập để truy cập chức năng này.' };
    }
    if (!allowedRoles.includes(user.role)) {
      return {
        allowed: false,
        code: 'FORBIDDEN',
        reason: `Tài khoản vai trò "${user.role}" không có quyền truy cập trang ${pageName}.`,
      };
    }
    return { allowed: true, code: 'OK' };
  }

  /**
   * Checks whether a given role has RBAC permission for an API/business action.
   * @param {string} role
   * @param {string} action
   * @returns {boolean}
   */
  function canPerformAction(role, action) {
    const allowed = ACTION_PERMISSIONS[action];
    if (!allowed || !role) return false;
    return allowed.includes(role);
  }

  /**
   * Creates a per-tab session auth manager (defaults to sessionStorage so multiple tabs
   * can demo different roles side-by-side while still blocking unauthorized URL access per tab).
   * @param {{ getItem: Function, setItem: Function, removeItem?: Function }} [storage]
   */
  function createAuthManager(storage) {
    const store = storage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);

    function getSession() {
      if (!store) return null;
      try {
        const raw = store.getItem(SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username && parsed.role) {
          return parsed;
        }
      } catch (_err) {
        // Ignore corrupted session JSON
      }
      return null;
    }

    function saveSession(user) {
      if (!store) return false;
      try {
        store.setItem(SESSION_KEY, JSON.stringify(user));
        return true;
      } catch (_err) {
        return false;
      }
    }

    function login(username, password) {
      const res = authenticate(username, password);
      if (!res.success) return res;
      saveSession(res.user);
      return res;
    }

    function quickLogin(usernameOrRole) {
      const key = sanitizeText(usernameOrRole).toLowerCase();
      const matched = DEMO_ACCOUNTS.find(
        (a) => a.username === key || a.role.toLowerCase() === key
      );
      if (!matched) {
        return { success: false, error: 'Vai trò demo không hợp lệ.' };
      }
      const user = toPublicUser(matched);
      saveSession(user);
      return { success: true, user };
    }

    function logout() {
      if (!store) return;
      try {
        if (typeof store.removeItem === 'function') {
          store.removeItem(SESSION_KEY);
        } else {
          store.setItem(SESSION_KEY, '');
        }
      } catch (_err) {
        // Ignore storage error
      }
    }

    function checkPageAccess(pageName) {
      const user = getSession();
      return { ...canAccessPage(user, pageName), user };
    }

    return {
      getSession,
      login,
      quickLogin,
      logout,
      checkPageAccess,
    };
  }

  return {
    SESSION_KEY,
    ROLES,
    DEMO_ACCOUNTS,
    PAGE_PERMISSIONS,
    ACTION_PERMISSIONS,
    authenticate,
    canAccessPage,
    canPerformAction,
    createAuthManager,
  };
}));
