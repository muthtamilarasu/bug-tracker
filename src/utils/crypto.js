/**
 * Cryptographic Utility Functions
 * Uses the Web Crypto API for secure password hashing with PBKDF2 and salts.
 */

const HASH_CONFIG = {
  algorithm: 'PBKDF2',
  iterations: 100000, // OWASP recommendation
  keyLength: 256,
  hashFunction: 'SHA-256',
};

/**
 * Generate a random salt
 * @returns {string} Hex-encoded salt
 */
function generateSalt() {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(salt)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hash a password using PBKDF2 with a salt
 * @param {string} password - The plain text password
 * @param {string} salt - Optional salt (hex string), generates new if not provided
 * @returns {Promise<{hash: string, salt: string}>} - The hash and salt
 */
export async function hashPassword(password, salt = null) {
  if (!password) {
    throw new Error('Password cannot be empty');
  }

  if (!crypto || !crypto.subtle) {
    throw new Error('Web Crypto API not available. This application requires HTTPS or localhost.');
  }

  // Generate salt if not provided
  const passwordSalt = salt || generateSalt();

  // Convert inputs to buffers
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  const saltBuffer = new Uint8Array(passwordSalt.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));

  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: HASH_CONFIG.algorithm },
    false,
    ['deriveBits']
  );

  // Derive bits using PBKDF2
  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: HASH_CONFIG.algorithm,
      salt: saltBuffer,
      iterations: HASH_CONFIG.iterations,
      hash: HASH_CONFIG.hashFunction,
    },
    keyMaterial,
    HASH_CONFIG.keyLength
  );

  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return {
    hash: hashHex,
    salt: passwordSalt,
  };
}

/**
 * Verify a password against a hash
 * @param {string} password - Plain text password to verify
 * @param {string} storedHash - The stored hash to compare against
 * @param {string} salt - The salt used for the stored hash
 * @returns {Promise<boolean>} True if password matches
 */
export async function verifyPassword(password, storedHash, salt) {
  const { hash } = await hashPassword(password, salt);
  return hash === storedHash;
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} { valid: boolean, errors: string[], strength: string }
 */
export function validatePasswordStrength(password) {
  const errors = [];
  let strength = 'weak';

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (!/[@$!%*?&#]/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&#)');
  }

  // Determine strength
  if (errors.length === 0) {
    if (password.length >= 12) {
      strength = 'strong';
    } else {
      strength = 'medium';
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    strength,
  };
}

/**
 * Generate a secure random token
 * @param {number} length - Token length in bytes (default 32)
 * @returns {string} Hex-encoded random token
 */
export function generateToken(length = 32) {
  const token = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(token)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
