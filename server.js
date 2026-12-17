'use strict';

const { createAppServer } = require('./src/apiServer');

const INITIAL_PORT = Number(process.env.PORT) || 3000;
const MAX_PORT_TRIES = 10;

function startServer(port, attemptsLeft) {
  const server = createAppServer({ rootDir: __dirname });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.log(`Cổng ${port} đang bận, tự động chuyển sang cổng ${port + 1}...`);
      startServer(port + 1, attemptsLeft - 1);
      return;
    }
    console.error('Không thể khởi động server:', err && err.message ? err.message : err);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log('================================================================');
    console.log('  HomeRent Module RR7 (Backend REST API + Web) đang chạy:');
    console.log(`  - Trang Đăng nhập & Điều hướng: http://localhost:${port}/`);
    console.log(`  - Cư dân (Customer):            http://localhost:${port}/customer.html`);
    console.log(`  - Kỹ thuật viên (Staff):        http://localhost:${port}/staff.html`);
    console.log(`  - Quản lý (Manager):            http://localhost:${port}/manager.html`);
    console.log(`  - Quản trị tối cao (Admin):     http://localhost:${port}/admin.html`);
    console.log(`  - REST API Health Check:        http://localhost:${port}/api/health`);
    console.log(`  - REST API Tickets:             http://localhost:${port}/api/tickets`);
    console.log('  Tài khoản demo (mật khẩu 123456): customer, staff, manager, admin');
    console.log('  Nhấn Ctrl + C để dừng server.');
    console.log('================================================================');
  });
}

startServer(INITIAL_PORT, MAX_PORT_TRIES);
