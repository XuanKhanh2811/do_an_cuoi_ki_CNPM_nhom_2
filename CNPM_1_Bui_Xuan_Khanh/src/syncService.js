(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const constants = require('./constants');
    module.exports = factory(constants);
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.syncService = factory(root.HomeRent.constants);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (constants) {
  'use strict';

  const { STORAGE_KEYS, FIREBASE_API, DEMO_CUSTOMERS, TICKET_STATUS, cloneSeedTickets } = constants;

  /**
   * Normalizes raw ticket objects (e.g. legacy Firebase midterm payloads) into current RR7 schema.
   * Prevents UI crash or missing fields when syncing across older cloud data.
   * @param {object} raw
   * @returns {object|null}
   */
  function normalizeTicket(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      ...raw,
      id: Number(raw.id),
      room: raw.room !== undefined && raw.room !== null ? String(raw.room) : '',
      sender: raw.sender !== undefined && raw.sender !== null ? String(raw.sender) : '',
      category: raw.category || '',
      title: raw.title || '',
      desc: raw.desc || '',
      priority: raw.priority || 'Normal',
      status: raw.status || TICKET_STATUS.PENDING,
      assignedStaff: raw.assignedStaff || null,
      scheduledTime: raw.scheduledTime !== undefined ? raw.scheduledTime : (raw.scheduled_time || null),
      unreadManager: Number(raw.unreadManager) || 0,
      unreadCustomer: Number(raw.unreadCustomer) || 0,
      feedback: raw.feedback && typeof raw.feedback === 'object' ? raw.feedback : null,
      chats: Array.isArray(raw.chats) ? raw.chats : [],
    };
  }

  function normalizeTicketList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(normalizeTicket).filter(Boolean);
  }

  /**
   * Creates a Storage + Cloud Sync controller with dependency injection
   * so storage and network calls can be deterministically unit-tested.
   *
   * @param {{
   *   storage?: { getItem: Function, setItem: Function },
   *   fetchFn?: Function|null,
   *   apiUrl?: string,
   *   onUpdate?: Function,
   *   seedIfEmpty?: boolean
   * }} [options]
   */
  /**
   * Automatically resolves the best backend sync URL:
   * - Local Node.js REST API (`/api/tickets?format=raw`) when served over http(s)://localhost or 127.0.0.1
   * - Firebase RTDB fallback when hosted statically (e.g. GitHub Pages)
   */
  function resolveDefaultApiUrl() {
    if (typeof window !== 'undefined' && window.location) {
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        return '/api/tickets?format=raw';
      }
    }
    return FIREBASE_API;
  }

  function createSyncStore(options) {
    const opts = options || {};
    const storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const fetchFn = opts.fetchFn !== undefined
      ? opts.fetchFn
      : (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    const apiUrl = opts.apiUrl || resolveDefaultApiUrl();
    const onUpdate = typeof opts.onUpdate === 'function' ? opts.onUpdate : () => {};
    const seedIfEmpty = opts.seedIfEmpty !== false;

    let isSyncing = false;

    function getRawTickets() {
      if (!storage) return null;
      try {
        return storage.getItem(STORAGE_KEYS.TICKETS);
      } catch (_err) {
        return null;
      }
    }

    function setRawTickets(jsonStr) {
      if (!storage) return false;
      try {
        storage.setItem(STORAGE_KEYS.TICKETS, jsonStr);
        return true;
      } catch (_err) {
        return false;
      }
    }

    /**
     * Loads tickets from local storage; auto-seeds demo data if empty or corrupted (Risk R-01).
     * @returns {Array}
     */
    function loadTickets() {
      const raw = getRawTickets();
      if (!raw) {
        if (!seedIfEmpty) return [];
        const seeded = cloneSeedTickets();
        setRawTickets(JSON.stringify(seeded));
        return seeded;
      }
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return normalizeTicketList(parsed);
        }
      } catch (_err) {
        // Corrupted JSON fallback
      }
      if (!seedIfEmpty) return [];
      const fallback = cloneSeedTickets();
      setRawTickets(JSON.stringify(fallback));
      return fallback;
    }

    /**
     * Saves tickets to storage and optionally pushes to Firebase Cloud.
     * @param {Array} tickets
     * @param {{ skipCloud?: boolean }} [saveOpts]
     * @returns {{ saved: boolean, error?: string }}
     */
    function saveTickets(tickets, saveOpts) {
      if (!Array.isArray(tickets)) {
        return { saved: false, error: 'Danh sách phiếu phải là một mảng hợp lệ.' };
      }
      const ok = setRawTickets(JSON.stringify(tickets));
      if (!ok) {
        return { saved: false, error: 'Không thể lưu dữ liệu vào bộ nhớ trình duyệt (Storage full hoặc bị chặn).' };
      }
      const skipCloud = Boolean(saveOpts && saveOpts.skipCloud);
      if (!skipCloud && !isSyncing && fetchFn) {
        pushToCloud(tickets);
      }
      return { saved: true };
    }

    /**
     * Pushes tickets payload to Firebase Realtime Database safely with isSyncing lock.
     * @param {Array} [ticketsArg]
     * @returns {Promise<{ pushed: boolean, skipped?: boolean, error?: string }>}
     */
    async function pushToCloud(ticketsArg) {
      if (!fetchFn) return { pushed: false, skipped: true };
      const payload = Array.isArray(ticketsArg) ? ticketsArg : loadTickets();
      isSyncing = true;
      try {
        const res = await fetchFn(apiUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res && res.ok === false) {
          return { pushed: false, error: `HTTP ${res.status}` };
        }
        return { pushed: true };
      } catch (err) {
        return { pushed: false, error: err && err.message ? err.message : 'Network error' };
      } finally {
        isSyncing = false;
      }
    }

    /**
     * Pulls latest tickets from Firebase and invokes onUpdate only when data changed.
     * Prevents infinite sync loop by guarding with isSyncing flag.
     * @returns {Promise<{ updated: boolean, skipped?: boolean, tickets?: Array, error?: string }>}
     */
    async function pullFromCloud() {
      if (isSyncing || !fetchFn) {
        return { updated: false, skipped: true };
      }
      isSyncing = true;
      try {
        const res = await fetchFn(apiUrl);
        if (res && res.ok === false) {
          return { updated: false, error: `HTTP ${res.status}` };
        }
        const cloudTickets = await res.json();
        if (!Array.isArray(cloudTickets)) {
          return { updated: false };
        }
        const normalized = normalizeTicketList(cloudTickets);
        const localStr = getRawTickets();
        const cloudStr = JSON.stringify(normalized);
        if (localStr !== cloudStr) {
          setRawTickets(cloudStr);
          onUpdate(normalized);
          return { updated: true, tickets: normalized };
        }
        return { updated: false, tickets: normalized };
      } catch (err) {
        return { updated: false, error: err && err.message ? err.message : 'Network error' };
      } finally {
        isSyncing = false;
      }
    }

    function getCurrentUser() {
      const defaultUser = { ...DEMO_CUSTOMERS[0] };
      if (!storage) return defaultUser;
      try {
        const raw = storage.getItem(STORAGE_KEYS.CURRENT_USER);
        if (!raw) return defaultUser;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.room && parsed.name) {
          return { room: String(parsed.room), name: String(parsed.name) };
        }
      } catch (_err) {
        // Ignore invalid saved user
      }
      return defaultUser;
    }

    function setCurrentUser(user) {
      if (!user || !user.room || !user.name) {
        return false;
      }
      if (!storage) return false;
      try {
        storage.setItem(
          STORAGE_KEYS.CURRENT_USER,
          JSON.stringify({ room: String(user.room).trim(), name: String(user.name).trim() })
        );
        return true;
      } catch (_err) {
        return false;
      }
    }

    /**
     * Resets both local storage and Firebase Cloud back to clean SEED_TICKETS (useful for live demo).
     * @returns {{ saved: boolean, tickets: Array }}
     */
    function resetToSeed() {
      const seeded = cloneSeedTickets();
      const res = saveTickets(seeded);
      onUpdate(seeded);
      return { saved: res.saved, tickets: seeded };
    }

    function getSyncState() {
      return { isSyncing };
    }

    return {
      loadTickets,
      saveTickets,
      pushToCloud,
      pullFromCloud,
      resetToSeed,
      getCurrentUser,
      setCurrentUser,
      getSyncState,
    };
  }

  return {
    normalizeTicket,
    createSyncStore,
  };
}));
