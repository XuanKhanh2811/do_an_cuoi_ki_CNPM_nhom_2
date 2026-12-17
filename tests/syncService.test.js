'use strict';

const { STORAGE_KEYS, SEED_TICKETS } = require('../src/constants');
const { normalizeTicket, createSyncStore } = require('../src/syncService');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: jest.fn((key) => (map.has(key) ? map.get(key) : null)),
    setItem: jest.fn((key, val) => {
      map.set(key, String(val));
    }),
    _map: map,
  };
}

describe('Module: syncService (Lưu trữ cục bộ, Đồng bộ Cloud & Chống vòng lặp vô tận)', () => {
  describe('loadTickets() - Xử lý bộ nhớ rỗng & dữ liệu lỗi (Risk R-01)', () => {
    test('UT-SYN-01: Tự động nạp SEED_TICKETS khi localStorage trống', () => {
      const storage = createMemoryStorage();
      const store = createSyncStore({ storage, fetchFn: null });

      const tickets = store.loadTickets();
      expect(tickets).toHaveLength(SEED_TICKETS.length);
      expect(storage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.TICKETS, expect.any(String));
    });

    test('UT-SYN-02: Trả về mảng rỗng khi seedIfEmpty=false', () => {
      const storage = createMemoryStorage();
      const store = createSyncStore({ storage, fetchFn: null, seedIfEmpty: false });
      expect(store.loadTickets()).toEqual([]);
    });

    test('UT-SYN-03: Khôi phục SEED_TICKETS an toàn khi JSON trong storage bị hỏng', () => {
      const storage = createMemoryStorage({ [STORAGE_KEYS.TICKETS]: '{corrupted json' });
      const store = createSyncStore({ storage, fetchFn: null });
      const tickets = store.loadTickets();
      expect(tickets).toHaveLength(SEED_TICKETS.length);
    });

    test('UT-SYN-04: Đọc đúng danh sách phiếu hợp lệ đã lưu trong storage', () => {
      const saved = [{ id: 201, title: 'Test' }];
      const storage = createMemoryStorage({ [STORAGE_KEYS.TICKETS]: JSON.stringify(saved) });
      const store = createSyncStore({ storage, fetchFn: null });
      expect(store.loadTickets()).toEqual([
        expect.objectContaining({ id: 201, title: 'Test', status: 'Pending', chats: [], feedback: null }),
      ]);
    });

    test('UT-SYN-04b: Chuẩn hóa dữ liệu cũ từ Firebase giữa kỳ (scheduled_time -> scheduledTime) và resetToSeed()', () => {
      const legacy = { id: '101', room: 'P.302', title: 'Rò nước', scheduled_time: '2026-10-10T14:00' };
      const normalized = normalizeTicket(legacy);
      expect(normalized.id).toBe(101);
      expect(normalized.scheduledTime).toBe('2026-10-10T14:00');
      expect(normalized.feedback).toBeNull();
      expect(normalized.chats).toEqual([]);
      expect(normalizeTicket(null)).toBeNull();

      const storage = createMemoryStorage({ [STORAGE_KEYS.TICKETS]: JSON.stringify([{ id: 999 }]) });
      const onUpdate = jest.fn();
      const store = createSyncStore({ storage, fetchFn: null, onUpdate });
      const resetRes = store.resetToSeed();
      expect(resetRes.saved).toBe(true);
      expect(resetRes.tickets).toHaveLength(SEED_TICKETS.length);
      expect(onUpdate).toHaveBeenCalledTimes(1);
    });
  });

  describe('saveTickets() & Exception Flow E1 (Storage đầy)', () => {
    test('UT-SYN-05: Lưu phiếu vào storage và tự động đẩy lên Firebase Cloud (PUT)', async () => {
      const storage = createMemoryStorage();
      const fetchFn = jest.fn().mockResolvedValue({ ok: true, json: async () => [] });
      const store = createSyncStore({ storage, fetchFn, apiUrl: 'https://mock.firebase/tickets.json' });

      const payload = [{ id: 301, title: 'Rò nước' }];
      const res = store.saveTickets(payload);
      expect(res.saved).toBe(true);
      expect(storage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.TICKETS, JSON.stringify(payload));
      expect(fetchFn).toHaveBeenCalledWith('https://mock.firebase/tickets.json', expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(payload),
      }));
    });

    test('UT-SYN-06: Bắt lỗi khi bộ nhớ trình duyệt đầy (QuotaExceededError - UC-01 E1)', () => {
      const storage = {
        getItem: jest.fn(() => null),
        setItem: jest.fn(() => {
          throw new Error('QuotaExceededError');
        }),
      };
      const store = createSyncStore({ storage, fetchFn: null });
      const res = store.saveTickets([{ id: 1 }]);
      expect(res.saved).toBe(false);
      expect(res.error).toContain('Không thể lưu dữ liệu');
    });

    test('UT-SYN-07: Từ chối lưu khi tham số không phải mảng & bỏ qua Cloud khi skipCloud=true', () => {
      const storage = createMemoryStorage();
      const fetchFn = jest.fn();
      const store = createSyncStore({ storage, fetchFn });

      expect(store.saveTickets('not-array').saved).toBe(false);
      expect(store.saveTickets([{ id: 1 }], { skipCloud: true }).saved).toBe(true);
      expect(fetchFn).not.toHaveBeenCalled();
    });
  });

  describe('pullFromCloud() & pushToCloud() - Đồng bộ 2 chiều & Khóa isSyncing', () => {
    test('UT-SYN-08: Cập nhật localStorage và gọi onUpdate khi dữ liệu Cloud khác máy khách', async () => {
      const storage = createMemoryStorage({ [STORAGE_KEYS.TICKETS]: JSON.stringify([{ id: 101 }]) });
      const cloudData = [{ id: 101 }, { id: 102 }];
      const fetchFn = jest.fn().mockResolvedValue({ ok: true, json: async () => cloudData });
      const onUpdate = jest.fn();

      const store = createSyncStore({ storage, fetchFn, onUpdate });
      const res = await store.pullFromCloud();

      expect(res.updated).toBe(true);
      expect(onUpdate).toHaveBeenCalledTimes(1);
      expect(onUpdate).toHaveBeenCalledWith(expect.arrayContaining([
        expect.objectContaining({ id: 101 }),
        expect.objectContaining({ id: 102 }),
      ]));
      expect(store.getSyncState().isSyncing).toBe(false);
    });

    test('UT-SYN-09: Không gọi onUpdate nếu dữ liệu Cloud giống hệt dữ liệu máy khách', async () => {
      const sameData = [normalizeTicket({ id: 101 })];
      const storage = createMemoryStorage({ [STORAGE_KEYS.TICKETS]: JSON.stringify(sameData) });
      const fetchFn = jest.fn().mockResolvedValue({ ok: true, json: async () => sameData });
      const onUpdate = jest.fn();

      const store = createSyncStore({ storage, fetchFn, onUpdate });
      const res = await store.pullFromCloud();

      expect(res.updated).toBe(false);
      expect(onUpdate).not.toHaveBeenCalled();
    });

    test('UT-SYN-10: Ngăn chặn gọi đồng bộ chồng chéo bằng cờ khóa isSyncing (chống Infinite Loop)', async () => {
      let resolveFirst;
      const fetchFn = jest.fn().mockImplementation(
        () => new Promise((resolve) => { resolveFirst = resolve; })
      );
      const storage = createMemoryStorage();
      const store = createSyncStore({ storage, fetchFn });

      const firstCall = store.pullFromCloud();
      expect(store.getSyncState().isSyncing).toBe(true);

      const secondCall = await store.pullFromCloud();
      expect(secondCall).toEqual({ updated: false, skipped: true });

      resolveFirst({ ok: true, json: async () => [{ id: 1 }] });
      await firstCall;
      expect(store.getSyncState().isSyncing).toBe(false);
    });

    test('UT-SYN-11: Xử lý lỗi mạng & lỗi HTTP 500 an toàn, không làm sập ứng dụng', async () => {
      const storage = createMemoryStorage();
      const failFetch = jest.fn().mockRejectedValue(new Error('Network down'));
      const store = createSyncStore({ storage, fetchFn: failFetch });

      const pullRes = await store.pullFromCloud();
      expect(pullRes.updated).toBe(false);
      expect(pullRes.error).toBe('Network down');

      const pushRes = await store.pushToCloud([{ id: 1 }]);
      expect(pushRes.pushed).toBe(false);
      expect(pushRes.error).toBe('Network down');

      const httpErrFetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
      const store2 = createSyncStore({ storage, fetchFn: httpErrFetch });
      expect((await store2.pullFromCloud()).error).toBe('HTTP 500');
      expect((await store2.pushToCloud([{ id: 1 }])).error).toBe('HTTP 500');
    });
  });

  describe('getCurrentUser() & setCurrentUser()', () => {
    test('UT-SYN-12: Lưu và đọc danh tính cư dân hiện tại, fallback mặc định nếu rỗng/lỗi', () => {
      const storage = createMemoryStorage();
      const store = createSyncStore({ storage, fetchFn: null });

      expect(store.getCurrentUser().room).toBe('P.302');
      expect(store.setCurrentUser({ room: ' P.501 ', name: ' Võ Quốc Anh ' })).toBe(true);
      expect(store.getCurrentUser()).toEqual({ room: 'P.501', name: 'Võ Quốc Anh' });

      expect(store.setCurrentUser({ room: '', name: 'Test' })).toBe(false);
      expect(store.setCurrentUser(null)).toBe(false);
    });

    test('UT-SYN-13: Xử lý an toàn khi storage ném ngoại lệ đọc/ghi hoặc dữ liệu user hỏng', async () => {
      const brokenStorage = {
        getItem: jest.fn(() => {
          throw new Error('Read denied');
        }),
        setItem: jest.fn(() => {
          throw new Error('Write denied');
        }),
      };
      const store = createSyncStore({ storage: brokenStorage, fetchFn: null });
      expect(store.loadTickets()).toHaveLength(SEED_TICKETS.length);
      expect(store.getCurrentUser().room).toBe('P.302');
      expect(store.setCurrentUser({ room: 'P.101', name: 'An' })).toBe(false);
      expect(await store.pushToCloud([{ id: 1 }])).toEqual({ pushed: false, skipped: true });
      expect(await store.pullFromCloud()).toEqual({ updated: false, skipped: true });

      const badUserStorage = createMemoryStorage({ [STORAGE_KEYS.CURRENT_USER]: '{bad json' });
      const store2 = createSyncStore({ storage: badUserStorage, fetchFn: null });
      expect(store2.getCurrentUser().room).toBe('P.302');

      const nonArrayCloudFetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ unexpected: true }) });
      const store3 = createSyncStore({ storage: createMemoryStorage(), fetchFn: nonArrayCloudFetch });
      expect(await store3.pullFromCloud()).toEqual({ updated: false });
    });
  });
});
