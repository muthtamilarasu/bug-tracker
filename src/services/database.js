import initSqlJs from 'sql.js';
// We need to point to the wasm file. In Vite, we can usually use ?url import if structured correctly,
// or we need to ensure the file is copied to assets.
// Since we are adding "no excess", simplicity is key.
// We will try the standard import first. If Vite fails to serve wasm, we might need a config tweak.
// For now, let's assume standard node_modules resolution or a public copy.

// DB Persistence Key
const DB_KEY = 'bugTrackerSqliteDB';

let db = null;
let SQL = null;

/**
 * Database Module (SQLite via sql.js)
 *
 * Handles initialization, schema creation, and execution of SQL commands.
 * Persists the entire database to localStorage as a Uint8Array.
 *
 * Note: This approach uses client-side SQLite. For a real production app,
 * you would likely skip saving the whole DB to localStorage and instead
 * sync logic or use a backend. This is optimized for a "no excess" portfolio demo.
 */
export const DB = {
  /**
   * Initialize the SQLite database.
   * Loads from localStorage if available, otherwise creates a new schema.
   */
  async init() {
    if (db) return;

    try {
      // Initialize SQL.js
      // Note: In a real Vite app we might need to copy sql-wasm.wasm to public/
      // or use specific import syntax. Here we try to let the bundler handle it or fetch from CDN if local fails?
      // "No excess" means we really want it local.
      // Let's try to locate the wasm relative to node_modules if served, or assume it's in a known asset path.
      // A common trick is to import the URL.
      const config = {
        // locateFile: filename => `./node_modules/sql.js/dist/${filename}` // Only works if serving node_modules (unlikely)
        // Better: fetch from a standard location we will ensure exists.
        locateFile: file => `src/assets/${file}`,
      };

      // However, we need to COPY the wasm file to src/assets for this to work.

      SQL = await initSqlJs(config);

      // Load from LocalStorage
      const storedDB = localStorage.getItem(DB_KEY);
      if (storedDB) {
        const uInt8Array = new Uint8Array(JSON.parse(storedDB));
        db = new SQL.Database(uInt8Array);
      } else {
        db = new SQL.Database();
        this.createSchema();
      }
    } catch (e) {
      console.error('Failed to init SQL DB', e);
      throw e;
    }

    // Ensure demo users exist (in case DB was preserved but users deleted or never seeded)
    await this.seedDemoUsers();
  },

  async seedDemoUsers() {
    if (!db) return;

    // Check if users table exists and has salt column
    try {
      const count = db.exec('SELECT count(*) FROM users')[0].values[0][0];

      // If users exist, assume they're already properly seeded
      if (count >= 3) return;

      const now = new Date().toISOString();

      // Import hashPassword dynamically to avoid circular dependency
      const { hashPassword } = await import('../utils/crypto.js');

      // Generate secure passwords for demo users
      const adminHash = await hashPassword('admin123');
      const testerHash = await hashPassword('test123');
      const devHash = await hashPassword('dev123');

      // Insert admin user
      db.run(
        `INSERT OR IGNORE INTO users(id, username, password, salt, name, role, status, createdAt)
                VALUES('1', 'admin', ?, ?, 'Admin User', 'Admin', 'Active', ?)`,
        [adminHash.hash, adminHash.salt, now]
      );

      // Insert tester user
      db.run(
        `INSERT OR IGNORE INTO users(id, username, password, salt, name, role, status, createdAt)
                VALUES('2', 'tester', ?, ?, 'QA Tester', 'Tester', 'Active', ?)`,
        [testerHash.hash, testerHash.salt, now]
      );

      // Insert developer user
      db.run(
        `INSERT OR IGNORE INTO users(id, username, password, salt, name, role, status, createdAt)
                VALUES('3', 'dev', ?, ?, 'Developer', 'Developer', 'Active', ?)`,
        [devHash.hash, devHash.salt, now]
      );

      this.save();
    } catch (error) {
      console.error('Failed to seed demo users:', error);
    }
  },

  createSchema() {
    // Create Tables
    db.run(`
            CREATE TABLE IF NOT EXISTS users(
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    name TEXT NOT NULL,
                    role TEXT NOT NULL,
                    status TEXT DEFAULT 'Active',
                    createdAt TEXT
                );

            CREATE TABLE IF NOT EXISTS bugs(
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    description TEXT,
                    status TEXT,
                    severity TEXT,
                    priority TEXT,
                    assignedTo TEXT,
                    createdBy TEXT,
                    createdAt TEXT,
                    updatedAt TEXT,
                    environment TEXT, --JSON
                attachments TEXT-- JSON
                );
            
            CREATE TABLE IF NOT EXISTS comments(
                    id TEXT PRIMARY KEY,
                    bugId TEXT,
                    userName TEXT,
                    user TEXT,
                    text TEXT,
                    timestamp TEXT,
                    FOREIGN KEY(bugId) REFERENCES bugs(id) ON DELETE CASCADE
                );

            CREATE TABLE IF NOT EXISTS history(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    bugId TEXT,
                    userName TEXT,
                    user TEXT,
                    action TEXT,
                    fromStatus TEXT,
                    toStatus TEXT,
                    comment TEXT,
                    timestamp TEXT,
                    FOREIGN KEY(bugId) REFERENCES bugs(id) ON DELETE CASCADE
                );

            CREATE TABLE IF NOT EXISTS notifications(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    userId TEXT,
                    message TEXT,
                    link TEXT,
                    read INTEGER, --boolean 0 / 1
                timestamp TEXT
                );

            CREATE TABLE IF NOT EXISTS meta(
                    key TEXT PRIMARY KEY,
                    value TEXT
                );
        `);

    // Seed demo users with PBKDF2 hashing
    // This will be done dynamically in seedDemoUsers() to use actual crypto
    this.save();
  },

  /**
   * Execute a SQL statement (wrapper for db.exec).
   * @param {string} sql - The SQL query as a string.
   * @param {Object} params - Optional parameters (rarely used with exec, mostly for run/prepare).
   * @returns {Object} result - The exec result object from sql.js.
   */
  exec(sql, params) {
    if (!db) throw new Error('DB not initialized');
    const res = db.exec(sql, params);
    // db.exec returns [{columns, values}]
    this.save();
    return res;
  },

  /**
   * Run a SELECT query and return results as an array of objects.
   * @param {string} sql - SQL query string with '?' placeholders.
   * @param {Array} params - Array of values to bind to placeholders.
   * @returns {Array<Object>} - List of rows as objects.
   */
  query(sql, params = []) {
    if (!db) throw new Error('DB not initialized');

    // Prepare statement for safety
    const stmt = db.prepare(sql);
    stmt.bind(params);

    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  },

  /**
   * Execute an INSERT, UPDATE, or DELETE query and save the state.
   * @param {string} sql - SQL query string.
   * @param {Array} params - Array of parameters to bind.
   */
  run(sql, params = []) {
    if (!db) throw new Error('DB not initialized');
    db.run(sql, params);
    this.save();
  },

  /**
   * Persist the current database state to localStorage.
   * Converts the WASM memory to a Uint8Array, separates into a normal Array, and stringifies.
   */
  save() {
    const data = db.export();
    // Saving Uint8Array to localStorage requires conversion
    // This is inefficient for large DBs but fine for a portfolio demo ("no excess")
    const arr = Array.from(data);
    localStorage.setItem(DB_KEY, JSON.stringify(arr));
  },
};
