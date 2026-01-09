/**
 * Encryption Utilities
 * Uses Web Crypto API for secure client-side encryption
 * WARNING: Client-side encryption has limitations - use for sensitive UI data only
 */

const ENCRYPTION_CONFIG = {
  algorithm: 'AES-GCM',
  keyLength: 256,
  ivLength: 12,
  saltLength: 16,
  iterations: 100000,
};

/**
 * Derive encryption key from password using PBKDF2
 * @param {string} password - Master password
 * @param {Uint8Array} salt - Salt for key derivation
 * @returns {Promise<CryptoKey>} Derived encryption key
 */
async function deriveKey(password, salt) {
  const encoder = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: ENCRYPTION_CONFIG.iterations,
      hash: 'SHA-256',
    },
    passwordKey,
    {
      name: ENCRYPTION_CONFIG.algorithm,
      length: ENCRYPTION_CONFIG.keyLength,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt data using AES-GCM
 * @param {string} data - Data to encrypt
 * @param {string} password - Encryption password
 * @returns {Promise<string>} Base64-encoded encrypted data with IV and salt
 */
export async function encrypt(data, password) {
  if (!crypto || !crypto.subtle) {
    throw new Error('Web Crypto API not available. Use HTTPS.');
  }

  // Generate random salt and IV
  const salt = crypto.getRandomValues(new Uint8Array(ENCRYPTION_CONFIG.saltLength));
  const iv = crypto.getRandomValues(new Uint8Array(ENCRYPTION_CONFIG.ivLength));

  // Derive key
  const key = await deriveKey(password, salt);

  // Encrypt
  const encoder = new TextEncoder();
  const encrypted = await crypto.subtle.encrypt(
    {
      name: ENCRYPTION_CONFIG.algorithm,
      iv,
    },
    key,
    encoder.encode(data)
  );

  // Combine salt + IV + encrypted data
  const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(encrypted), salt.length + iv.length);

  // Convert to base64
  return btoa(String.fromCharCode(...combined));
}

/**
 * Decrypt data using AES-GCM
 * @param {string} encryptedData - Base64-encoded encrypted data
 * @param {string} password - Decryption password
 * @returns {Promise<string>} Decrypted data
 */
export async function decrypt(encryptedData, password) {
  if (!crypto || !crypto.subtle) {
    throw new Error('Web Crypto API not available. Use HTTPS.');
  }

  // Decode from base64
  const combined = new Uint8Array(
    atob(encryptedData)
      .split('')
      .map(c => c.charCodeAt(0))
  );

  // Extract salt, IV, and encrypted data
  const salt = combined.slice(0, ENCRYPTION_CONFIG.saltLength);
  const iv = combined.slice(
    ENCRYPTION_CONFIG.saltLength,
    ENCRYPTION_CONFIG.saltLength + ENCRYPTION_CONFIG.ivLength
  );
  const encrypted = combined.slice(ENCRYPTION_CONFIG.saltLength + ENCRYPTION_CONFIG.ivLength);

  // Derive key
  const key = await deriveKey(password, salt);

  // Decrypt
  const decrypted = await crypto.subtle.decrypt(
    {
      name: ENCRYPTION_CONFIG.algorithm,
      iv,
    },
    key,
    encrypted
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

/**
 * Generate a secure random encryption key
 * @returns {string} Random base64-encoded key
 */
export function generateEncryptionKey() {
  const key = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...key));
}

/**
 * Secure session storage with encryption
 */
export const SecureStorage = {
  /**
   * Get encryption password from environment or generate one
   */
  getPassword() {
    // In production, this should come from environment variable or user input
    // For demo purposes, we use a fixed key (not recommended for real production)
    return import.meta.env.VITE_ENCRYPTION_KEY || 'demo-encryption-key-change-in-production';
  },

  /**
   * Store encrypted data
   */
  async setItem(key, value) {
    const password = this.getPassword();
    const encrypted = await encrypt(JSON.stringify(value), password);
    localStorage.setItem(key, encrypted);
  },

  /**
   * Retrieve and decrypt data
   */
  async getItem(key) {
    const encrypted = localStorage.getItem(key);
    if (!encrypted) {
      return null;
    }

    try {
      const password = this.getPassword();
      const decrypted = await decrypt(encrypted, password);
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('Decryption failed:', error);
      return null;
    }
  },

  /**
   * Remove item
   */
  removeItem(key) {
    localStorage.removeItem(key);
  },

  /**
   * Clear all items
   */
  clear() {
    localStorage.clear();
  },
};
