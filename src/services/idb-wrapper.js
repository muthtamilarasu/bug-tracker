/**
 * IDB Wrapper - Promise-based IndexedDB wrapper
 * Handles the low-level IndexedDB operations
 */

const DB_NAME = 'BugTrackerDB';
const DB_VERSION = 2;
export const STORES = {
  BUGS: 'bugs',
  META: 'meta',
  NOTIFICATIONS: 'notifications',
};

let db = null;

/**
 * Open Database
 * @returns {Promise<IDBDatabase>}
 */
export function open() {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = event => {
      const db = event.target.result;

      // Create object stores if they don't exist
      if (!db.objectStoreNames.contains(STORES.BUGS)) {
        // Create bugs store with 'id' as keyPath
        db.createObjectStore(STORES.BUGS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.META)) {
        // Create meta store with generic key
        db.createObjectStore(STORES.META);
      }

      if (!db.objectStoreNames.contains(STORES.NOTIFICATIONS)) {
        const notifStore = db.createObjectStore(STORES.NOTIFICATIONS, {
          keyPath: 'id',
          autoIncrement: true,
        });
        notifStore.createIndex('userId', 'userId', { unique: false });
      }
    };

    request.onsuccess = event => {
      db = event.target.result;
      resolve(db);
    };

    request.onerror = event => {
      reject(`IndexedDB error: ${event.target.error}`);
    };
  });
}

/**
 * Get all items from a store
 * @param {string} storeName
 * @returns {Promise<Array>}
 */
export async function getAll(storeName) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get single item by key
 * @param {string} storeName
 * @param {string} key
 * @returns {Promise<any>}
 */
export async function get(storeName, key) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Add or Update item
 * @param {string} storeName
 * @param {any} item
 * @param {string} [key] - Optional key if not using keyPath
 * @returns {Promise<any>}
 */
export async function put(storeName, item, key) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = key ? store.put(item, key) : store.put(item);

    request.onsuccess = () => resolve(item);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Delete item
 * @param {string} storeName
 * @param {string} key
 * @returns {Promise<boolean>}
 */
export async function deleteItem(storeName, key) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(key);

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Clear store
 * @param {string} storeName
 * @returns {Promise<boolean>}
 */
export async function clear(storeName) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.clear();

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
}

export const IDB = {
  open,
  getAll,
  get,
  put,
  delete: deleteItem,
  clear,
  STORES,
};
