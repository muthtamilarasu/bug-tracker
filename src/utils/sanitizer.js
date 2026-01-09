/**
 * Input Sanitization and Validation Utilities
 * Prevents XSS, injection attacks, and validates user inputs
 */

import DOMPurify from 'dompurify';

/**
 * Sanitize HTML content to prevent XSS
 * @param {string} html - Raw HTML string
 * @param {Object} config - DOMPurify configuration
 * @returns {string} Sanitized HTML
 */
export function sanitizeHTML(html, config = {}) {
  const defaultConfig = {
    ALLOWED_TAGS: [
      'b',
      'i',
      'em',
      'strong',
      'a',
      'p',
      'br',
      'ul',
      'ol',
      'li',
      'code',
      'pre',
      'blockquote',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
    ],
    ALLOWED_ATTR: ['href', 'title', 'class'],
    ALLOW_DATA_ATTR: false,
  };

  return DOMPurify.sanitize(html, { ...defaultConfig, ...config });
}

/**
 * Sanitize plain text (strip all HTML)
 * @param {string} text - Input text
 * @returns {string} Plain text with HTML stripped
 */
export function sanitizeText(text) {
  return DOMPurify.sanitize(text, { ALLOWED_TAGS: [] });
}

/**
 * Escape HTML special characters
 * @param {string} str - Input string
 * @returns {string} Escaped string
 */
export function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Validation Rules
 */
const ValidationRules = {
  required: value => value !== null && value !== undefined && value.toString().trim() !== '',

  minLength: (value, length) => value.toString().length >= length,

  maxLength: (value, length) => value.toString().length <= length,

  email: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),

  alphanumeric: value => /^[a-zA-Z0-9]+$/.test(value),

  username: value => /^[a-zA-Z0-9_-]{3,20}$/.test(value),

  noSpecialChars: value => /^[a-zA-Z0-9\s]+$/.test(value),

  url: value => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  // Password strength: min 8 chars, 1 uppercase, 1 lowercase, 1 number
  strongPassword: value => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/.test(value),
};

/**
 * Validate input against rules
 * @param {*} value - Value to validate
 * @param {Object} rules - Validation rules object
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validate(value, rules) {
  const errors = [];

  if (rules.required && !ValidationRules.required(value)) {
    errors.push('This field is required');
    return { valid: false, errors };
  }

  if (rules.minLength && !ValidationRules.minLength(value, rules.minLength)) {
    errors.push(`Minimum length is ${rules.minLength} characters`);
  }

  if (rules.maxLength && !ValidationRules.maxLength(value, rules.maxLength)) {
    errors.push(`Maximum length is ${rules.maxLength} characters`);
  }

  if (rules.email && !ValidationRules.email(value)) {
    errors.push('Invalid email address');
  }

  if (rules.username && !ValidationRules.username(value)) {
    errors.push('Username must be 3-20 characters and contain only letters, numbers, _ or -');
  }

  if (rules.strongPassword && !ValidationRules.strongPassword(value)) {
    errors.push(
      'Password must be at least 8 characters with 1 uppercase, 1 lowercase, and 1 number'
    );
  }

  if (rules.alphanumeric && !ValidationRules.alphanumeric(value)) {
    errors.push('Only letters and numbers allowed');
  }

  if (rules.noSpecialChars && !ValidationRules.noSpecialChars(value)) {
    errors.push('Special characters are not allowed');
  }

  if (rules.url && !ValidationRules.url(value)) {
    errors.push('Invalid URL');
  }

  if (rules.custom && typeof rules.custom === 'function') {
    const customResult = rules.custom(value);
    if (customResult !== true) {
      errors.push(customResult);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Sanitize bug data before storage
 * @param {Object} bugData - Raw bug data object
 * @returns {Object} Sanitized bug data
 */
export function sanitizeBugData(bugData) {
  return {
    title: sanitizeText(bugData.title || '').substring(0, 200),
    description: sanitizeHTML(bugData.description || ''),
    severity: sanitizeText(bugData.severity || ''),
    priority: sanitizeText(bugData.priority || ''),
    environment: {
      browser: sanitizeText(bugData.environment?.browser || '').substring(0, 50),
      os: sanitizeText(bugData.environment?.os || '').substring(0, 50),
      device: sanitizeText(bugData.environment?.device || '').substring(0, 50),
    },
    attachments: Array.isArray(bugData.attachments)
      ? bugData.attachments.map(att => ({
          name: sanitizeText(att.name || '').substring(0, 100),
          url: sanitizeText(att.url || '').substring(0, 500),
        }))
      : [],
  };
}

/**
 * Sanitize comment text
 * @param {string} comment - Raw comment text
 * @returns {string} Sanitized comment
 */
export function sanitizeComment(comment) {
  // Allow some formatting but strip dangerous tags
  return sanitizeHTML(comment, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'code', 'pre', 'br'],
    ALLOWED_ATTR: [],
  });
}

/**
 * Validate file upload
 * @param {File} file - File object
 * @param {Object} options - Validation options
 * @returns {Object} { valid: boolean, error: string }
 */
export function validateFile(
  file,
  options = {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/png', 'image/jpeg', 'image/gif', 'application/pdf'],
  }
) {
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  if (file.size > options.maxSize) {
    return {
      valid: false,
      error: `File size exceeds ${options.maxSize / 1024 / 1024}MB limit`,
    };
  }

  if (options.allowedTypes && !options.allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`,
    };
  }

  return { valid: true };
}

/**
 * Prevent SQL injection (additional layer for SQL.js)
 * @param {string} input - User input
 * @returns {boolean} True if input looks suspicious
 */
export function detectSQLInjection(input) {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|SCRIPT)\b)/gi,
    /(--|\||;|'|"|\/\*|\*\/)/g,
  ];

  return sqlPatterns.some(pattern => pattern.test(input));
}
