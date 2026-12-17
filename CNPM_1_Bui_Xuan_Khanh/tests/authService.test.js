'use strict';

const {
  SESSION_KEY,
  ROLES,
  authenticate,
  canAccessPage,
  canPerformAction,
  createAuthManager,
} = require('../src/authService');

function createMockSessionStorage() {
  const map = new Map();
  return {
    getItem: jest.fn((k) => (map.has(k) ? map.get(k) : null)),
    setItem: jest.fn((k, v) => map.set(k, String(v))),
    removeItem: jest.fn((k) => map.delete(k)),
    _map: map,
  };
}

describe('Module: authService (Mock Auth Stub cho RR1 & Bảo vệ phân quyền RBAC)', () => {
  describe('authenticate()', () => {
    test.each([
      ['customer', '123456', ROLES.CUSTOMER, 'customer.html'],
      ['staff', '123456', ROLES.STAFF, 'staff.html'],
      ['manager', '123456', ROLES.MANAGER, 'manager.html'],
      ['admin', '123456', ROLES.ADMIN, 'admin.html'],
      ['  ADMIN  ', '123456', ROLES.ADMIN, 'admin.html'],
    ])('UT-AUTH-01: Đăng nhập hợp lệ tài khoản %s -> vai trò %s (%s)', (u, p, expectedRole, home) => {
      const res = authenticate(u, p);
      expect(res.success).toBe(true);
      expect(res.user.role).toBe(expectedRole);
      expect(res.user.homePage).toBe(home);
      expect(res.user.password).toBeUndefined(); // Không lộ mật khẩu trong session object
    });

    test('UT-AUTH-02: Từ chối khi bỏ trống username/password hoặc sai thông tin đăng nhập', () => {
      expect(authenticate('', '123456').success).toBe(false);
      expect(authenticate('   ', '123456').success).toBe(false);
      expect(authenticate('admin', '').success).toBe(false);
      expect(authenticate('admin', null).success).toBe(false);
      expect(authenticate('admin', 'sai-mat-khau').success).toBe(false);
      expect(authenticate('hacker', '123456').success).toBe(false);
    });
  });

  describe('canAccessPage() - Ma trận bảo vệ URL theo vai trò (Role Guard)', () => {
    test.each([
      [ROLES.CUSTOMER, 'customer.html', true, 'OK'],
      [ROLES.CUSTOMER, 'staff.html', false, 'FORBIDDEN'],
      [ROLES.CUSTOMER, 'manager.html', false, 'FORBIDDEN'],
      [ROLES.CUSTOMER, 'admin.html', false, 'FORBIDDEN'],
      [ROLES.STAFF, 'staff.html', true, 'OK'],
      [ROLES.STAFF, 'admin.html', false, 'FORBIDDEN'],
      [ROLES.MANAGER, 'manager.html', true, 'OK'],
      [ROLES.MANAGER, 'admin.html', false, 'FORBIDDEN'],
      [ROLES.ADMIN, 'admin.html', true, 'OK'],
      [ROLES.ADMIN, 'manager.html', true, 'OK'],
      [ROLES.ADMIN, 'customer.html', false, 'FORBIDDEN'],
    ])('UT-AUTH-03: Vai trò %s truy cập %s => allowed=%s (%s)', (role, page, allowed, code) => {
      const res = canAccessPage({ role }, page);
      expect(res.allowed).toBe(allowed);
      expect(res.code).toBe(code);
    });

    test('UT-AUTH-04: Chặn truy cập khi chưa đăng nhập (UNAUTHENTICATED) hoặc trang lạ (UNKNOWN_PAGE)', () => {
      expect(canAccessPage(null, 'admin.html')).toMatchObject({ allowed: false, code: 'UNAUTHENTICATED' });
      expect(canAccessPage({}, 'customer.html')).toMatchObject({ allowed: false, code: 'UNAUTHENTICATED' });
      expect(canAccessPage({ role: ROLES.ADMIN }, 'secret.html')).toMatchObject({ allowed: false, code: 'UNKNOWN_PAGE' });
    });
  });

  describe('canPerformAction() - Ma trận RBAC nghiệp vụ', () => {
    test('UT-AUTH-05: Kiểm chứng đúng quyền thực thi từng hành động cho 4 vai trò', () => {
      expect(canPerformAction(ROLES.CUSTOMER, 'createTicket')).toBe(true);
      expect(canPerformAction(ROLES.CUSTOMER, 'submitFeedback')).toBe(true);
      expect(canPerformAction(ROLES.CUSTOMER, 'deleteTicket')).toBe(false);

      expect(canPerformAction(ROLES.STAFF, 'scheduleTicket')).toBe(true);
      expect(canPerformAction(ROLES.STAFF, 'updateStatus')).toBe(true);
      expect(canPerformAction(ROLES.STAFF, 'assignStaff')).toBe(false);

      expect(canPerformAction(ROLES.MANAGER, 'assignStaff')).toBe(true);
      expect(canPerformAction(ROLES.MANAGER, 'closeTicket')).toBe(true);
      expect(canPerformAction(ROLES.MANAGER, 'resetDemo')).toBe(false);

      expect(canPerformAction(ROLES.ADMIN, 'adminOverride')).toBe(true);
      expect(canPerformAction(ROLES.ADMIN, 'deleteTicket')).toBe(true);
      expect(canPerformAction(ROLES.ADMIN, 'resetDemo')).toBe(true);

      expect(canPerformAction(null, 'chat')).toBe(false);
      expect(canPerformAction(ROLES.ADMIN, 'unknownAction')).toBe(false);
    });
  });

  describe('createAuthManager() - Quản lý phiên sessionStorage theo tab', () => {
    test('UT-AUTH-06: Login, kiểm tra quyền trang, QuickLogin và Logout hoạt động chính xác', () => {
      const storage = createMockSessionStorage();
      const auth = createAuthManager(storage);

      expect(auth.getSession()).toBeNull();
      expect(auth.checkPageAccess('admin.html').code).toBe('UNAUTHENTICATED');

      expect(auth.login('customer', 'wrong').success).toBe(false);
      expect(auth.login('customer', '123456').success).toBe(true);
      expect(storage.setItem).toHaveBeenCalledWith(SESSION_KEY, expect.any(String));

      expect(auth.checkPageAccess('customer.html').allowed).toBe(true);
      expect(auth.checkPageAccess('admin.html').code).toBe('FORBIDDEN');

      expect(auth.quickLogin('admin').success).toBe(true);
      expect(auth.checkPageAccess('admin.html').allowed).toBe(true);
      expect(auth.quickLogin('invalid-role').success).toBe(false);

      auth.logout();
      expect(auth.getSession()).toBeNull();
    });

    test('UT-AUTH-07: Xử lý an toàn khi sessionStorage hỏng JSON hoặc bị chặn quyền đọc/ghi', () => {
      const badJsonStorage = createMockSessionStorage();
      badJsonStorage._map.set(SESSION_KEY, '{corrupt');
      const auth1 = createAuthManager(badJsonStorage);
      expect(auth1.getSession()).toBeNull();

      const throwingStorage = {
        getItem: jest.fn(() => { throw new Error('blocked'); }),
        setItem: jest.fn(() => { throw new Error('blocked'); }),
      };
      const auth2 = createAuthManager(throwingStorage);
      expect(auth2.getSession()).toBeNull();
      expect(auth2.login('admin', '123456').success).toBe(true);
      expect(() => auth2.logout()).not.toThrow();

      const fallbackLogoutStorage = { getItem: () => null, setItem: jest.fn() };
      const auth3 = createAuthManager(fallbackLogoutStorage);
      auth3.logout();
      expect(fallbackLogoutStorage.setItem).toHaveBeenCalledWith(SESSION_KEY, '');
    });
  });
});
