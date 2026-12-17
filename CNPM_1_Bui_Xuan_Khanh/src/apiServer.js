'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const constants = require('./constants');
const ticketService = require('./ticketService');
const filterService = require('./filterService');
const dashboardService = require('./dashboardService');
const { normalizeTicket } = require('./syncService');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.sql': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const ALLOWED_STATIC_FILES = new Set([
  'index.html',
  'customer.html',
  'staff.html',
  'manager.html',
  'admin.html',
]);

function isAllowedPublicPath(rawUrl, relativePath) {
  const decoded = decodeURIComponent(String(rawUrl || '')).toLowerCase();
  if (decoded.includes('..') || decoded.includes('\\')) return false;
  const clean = relativePath.replace(/\\/g, '/');
  if (ALLOWED_STATIC_FILES.has(clean)) return true;
  if (/^src\/[a-zA-Z0-9_-]+\.js$/.test(clean) && clean !== 'src/apiServer.js' && clean !== 'src/index.js') {
    return true;
  }
  if (/^docs\/images\/[^/]+\.(png|jpg|jpeg|svg|ico)$/i.test(clean)) return true;
  return false;
}

/**
 * File-backed JSON repository for the Node.js REST API Backend.
 */
function createFileRepository(dataFile) {
  function ensureDir() {
    const dir = path.dirname(dataFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  function readTickets() {
    try {
      if (!fs.existsSync(dataFile)) {
        const seeded = constants.cloneSeedTickets();
        writeTickets(seeded);
        return seeded;
      }
      const raw = fs.readFileSync(dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeTicket).filter(Boolean);
      }
    } catch (_err) {
      // Fallback to clean seed data if JSON file is corrupted
    }
    const fallback = constants.cloneSeedTickets();
    writeTickets(fallback);
    return fallback;
  }

  function writeTickets(tickets) {
    ensureDir();
    fs.writeFileSync(dataFile, JSON.stringify(tickets, null, 2), 'utf8');
  }

  function resetTickets() {
    const seeded = constants.cloneSeedTickets();
    writeTickets(seeded);
    return seeded;
  }

  return { readTickets, writeTickets, resetTickets };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function parseJsonBody(req, maxBytes) {
  const limit = maxBytes || 1024 * 1024;
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Payload quá lớn.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_err) {
        reject(Object.assign(new Error('Dữ liệu JSON không hợp lệ.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Creates the combined RESTful API + Static Frontend HTTP server for HomeRent Module RR7.
 * @param {{ rootDir?: string, dataFile?: string }} [options]
 */
function createAppServer(options) {
  const opts = options || {};
  const rootDir = path.resolve(opts.rootDir || path.join(__dirname, '..'));
  const dataFile = path.resolve(opts.dataFile || path.join(rootDir, 'data', 'tickets.json'));
  const repo = createFileRepository(dataFile);

  async function handleApi(req, res, urlObj) {
    const method = req.method.toUpperCase();
    const pathname = urlObj.pathname;

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', module: 'RR7', version: '2.1.0' });
    }

    if (method === 'GET' && pathname === '/api/dashboard/metrics') {
      const tickets = repo.readTickets();
      return sendJson(res, 200, { metrics: dashboardService.calculateDashboardMetrics(tickets) });
    }

    if (pathname === '/api/tickets/reset' && method === 'POST') {
      const tickets = repo.resetTickets();
      return sendJson(res, 200, { tickets });
    }

    if (pathname === '/api/tickets') {
      if (method === 'GET') {
        const all = repo.readTickets();
        const params = urlObj.searchParams;
        const hasFilters =
          params.has('keyword') ||
          params.has('category') ||
          params.has('status') ||
          params.has('room') ||
          params.has('assignedStaff');

        let result = hasFilters
          ? filterService.filterTickets(all, {
              keyword: params.get('keyword') || '',
              category: params.get('category') || 'all',
              status: params.get('status') || 'all',
              room: params.get('room') || '',
              assignedStaff: params.get('assignedStaff') || 'all',
            })
          : all;

        if (params.get('sort')) {
          result = filterService.sortTickets(result, params.get('sort'));
        }

        // Support raw array mode for syncService compatibility (?format=raw)
        if (params.get('format') === 'raw') {
          return sendJson(res, 200, result);
        }
        return sendJson(res, 200, {
          tickets: result,
          metrics: dashboardService.calculateDashboardMetrics(all),
        });
      }

      if (method === 'POST') {
        const body = await parseJsonBody(req);
        const result = ticketService.createTicket(repo.readTickets(), body);
        if (!result.success) {
          const isConflict = Boolean(result.errors && (result.errors.duplicate || result.errors.limit));
          return sendJson(res, isConflict ? 409 : 400, {
            error: result.error || 'Dữ liệu tạo phiếu không hợp lệ.',
            errors: result.errors,
          });
        }
        repo.writeTickets(result.tickets);
        return sendJson(res, 201, { ticket: result.ticket });
      }

      if (method === 'PUT') {
        const body = await parseJsonBody(req);
        const list = Array.isArray(body) ? body : body && Array.isArray(body.tickets) ? body.tickets : null;
        if (!list) {
          return sendJson(res, 400, { error: 'Payload đồng bộ phải là một mảng tickets hợp lệ.' });
        }
        const normalized = list.map(normalizeTicket).filter(Boolean);
        repo.writeTickets(normalized);
        return sendJson(res, 200, { synced: true, count: normalized.length });
      }

      return sendJson(res, 405, { error: 'Method Not Allowed' });
    }

    // Match /api/tickets/:id or /api/tickets/:id/:action
    const match = pathname.match(/^\/api\/tickets\/(\d+)(?:\/([a-z]+))?$/);
    if (!match) {
      return sendJson(res, 404, { error: 'API endpoint không tồn tại.' });
    }

    const ticketId = Number(match[1]);
    const action = match[2] || null;
    const tickets = repo.readTickets();

    if (!action) {
      if (method === 'GET') {
        const found = ticketService.getTicketById(tickets, ticketId);
        if (!found) return sendJson(res, 404, { error: `Không tìm thấy phiếu #TK${ticketId}.` });
        return sendJson(res, 200, { ticket: found });
      }
      if (method === 'PATCH') {
        const body = await parseJsonBody(req);
        const r = ticketService.adminUpdateTicket(tickets, ticketId, body);
        if (!r.success) {
          const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
          return sendJson(res, code, { error: r.error });
        }
        repo.writeTickets(r.tickets);
        return sendJson(res, 200, { ticket: r.ticket });
      }
      if (method === 'DELETE') {
        const r = ticketService.deleteTicket(tickets, ticketId);
        if (!r.success) return sendJson(res, 404, { error: r.error });
        repo.writeTickets(r.tickets);
        return sendJson(res, 200, { deletedId: r.deletedId });
      }
      return sendJson(res, 405, { error: 'Method Not Allowed' });
    }

    if (action === 'assign' && method === 'PUT') {
      const body = await parseJsonBody(req);
      const r = ticketService.assignStaff(tickets, ticketId, body.staffName);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 200, { ticket: r.ticket });
    }

    if (action === 'schedule' && method === 'PUT') {
      const body = await parseJsonBody(req);
      const r = ticketService.scheduleTicket(tickets, ticketId, body.scheduledTime);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 200, { ticket: r.ticket });
    }

    if (action === 'status' && method === 'PUT') {
      const body = await parseJsonBody(req);
      const r = ticketService.updateTicketStatus(tickets, ticketId, body.status, {
        isAdmin: Boolean(body.isAdmin),
        actorName: body.actorName,
      });
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 200, { ticket: r.ticket });
    }

    if (action === 'close' && method === 'PUT') {
      const body = await parseJsonBody(req);
      const r = ticketService.closeTicket(tickets, ticketId, body.actorName);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 200, { ticket: r.ticket });
    }

    if (action === 'messages' && method === 'POST') {
      const body = await parseJsonBody(req);
      const r = ticketService.addChatMessage(tickets, ticketId, body);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 201, { message: r.message, ticket: r.ticket });
    }

    if (action === 'read' && method === 'PUT') {
      const body = await parseJsonBody(req);
      const r = ticketService.markTicketAsRead(tickets, ticketId, body.viewerRole);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 200, { ticket: r.ticket });
    }

    if (action === 'feedback' && method === 'POST') {
      const body = await parseJsonBody(req);
      const r = ticketService.submitFeedback(tickets, ticketId, body);
      if (!r.success) {
        const code = r.error && r.error.includes('Không tìm thấy') ? 404 : 400;
        return sendJson(res, code, { error: r.error });
      }
      repo.writeTickets(r.tickets);
      return sendJson(res, 201, { feedback: r.feedback, ticket: r.ticket });
    }

    return sendJson(res, 404, { error: 'Hành động API không được hỗ trợ.' });
  }

  function handleStatic(req, res, pathname) {
    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const normalizedRel = path.normalize(relativePath);

    if (!isAllowedPublicPath(req.url, normalizedRel)) {
      const hasTraversalOrSensitive =
        String(req.url || '').includes('..') ||
        /^(data|\.git|\.github|node_modules|coverage|tests|package\.json|server\.js|jest\.config\.js|src\/apiServer\.js)/i.test(
          normalizedRel.replace(/\\/g, '/')
        );
      res.writeHead(hasTraversalOrSensitive ? 403 : 404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(hasTraversalOrSensitive ? '403 Forbidden' : '404 Not Found');
      return;
    }

    const filePath = path.resolve(rootDir, normalizedRel);
    try {
      const content = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(content);
    } catch (err) {
      const status = err && err.code === 'ENOENT' ? 404 : 500;
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(status === 404 ? '404 Not Found' : '500 Internal Server Error');
    }
  }

  async function handleRequest(req, res) {
    try {
      const urlObj = new URL(req.url || '/', 'http://localhost');
      if (urlObj.pathname.startsWith('/api/')) {
        await handleApi(req, res, urlObj);
      } else {
        handleStatic(req, res, urlObj.pathname);
      }
    } catch (err) {
      const code = err && err.statusCode ? err.statusCode : 500;
      sendJson(res, code, { error: err && err.message ? err.message : 'Internal Server Error' });
    }
  }

  const server = http.createServer(handleRequest);
  server.handleRequest = handleRequest;
  server.repo = repo;
  return server;
}

module.exports = {
  createAppServer,
  createFileRepository,
};
