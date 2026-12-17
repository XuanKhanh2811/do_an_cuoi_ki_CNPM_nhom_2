'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');

const { createAppServer } = require('../src/apiServer');
const { CATEGORIES, STAFF_LIST, TICKET_STATUS } = require('../src/constants');

/**
 * In-memory HTTP test client (tương tự Flask app.test_client()),
 * gọi trực tiếp server.handleRequest(req, res) mà không phụ thuộc cổng TCP hay firewall.
 */
function invokeApp(server, method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : '';
    const req = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : []);
    req.method = method;
    req.url = urlPath;
    req.headers = payload
      ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(payload)) }
      : {};

    let statusCode = 200;
    let headers = {};
    const chunks = [];

    const res = {
      writeHead(code, hdrs) {
        statusCode = code;
        headers = hdrs || {};
      },
      end(chunk) {
        if (chunk !== undefined) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = JSON.parse(raw);
        } catch (_err) {
          // Non-JSON static or text response
        }
        resolve({ status: statusCode, headers, raw, json });
      },
    };

    Promise.resolve(server.handleRequest(req, res)).catch(reject);
  });
}

describe('Integration Test: RESTful API Backend (src/apiServer.js)', () => {
  let server;
  let tmpDir;
  let dataFile;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homerent-rr7-api-'));
    dataFile = path.join(tmpDir, 'tickets.json');
    server = createAppServer({
      rootDir: path.resolve(__dirname, '..'),
      dataFile,
    });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('IT-API-01: GET /api/health & GET /api/dashboard/metrics trả về 200 hợp lệ', async () => {
    const health = await invokeApp(server, 'GET', '/api/health');
    expect(health.status).toBe(200);
    expect(health.json.status).toBe('ok');
    expect(health.json.module).toBe('RR7');

    const metrics = await invokeApp(server, 'GET', '/api/dashboard/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.json.metrics.total).toBe(5);
  });

  test('IT-API-02: GET /api/tickets hỗ trợ lọc đa tiêu chí, sắp xếp, format=raw và tự phục hồi JSON hỏng', async () => {
    const all = await invokeApp(server, 'GET', '/api/tickets');
    expect(all.status).toBe(200);
    expect(all.json.tickets).toHaveLength(5);

    const filtered = await invokeApp(
      server,
      'GET',
      `/api/tickets?room=P.302&status=${TICKET_STATUS.IN_PROGRESS}&sort=id_asc`
    );
    expect(filtered.status).toBe(200);
    expect(filtered.json.tickets).toHaveLength(1);
    expect(filtered.json.tickets[0].id).toBe(101);

    const raw = await invokeApp(server, 'GET', '/api/tickets?format=raw');
    expect(raw.status).toBe(200);
    expect(Array.isArray(raw.json)).toBe(true);

    // Giả lập file JSON lưu trữ bị hỏng -> tự khôi phục 5 phiếu mẫu
    fs.writeFileSync(dataFile, '{corrupted', 'utf8');
    const recovered = await invokeApp(server, 'GET', '/api/tickets');
    expect(recovered.status).toBe(200);
    expect(recovered.json.tickets).toHaveLength(5);
  });

  test('IT-API-03: Luồng End-to-End API (Tạo -> Chặn trùng 409 -> Gán thợ -> Hẹn lịch -> Chat -> Resolved -> Đánh giá -> Đóng phiếu)', async () => {
    const payload = {
      room: 'P.608',
      sender: 'Nguyễn Quốc Khánh',
      category: CATEGORIES[0],
      title: 'Rò rỉ nước bồn rửa chén',
      desc: 'Ống xả dưới bồn rửa chén bị rỉ nước ra sàn bếp.',
    };

    // 1. POST tạo phiếu -> 201
    const created = await invokeApp(server, 'POST', '/api/tickets', payload);
    expect(created.status).toBe(201);
    const id = created.json.ticket.id;
    expect(id).toBe(106);

    // 2. POST tạo trùng lần 2 -> 409 Conflict
    const dup = await invokeApp(server, 'POST', '/api/tickets', payload);
    expect(dup.status).toBe(409);
    expect(dup.json.errors.duplicate).toContain('#TK106');

    // 3. GET /api/tickets/:id -> 200
    const detail = await invokeApp(server, 'GET', `/api/tickets/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.json.ticket.status).toBe(TICKET_STATUS.PENDING);

    // 4. PUT assign -> In_Progress
    const assigned = await invokeApp(server, 'PUT', `/api/tickets/${id}/assign`, {
      staffName: STAFF_LIST[0],
    });
    expect(assigned.status).toBe(200);
    expect(assigned.json.ticket.status).toBe(TICKET_STATUS.IN_PROGRESS);

    // 5. PUT schedule -> lưu lịch hẹn
    const scheduled = await invokeApp(server, 'PUT', `/api/tickets/${id}/schedule`, {
      scheduledTime: '2026-10-20T14:30',
    });
    expect(scheduled.status).toBe(200);
    expect(scheduled.json.ticket.scheduledTime).toBe('2026-10-20T14:30');

    // 6. POST message & PUT read
    const msg = await invokeApp(server, 'POST', `/api/tickets/${id}/messages`, {
      senderRole: 'renter',
      senderName: 'Khách (P.608)',
      text: 'Nhờ anh mang thêm keo dán ống nhé.',
    });
    expect(msg.status).toBe(201);
    expect(msg.json.ticket.unreadManager).toBeGreaterThanOrEqual(1);

    const readRes = await invokeApp(server, 'PUT', `/api/tickets/${id}/read`, { viewerRole: 'manager' });
    expect(readRes.status).toBe(200);
    expect(readRes.json.ticket.unreadManager).toBe(0);

    // 7. PUT status -> Resolved
    const resolved = await invokeApp(server, 'PUT', `/api/tickets/${id}/status`, {
      status: TICKET_STATUS.RESOLVED,
      actorName: 'Kỹ thuật',
    });
    expect(resolved.status).toBe(200);
    expect(resolved.json.ticket.status).toBe(TICKET_STATUS.RESOLVED);

    // 8. POST feedback -> 201
    const fb = await invokeApp(server, 'POST', `/api/tickets/${id}/feedback`, {
      rating: 5,
      comment: 'Xử lý nhanh gọn!',
    });
    expect(fb.status).toBe(201);
    expect(fb.json.feedback.rating).toBe(5);

    // 9. PUT close -> Closed
    const closed = await invokeApp(server, 'PUT', `/api/tickets/${id}/close`, {
      actorName: 'Quản Lý Tòa Nhà',
    });
    expect(closed.status).toBe(200);
    expect(closed.json.ticket.status).toBe(TICKET_STATUS.CLOSED);

    // 10. Kiểm chứng dữ liệu thực sự đã lưu bền vững xuống đĩa (data/tickets.json)
    const persisted = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    const savedTicket = persisted.find((t) => t.id === id);
    expect(savedTicket.status).toBe(TICKET_STATUS.CLOSED);
    expect(savedTicket.feedback.rating).toBe(5);
  });

  test('IT-API-04: Admin PATCH, DELETE, PUT đồng bộ hàng loạt & POST reset hoạt động chuẩn xác', async () => {
    const patch = await invokeApp(server, 'PATCH', '/api/tickets/103', {
      status: TICKET_STATUS.CLOSED,
      assignedStaff: STAFF_LIST[2],
    });
    expect(patch.status).toBe(200);
    expect(patch.json.ticket.status).toBe(TICKET_STATUS.CLOSED);

    const del = await invokeApp(server, 'DELETE', '/api/tickets/105');
    expect(del.status).toBe(200);
    expect(del.json.deletedId).toBe(105);

    const syncRes = await invokeApp(server, 'PUT', '/api/tickets', [{ id: 201, room: 'P.101', title: 'Sync' }]);
    expect(syncRes.status).toBe(200);
    expect(syncRes.json.count).toBe(1);

    const reset = await invokeApp(server, 'POST', '/api/tickets/reset');
    expect(reset.status).toBe(200);
    expect(reset.json.tickets).toHaveLength(5);
  });

  test('IT-API-05: Xử lý đúng mã lỗi 400 (validation/JSON lỗi), 404 (không tìm thấy), 405 (sai method)', async () => {
    expect((await invokeApp(server, 'POST', '/api/tickets', { room: '', title: '' })).status).toBe(400);
    expect((await invokeApp(server, 'POST', '/api/tickets', '{invalid json')).status).toBe(400);
    expect((await invokeApp(server, 'GET', '/api/tickets/999')).status).toBe(404);
    expect((await invokeApp(server, 'PATCH', '/api/tickets/999', { status: TICKET_STATUS.CLOSED })).status).toBe(404);
    expect((await invokeApp(server, 'PATCH', '/api/tickets/101', { status: 'Invalid' })).status).toBe(400);
    expect((await invokeApp(server, 'DELETE', '/api/tickets/999')).status).toBe(404);
    expect((await invokeApp(server, 'POST', '/api/tickets/101', {})).status).toBe(405);
    expect((await invokeApp(server, 'PUT', '/api/tickets/999/assign', { staffName: STAFF_LIST[0] })).status).toBe(404);
    expect((await invokeApp(server, 'PUT', '/api/tickets/101/assign', { staffName: '' })).status).toBe(400);
    expect((await invokeApp(server, 'PUT', '/api/tickets/101/schedule', { scheduledTime: '' })).status).toBe(400);
    expect((await invokeApp(server, 'PUT', '/api/tickets/999/schedule', { scheduledTime: '2026-10-20T10:00' })).status).toBe(404);
    expect((await invokeApp(server, 'PUT', '/api/tickets/103/status', { status: TICKET_STATUS.CLOSED })).status).toBe(400);
    expect((await invokeApp(server, 'PUT', '/api/tickets/999/status', { status: TICKET_STATUS.RESOLVED })).status).toBe(404);
    expect((await invokeApp(server, 'PUT', '/api/tickets/103/close', {})).status).toBe(400);
    expect((await invokeApp(server, 'PUT', '/api/tickets/999/close', {})).status).toBe(404);
    expect((await invokeApp(server, 'POST', '/api/tickets/101/messages', { senderRole: 'renter', text: '' })).status).toBe(400);
    expect((await invokeApp(server, 'POST', '/api/tickets/999/messages', { senderRole: 'renter', text: 'hi' })).status).toBe(404);
    expect((await invokeApp(server, 'PUT', '/api/tickets/101/read', { viewerRole: 'bad' })).status).toBe(400);
    expect((await invokeApp(server, 'PUT', '/api/tickets/999/read', { viewerRole: 'customer' })).status).toBe(404);
    expect((await invokeApp(server, 'POST', '/api/tickets/103/feedback', { rating: 5 })).status).toBe(400);
    expect((await invokeApp(server, 'POST', '/api/tickets/999/feedback', { rating: 5 })).status).toBe(404);
    expect((await invokeApp(server, 'PUT', '/api/tickets', { notArray: true })).status).toBe(400);
    expect((await invokeApp(server, 'DELETE', '/api/tickets')).status).toBe(405);
    expect((await invokeApp(server, 'GET', '/api/tickets/101/unknown')).status).toBe(404);
    expect((await invokeApp(server, 'GET', '/api/unknown/route')).status).toBe(404);
  });

  test('IT-API-06: Phục vụ file tĩnh HTML/JS (200), chặn thư mục nhạy cảm & path traversal (403), 404 file lạ', async () => {
    const home = await invokeApp(server, 'GET', '/');
    expect(home.status).toBe(200);
    expect(home.raw).toContain('HomeRent');

    const js = await invokeApp(server, 'GET', '/src/ticketService.js');
    expect(js.status).toBe(200);

    const blockedData = await invokeApp(server, 'GET', '/data/tickets.json');
    expect(blockedData.status).toBe(403);

    const blockedGit = await invokeApp(server, 'GET', '/.github/workflows/ci.yml');
    expect(blockedGit.status).toBe(403);

    const blockedTraversal = await invokeApp(server, 'GET', '/../package.json');
    expect(blockedTraversal.status).toBe(403);

    const missing = await invokeApp(server, 'GET', '/khong-ton-tai.html');
    expect(missing.status).toBe(404);
  });
});
