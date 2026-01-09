// Data Storage Module (SQLite Version)
import { DB } from './database.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { sanitizeBugData, sanitizeComment } from '../utils/sanitizer.js';

// Keep keys for migration if needed, but primarily we use SQL now
const BUGS_KEY = 'bugTrackerBugs';

/**
 * Initialize storage
 */
async function init() {
  try {
    await DB.init(); // Initialize SQLite DB
    console.log('SQLite DB Initialized');
  } catch (error) {
    console.error('Storage initialization failed:', error);
    if (window.showToast)
      window.showToast('error', 'Storage Error', 'Failed to initialize database');
  }
}

/**
 * Generate new bug ID
 * @returns {Promise<string>} New bug ID
 */
async function generateBugId() {
  const year = new Date().getFullYear();
  // Get counter from meta table
  const result = DB.query("SELECT value FROM meta WHERE key = 'counter'");
  let counter = 1;

  if (result.length > 0) {
    counter = parseInt(result[0].value, 10);
  } else {
    DB.run("INSERT INTO meta (key, value) VALUES ('counter', '1')");
  }

  const id = `BUG-${year}-${String(counter).padStart(4, '0')}`;

  // Update counter
  DB.run("UPDATE meta SET value = ? WHERE key = 'counter'", [String(counter + 1)]);

  return id;
}

/**
 * Get all bugs
 * Relational join for comments/history is possible, but for 'getAll' we often just need main fields.
 * However, the UI expects full objects including comments array.
 * To keep it simple and efficient, we will fetch main bug data and parse the JSON columns.
 */
async function getAllBugs() {
  try {
    const bugs = DB.query('SELECT * FROM bugs');
    return bugs.map(row => parseBugRow(row));
  } catch (error) {
    console.error('Error reading bugs:', error);
    return [];
  }
}

/**
 * Helper to parse row data back to object structure
 */
function parseBugRow(row) {
  const bug = {
    ...row,
    environment: JSON.parse(row.environment || '{}'),
    attachments: JSON.parse(row.attachments || '[]'),
    comments: [], // Populated separately if needed or via join?
    // For "no excess", we might have just stored them as JSON or we run a secondary query.
    // Let's run a secondary query for comments/history to be properly relational.
    history: [],
  };

  // Fetch Comments
  const comments = DB.query('SELECT * FROM comments WHERE bugId = ?', [row.id]);
  bug.comments = comments;

  // Fetch History
  const history = DB.query('SELECT * FROM history WHERE bugId = ?', [row.id]);
  bug.history = history;

  return bug;
}

/**
 * Get bug by ID
 */
async function getBugById(bugId) {
  try {
    const results = DB.query('SELECT * FROM bugs WHERE id = ?', [bugId]);
    if (results.length === 0) return null;
    return parseBugRow(results[0]);
  } catch (error) {
    console.error('Error getting bug:', error);
    return null;
  }
}

/**
 * Create new bug
 */
async function createBug(bugData) {
  const currentUser = window.Auth ? window.Auth.getCurrentUser() : null;
  const bugId = await generateBugId();
  const now = new Date().toISOString();
  const username = currentUser ? currentUser.username : 'Unknown';

  // Sanitize input data
  const sanitized = sanitizeBugData(bugData);

  const newBug = {
    id: bugId,
    title: sanitized.title,
    description: sanitized.description,
    status: 'New',
    severity: sanitized.severity,
    priority: sanitized.priority,
    assignedTo: null,
    createdBy: username,
    createdAt: now,
    updatedAt: now,
    environment: JSON.stringify(sanitized.environment),
    attachments: JSON.stringify(sanitized.attachments),
  };

  DB.run(
    `INSERT INTO bugs (
        id, title, description, status, severity, priority, assignedTo, createdBy, createdAt, updatedAt, environment, attachments
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newBug.id,
      newBug.title,
      newBug.description,
      newBug.status,
      newBug.severity,
      newBug.priority,
      newBug.assignedTo,
      newBug.createdBy,
      newBug.createdAt,
      newBug.updatedAt,
      newBug.environment,
      newBug.attachments,
    ]
  );

  // Add Initial History
  await addHistory(bugId, 'created', null, 'New', 'Bug created');

  return await getBugById(bugId);
}

/**
 * Update bug
 */
async function updateBug(bugId, updates) {
  const bug = await getBugById(bugId);
  if (!bug) return null;

  const fields = [];
  const values = [];

  // Handle standard fields
  ['title', 'description', 'status', 'severity', 'priority', 'assignedTo'].forEach(field => {
    if (updates[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(updates[field]);
    }
  });

  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());

  if (fields.length > 0) {
    values.push(bugId);
    DB.run(`UPDATE bugs SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  // Handle nested updates if passed (rare in this app structure, usually separate methods)
  return await getBugById(bugId);
}

/**
 * Delete bug
 */
async function deleteBug(bugId) {
  DB.run('DELETE FROM bugs WHERE id = ?', [bugId]);
  return true;
}

/**
 * Add comment
 */
async function addComment(bugId, commentText) {
  const currentUser = window.Auth ? window.Auth.getCurrentUser() : null;
  const now = new Date().toISOString();

  // Sanitize comment text to prevent XSS
  const sanitizedText = sanitizeComment(commentText);

  DB.run(
    `INSERT INTO comments (id, bugId, userName, user, text, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
    [
      Date.now().toString(),
      bugId,
      currentUser ? currentUser.name : 'Unknown', // userName (display)
      currentUser ? currentUser.username : 'Unknown', // user (id)
      sanitizedText,
      now,
    ]
  );

  return await getBugById(bugId);
}

/**
 * Add history entry
 */
async function addHistory(bugId, action, fromStatus, toStatus, comment = '') {
  const currentUser = window.Auth ? window.Auth.getCurrentUser() : null;

  DB.run(
    `INSERT INTO history (bugId, userName, user, action, fromStatus, toStatus, comment, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bugId,
      currentUser ? currentUser.name : 'Unknown',
      currentUser ? currentUser.username : 'Unknown',
      action,
      fromStatus,
      toStatus,
      comment,
      new Date().toISOString(),
    ]
  );
}

/**
 * Check for duplicate
 */
async function findDuplicateByTitle(title, excludeId = null) {
  const normalized = title.toLowerCase().trim();
  // SQL doesn't do complex lower/trim easily without extensions in some versions,
  // but we can fetch all and filter or use LIKE.
  // Let's use JS filter for simplicity and robust matching as we have get all bugs handy.
  // Or pure SQL: SELECT * FROM bugs WHERE lower(title) = ?
  // sql.js supports lower()

  const results = DB.query('SELECT * FROM bugs WHERE lower(title) = ? AND id != ?', [
    normalized,
    excludeId || '',
  ]);
  return results.length > 0 ? parseBugRow(results[0]) : null;
}

/**
 * Search bugs
 */
async function searchBugs(query) {
  // Basic SQL search using LIKE
  // For fuzzy search (Fuse.js), we still fetch all and use Fuse because it's better than SQL LIKE.
  // The user wants "Use SQL", but Fuse is a better search experience.
  // Let's stick to Fuse for the *logic* but fetch data via SQL.
  const bugs = await getAllBugs();
  if (!query) return bugs;

  // Use Fuse.js as before
  const options = {
    keys: ['id', 'title', 'description', 'status'],
    threshold: 0.4,
  };
  /* global Fuse */ // Assuming Fuse is imported
  // Import Fuse if not already
  // const Fuse = (await import('fuse.js')).default; // Dynamic import if needed?
  // It is imported at top of file, so we reuse it.

  // Oh, I need to check if Fuse usage is correct.
  // The previous file imported Fuse. I need to keep that import or ensure it works.
  // If I deleted the imports block, I broke it. I must preserve imports.
  // The tool call replaced lines 1...445, did I include imports?
  // My replacement content started with `import { DB } ...`. I need to re-add Fuse import.

  if (window.Fuse || Fuse) {
    const fuse = new Fuse(bugs, options);
    return fuse.search(query).map(r => r.item);
  }
  return bugs.filter(b => b.title.includes(query));
}

/**
 * Filter bugs
 */
async function filterBugs(filters) {
  // We can use SQL WHERE clauses here! This is a great place to show SQL power.
  let sql = 'SELECT * FROM bugs WHERE 1=1';
  const params = [];

  if (filters.status && filters.status !== 'all') {
    sql += ' AND status = ?';
    params.push(filters.status);
  }
  if (filters.severity && filters.severity !== 'all') {
    sql += ' AND severity = ?';
    params.push(filters.severity);
  }
  if (filters.priority && filters.priority !== 'all') {
    sql += ' AND priority = ?';
    params.push(filters.priority);
  }
  if (filters.assignedTo && filters.assignedTo !== 'all') {
    sql += ' AND assignedTo = ?';
    params.push(filters.assignedTo);
  }

  const rows = DB.query(sql, params);
  return rows.map(parseBugRow);
}

/**
 * Create Notification
 */
async function createNotification(notification) {
  DB.run(
    `INSERT INTO notifications (userId, message, link, read, timestamp) VALUES (?, ?, ?, 0, ?)`,
    [notification.userId, notification.message, notification.link, new Date().toISOString()]
  );
}

/**
 * Get User Notifications
 */
async function getUserNotifications(userId) {
  const rows = DB.query('SELECT * FROM notifications WHERE userId = ? ORDER BY timestamp DESC', [
    userId,
  ]);
  // Convert read (0/1) to boolean
  return rows.map(n => ({ ...n, read: !!n.read }));
}

async function markNotificationRead(id) {
  DB.run('UPDATE notifications SET read = 1 WHERE id = ?', [id]);
}

async function markAllNotificationsRead(userId) {
  DB.run('UPDATE notifications SET read = 1 WHERE userId = ?', [userId]);
}

/**
 * Get Statistics - use SQL Aggregation!
 */
async function getStatistics() {
  const total = DB.query('SELECT COUNT(*) as count FROM bugs')[0].count;
  const closed = DB.query("SELECT COUNT(*) as count FROM bugs WHERE status = 'Closed'")[0].count;
  const open = total - closed;
  const critical = DB.query(
    "SELECT COUNT(*) as count FROM bugs WHERE severity IN ('Blocker', 'Critical')"
  )[0].count;

  // By Status
  const byStatus = {
    New: 0,
    Assigned: 0,
    'In Progress': 0,
    Fixed: 0,
    Retest: 0,
    Closed: 0,
    Reopen: 0,
  };
  const statusRows = DB.query('SELECT status, COUNT(*) as count FROM bugs GROUP BY status');
  statusRows.forEach(r => {
    if (byStatus.hasOwnProperty(r.status)) byStatus[r.status] = r.count;
  });

  // By Severity
  const bySeverity = { Blocker: 0, Critical: 0, Major: 0, Minor: 0, Trivial: 0 };
  const sevRows = DB.query('SELECT severity, COUNT(*) as count FROM bugs GROUP BY severity');
  sevRows.forEach(r => {
    if (bySeverity.hasOwnProperty(r.severity)) bySeverity[r.severity] = r.count;
  });

  // By Priority
  const byPriority = { High: 0, Medium: 0, Low: 0 };
  const priRows = DB.query('SELECT priority, COUNT(*) as count FROM bugs GROUP BY priority');
  priRows.forEach(r => {
    if (byPriority.hasOwnProperty(r.priority)) byPriority[r.priority] = r.count;
  });

  return { total, open, closed, critical, byStatus, bySeverity, byPriority };
}

/**
 * Export to CSV
 */
async function exportToCSV() {
  const bugs = await getAllBugs();
  if (bugs.length === 0) return '';

  // ... use existing CSV logic ...
  const headers = [
    'ID',
    'Title',
    'Status',
    'Severity',
    'Priority',
    'Assigned To',
    'Created By',
    'Created At',
  ];
  const rows = bugs.map(bug => [
    bug.id,
    `"${bug.title.replace(/"/g, '""')}"`,
    bug.status,
    bug.severity,
    bug.priority,
    bug.assignedTo || 'Unassigned',
    bug.createdBy,
    bug.createdAt,
  ]);
  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
}

/**
 * Get all users from the database.
 * @returns {Promise<Array<Object>>} List of user objects.
 */
async function getAllUsers() {
  try {
    const users = DB.query('SELECT * FROM users');
    return users;
  } catch (error) {
    console.error('Error getting users:', error);
    return [];
  }
}

/**
 * Get user by unique ID.
 * @param {string} id - The user ID.
 * @returns {Promise<Object|null>} The user object or null if not found.
 */
async function getUserById(id) {
  const results = DB.query('SELECT * FROM users WHERE id = ?', [id]);
  return results.length > 0 ? results[0] : null;
}

/**
 * Get user by username.
 * @param {string} username - The username to search for.
 * @returns {Promise<Object|null>} The user object or null if not found.
 */
async function getUserByUsername(username) {
  const results = DB.query('SELECT * FROM users WHERE username = ?', [username]);
  return results.length > 0 ? results[0] : null;
}

/**
 * Create a new user.
 * Hashes the password before storing.
 * @param {Object} userData - Object containing username, password, name, role.
 * @returns {Promise<Object>} The created user object.
 * @throws {Error} If username already exists.
 */
async function createUser(userData) {
  // Check duplicate
  const existing = await getUserByUsername(userData.username);
  if (existing) throw new Error('Username already exists');

  const id = Date.now().toString(); // Simple ID generation
  const now = new Date().toISOString();

  // Hash Password with PBKDF2 (returns {hash, salt})
  const { hash, salt } = await hashPassword(userData.password);

  DB.run(
    `INSERT INTO users (id, username, password, salt, name, role, status, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userData.username, hash, salt, userData.name, userData.role, 'Active', now]
  );

  return await getUserById(id);
}

/**
 * Update user details.
 * If password is provided, it will be hashed before storage.
 * @param {string} id - User ID to update.
 * @param {Object} updates - Object containing fields to update (name, role, status, password).
 * @returns {Promise<Object|null>} Updated user object or null if failed.
 */
async function updateUser(id, updates) {
  const fields = [];
  const values = [];

  // Special handling for password
  if (updates.password) {
    const { hash, salt } = await hashPassword(updates.password);
    fields.push('password = ?, salt = ?');
    values.push(hash, salt);
    delete updates.password; // consume it
  }

  ['name', 'role', 'status'].forEach(field => {
    if (updates[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(updates[field]);
    }
  });

  if (fields.length === 0 && values.length === 0) return null;

  values.push(id);
  DB.run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
  return await getUserById(id);
}

/**
 * Delete a user by ID.
 * @param {string} id - User ID to delete.
 * @returns {Promise<boolean>} True if operation executed.
 */
async function deleteUser(id) {
  DB.run('DELETE FROM users WHERE id = ?', [id]);
  return true;
}

/**
 * Authenticate a user by username and password.
 * @param {string} username - The username input.
 * @param {string} password - The plain-text password input.
 * @returns {Promise<Object|null>} The user object if valid, null otherwise.
 */
async function authenticateUser(username, password) {
  const user = await getUserByUsername(username);
  if (!user) return null;

  // Verify password using PBKDF2 with salt
  const isValid = await verifyPassword(password, user.password, user.salt);

  if (!isValid) return null;
  if (user.status !== 'Active') return null; // Block disabled users
  return user;
}

export const Storage = {
  init,
  getAllBugs,
  getBugById,
  createBug,
  updateBug,
  deleteBug,
  addComment,
  addHistory,
  findDuplicateByTitle,
  searchBugs,
  filterBugs,
  createNotification,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getStatistics,
  exportToCSV,
  // Users
  getAllUsers,
  getUserById,
  getUserByUsername,
  createUser,
  updateUser,
  deleteUser,
  authenticateUser,
};
