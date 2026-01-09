/**
 * Authentication Module
 * Manages user login, session state (localStorage), and role-based access control (RBAC).
 * Implements rate limiting to prevent brute-force attacks.
 */
import { Storage } from './storage.js';

const SESSION_KEY = 'bugTrackerSession';
const ATTEMPTS_KEY = 'bugTrackerAuthAttempts';
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes
const MAX_ATTEMPTS = 3;
const LOCKOUT_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Initialize authentication system
 */
async function init() {
  // Check for expired session on page load
  checkSessionExpiry();
  await Storage.init();
}

/**
 * Login user with rate limiting and credential validation.
 * Rate Logic: 3 failed attempts triggers a 5-minute lockout.
 * @param {string} username - Username
 * @param {string} password - Password (plain text, hashed internally)
 * @param {string} role - Selected role
 * @returns {Promise<Object>} Result object with success status and message
 */
async function login(username, password) {
  // Check Rate Limiting (Per User)
  const attempts = getAttempts(username);
  if (attempts.lockoutEnd && new Date() < new Date(attempts.lockoutEnd)) {
    const remaining = Math.ceil((new Date(attempts.lockoutEnd) - new Date()) / 1000 / 60);
    return {
      success: false,
      message: `Account temporarily locked. Try again in ${remaining} minutes.`,
      field: 'credentials',
    };
  }

  // Find user with matching credentials
  const user = await Storage.authenticateUser(username, password);

  if (!user) {
    // Increment Failed Attempts
    handleFailedAttempt(username, attempts);
    const remainingAttempts = MAX_ATTEMPTS - (attempts.count + 1);

    return {
      success: false,
      message:
        remainingAttempts > 0
          ? `Invalid credentials. ${remainingAttempts} attempts remaining.`
          : `Too many failed attempts. Account locked for 5 minutes.`,
      field: 'credentials',
    };
  }

  // Success - Reset Attempts
  resetAttempts(username);

  // Create session
  const session = {
    username: user.username,
    role: user.role, // Role obtained from DB
    name: user.name,
    loginTime: new Date().toISOString(),
    expiresAt: new Date(Date.now() + SESSION_DURATION).toISOString(),
  };

  // Store session
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));

  return {
    success: true,
    user: session,
  };
}

function getAllAttempts() {
  try {
    return JSON.parse(localStorage.getItem(ATTEMPTS_KEY)) || {};
  } catch {
    return {};
  }
}

function getAttempts(username) {
  const all = getAllAttempts();
  return all[username] || { count: 0, lockoutEnd: null };
}

function handleFailedAttempt(username, current) {
  const all = getAllAttempts();
  current.count++;
  if (current.count >= MAX_ATTEMPTS) {
    current.lockoutEnd = new Date(Date.now() + LOCKOUT_DURATION).toISOString();
  }
  all[username] = current;
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all));
}

function resetAttempts(username) {
  const all = getAllAttempts();
  if (all[username]) {
    delete all[username];
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all));
  }
}

/**
 * Logout current user
 */
function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = '/index.html';
}

/**
 * Get current session
 * @returns {Object|null} Session object or null
 */
function getSession() {
  const sessionData = localStorage.getItem(SESSION_KEY);
  if (!sessionData) return null;

  try {
    return JSON.parse(sessionData);
  } catch (error) {
    console.error('Error parsing session:', error);
    return null;
  }
}

/**
 * Check if user is authenticated
 * @returns {boolean} True if authenticated
 */
function isAuthenticated() {
  const session = getSession();
  if (!session) return false;

  // Check if session expired
  const now = new Date();
  const expiresAt = new Date(session.expiresAt);

  if (now > expiresAt) {
    logout();
    return false;
  }

  return true;
}

/**
 * Check session expiry and redirect if expired
 */
function checkSessionExpiry() {
  if (!isAuthenticated() && !window.location.pathname.endsWith('index.html')) {
    window.location.href = '/index.html';
  }
}

/**
 * Require authentication for page
 * Redirects to login if not authenticated
 */
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = '/index.html';
    return false;
  }
  return true;
}

/**
 * Check if current user has required role
 * @param {string|string[]} requiredRoles - Required role(s)
 * @returns {boolean} True if user has required role
 */
function hasRole(requiredRoles) {
  const session = getSession();
  if (!session) return false;

  const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  return roles.includes(session.role);
}

/**
 * Check if user can perform action based on role
 * @param {string} action - Action to check
 * @returns {boolean} True if user can perform action
 */
function canPerform(action) {
  const session = getSession();
  if (!session) return false;

  const permissions = {
    Admin: [
      'create_bug',
      'edit_bug',
      'delete_bug',
      'assign_bug',
      'change_status',
      'add_comment',
      'view_all',
    ],
    Tester: ['create_bug', 'close_bug', 'reopen_bug', 'add_comment', 'view_all'],
    Developer: ['assign_to_self', 'update_progress', 'mark_fixed', 'add_comment', 'view_all'],
  };

  const userPermissions = permissions[session.role] || [];
  return userPermissions.includes(action);
}

/**
 * Get current user info
 * @returns {Object|null} User info or null
 */
function getCurrentUser() {
  return getSession();
}

// Initialize on load
init();

export const Auth = {
  login,
  logout,
  isAuthenticated,
  requireAuth,
  hasRole,
  canPerform,
  getCurrentUser,
  getSession,
};
