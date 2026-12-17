'use strict';

const { escapeHtml, sanitizeText, containsDangerousHtml } = require('../src/sanitizer');

describe('Module: sanitizer (Bảo mật XSS & Làm sạch dữ liệu)', () => {
  describe('escapeHtml()', () => {
    test('UT-SAN-01: Escape thẻ <script> chống tấn công XSS (TC-13)', () => {
      const payload = "<script>alert('hack')</script>";
      const result = escapeHtml(payload);
      expect(result).toBe('&lt;script&gt;alert(&#39;hack&#39;)&lt;/script&gt;');
      expect(result).not.toContain('<script>');
    });

    test('UT-SAN-02: Escape thuộc tính sự kiện HTML & dấu ngoặc kép (<img onerror>)', () => {
      const payload = '<img src="x" onerror="alert(1)">';
      expect(escapeHtml(payload)).toBe('&lt;img src=&quot;x&quot; onerror=&quot;alert(1)&quot;&gt;');
    });

    test('UT-SAN-03: Escape ký tự & trong văn bản tiếng Việt bình thường', () => {
      expect(escapeHtml('Điện & Nước')).toBe('Điện &amp; Nước');
    });

    test('UT-SAN-04: Xử lý giá trị biên null, undefined và kiểu số', () => {
      expect(escapeHtml(null)).toBe('');
      expect(escapeHtml(undefined)).toBe('');
      expect(escapeHtml(101)).toBe('101');
      expect(escapeHtml('')).toBe('');
    });
  });

  describe('sanitizeText()', () => {
    test('UT-SAN-05: Cắt khoảng trắng đầu/cuối và giữ nguyên tiếng Việt có dấu', () => {
      expect(sanitizeText('   Vòi sen bị rò nước   ')).toBe('Vòi sen bị rò nước');
    });

    test('UT-SAN-06: Loại bỏ ký tự điều khiển không in được (control chars)', () => {
      expect(sanitizeText('P.302\u0000\u0007\u001F')).toBe('P.302');
    });

    test('UT-SAN-07: Trả về chuỗi rỗng với null hoặc undefined', () => {
      expect(sanitizeText(null)).toBe('');
      expect(sanitizeText(undefined)).toBe('');
    });
  });

  describe('containsDangerousHtml()', () => {
    test.each([
      ["<script>alert('xss')</script>", true],
      ['<SCRIPT SRC="evil.js"></SCRIPT>', true],
      ['<iframe src="https://evil.com"></iframe>', true],
      ['<img src=x onerror=alert(1)>', true],
      ['javascript:alert(1)', true],
      ['<object data="a.swf"></object>', true],
    ])('UT-SAN-08: Phát hiện chuỗi XSS nguy hiểm: %s', (input, expected) => {
      expect(containsDangerousHtml(input)).toBe(expected);
    });

    test.each([
      ['Vòi sen phòng 302 bị rò rỉ nước', false],
      ['Giá điện tháng 10 > 3500đ/kWh', false],
      ['', false],
      [null, false],
      [undefined, false],
    ])('UT-SAN-09: Không báo nhầm với chuỗi an toàn: %s', (input, expected) => {
      expect(containsDangerousHtml(input)).toBe(expected);
    });
  });
});
