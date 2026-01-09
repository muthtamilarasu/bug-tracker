// UI Utility Functions
import DOMPurify from 'dompurify';
import { PWA } from './pwa.js';

/**
 * Show a toast notification
 * @param {string} type - 'success', 'error', 'warning', 'info'
 * @param {string} title - Toast title
 * @param {string} message - Toast message
 */
export function showToast(type, title, message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
  `;

  container.appendChild(toast);

  // Auto remove after 4 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(120%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Format date to readable string
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date string
 */
export function formatDate(date) {
  const d = new Date(date);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return d.toLocaleDateString('en-US', options);
}

/**
 * Format date to relative time (e.g., "2 hours ago")
 * @param {string|Date} date - Date to format
 * @returns {string} Relative time string
 */
export function formatRelativeTime(date) {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return formatDate(date);
}

/**
 * Sanitize HTML to prevent XSS
 * @param {string} text - Text to sanitize
 * @returns {string} Sanitized text
 */
export function sanitizeHTML(text) {
  return DOMPurify.sanitize(text);
}

/**
 * Truncate text to specified length
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export function truncate(text, maxLength = 50) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Show confirmation dialog
 * @param {string} title - Dialog title
 * @param {string} message - Dialog message
 * @param {Function} onConfirm - Callback on confirm
 */
export function showConfirmDialog(title, message, onConfirm) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close" id="confirmClose">&times;</button>
      </div>
      <div class="modal-body">
        <p>${message}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="confirmCancel">Cancel</button>
        <button class="btn btn-primary" id="confirmOk">Confirm</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();

  document.getElementById('confirmClose').addEventListener('click', close);
  document.getElementById('confirmCancel').addEventListener('click', close);
  document.getElementById('confirmOk').addEventListener('click', () => {
    onConfirm();
    close();
  });

  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
}

/**
 * Get severity badge HTML
 * @param {string} severity - Severity level
 * @returns {string} Badge HTML
 */
export function getSeverityBadge(severity) {
  const severityClass = severity.toLowerCase().replace(' ', '');
  return `<span class="badge badge-severity-${severityClass}">${severity}</span>`;
}

/**
 * Get priority badge HTML
 * @param {string} priority - Priority level
 * @returns {string} Badge HTML
 */
export function getPriorityBadge(priority) {
  const priorityClass = priority.toLowerCase();
  return `<span class="badge badge-priority-${priorityClass}">${priority}</span>`;
}

/**
 * Get status badge HTML
 * @param {string} status - Status
 * @returns {string} Badge HTML
 */
export function getStatusBadge(status) {
  const statusClass = status.toLowerCase().replace(' ', '');
  return `<span class="badge badge-status-${statusClass}">${status}</span>`;
}

/**
 * Get generic badge HTML
 * @param {string} text - Badge text
 * @param {string} className - Optional extra classes
 * @returns {string} Badge HTML
 */
export function getBadge(text, className = 'badge-gray') {
  return `<span class="badge ${className}">${text}</span>`;
}

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in ms
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/* --- Theme Management --- */
export function initTheme() {
  const storedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (storedTheme === 'dark' || (!storedTheme && prefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
  }
}

export function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  // Dispatch event for components that need to re-render (like Charts)
  const event = new CustomEvent('themeChanged', { detail: { theme: newTheme } });
  document.dispatchEvent(event);

  return newTheme;
}

// Initialize theme immediately
initTheme();

export const UI = {
  showToast,
  formatDate,
  formatRelativeTime,
  sanitizeHTML,
  truncate,
  showConfirmDialog,
  getSeverityBadge,
  getPriorityBadge,
  getPriorityBadge,
  getStatusBadge,
  getBadge,
  debounce,
  initTheme,
  toggleTheme,
};
