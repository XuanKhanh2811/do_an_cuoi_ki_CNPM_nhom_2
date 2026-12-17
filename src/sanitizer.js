(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HomeRent = root.HomeRent || {};
    root.HomeRent.sanitizer = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  /**
   * Escapes special HTML characters to prevent XSS when rendering user content.
   * @param {*} value
   * @returns {string}
   */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  /**
   * Trims whitespace and strips non-printable control characters.
   * @param {*} value
   * @returns {string}
   */
  function sanitizeText(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
  }

  /**
   * Detects common XSS patterns in raw input strings.
   * @param {*} value
   * @returns {boolean}
   */
  function containsDangerousHtml(value) {
    if (value === null || value === undefined) return false;
    const str = String(value);
    const patterns = [
      /<\s*script\b/i,
      /<\s*iframe\b/i,
      /<\s*object\b/i,
      /\bon[a-z]+\s*=/i,
      /javascript\s*:/i,
    ];
    return patterns.some((rx) => rx.test(str));
  }

  return {
    escapeHtml,
    sanitizeText,
    containsDangerousHtml,
  };
}));
