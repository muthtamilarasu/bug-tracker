import { describe, it, expect, beforeEach } from 'vitest';
import { hashPassword, verifyPassword, validatePasswordStrength, generateToken } from '../../src/utils/crypto.js';

describe('Crypto Utils', () => {
    describe('hashPassword', () => {
        it('should hash a password with PBKDF2', async () => {
            const password = 'TestPassword123!';
            const result = await hashPassword(password);

            expect(result).toHaveProperty('hash');
            expect(result).toHaveProperty('salt');
            expect(result.hash).toHaveLength(64); // 256 bits = 64 hex chars
            expect(result.salt).toHaveLength(32); // 16 bytes = 32 hex chars
        });

        it('should generate different salts for same password', async () => {
            const password = 'TestPassword123!';
            const result1 = await hashPassword(password);
            const result2 = await hashPassword(password);

            expect(result1.salt).not.toBe(result2.salt);
            expect(result1.hash).not.toBe(result2.hash);
        });

        it('should use provided salt when given', async () => {
            const password = 'TestPassword123!';
            const customSalt = 'abcd1234abcd1234abcd1234abcd1234';
            const result1 = await hashPassword(password, customSalt);
            const result2 = await hashPassword(password, customSalt);

            expect(result1.salt).toBe(customSalt);
            expect(result2.salt).toBe(customSalt);
            expect(result1.hash).toBe(result2.hash);
        });

        it('should throw error for empty password', async () => {
            await expect(hashPassword('')).rejects.toThrow('Password cannot be empty');
        });
    });

    describe('verifyPassword', () => {
        it('should verify correct password', async () => {
            const password = 'TestPassword123!';
            const { hash, salt } = await hashPassword(password);
            const isValid = await verifyPassword(password, hash, salt);

            expect(isValid).toBe(true);
        });

        it('should reject incorrect password', async () => {
            const password = 'TestPassword123!';
            const { hash, salt } = await hashPassword(password);
            const isValid = await verifyPassword('WrongPassword123!', hash, salt);

            expect(isValid).toBe(false);
        });
    });

    describe('validatePasswordStrength', () => {
        it('should accept strong password', () => {
            const result = validatePasswordStrength('StrongP@ss123');

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.strength).toBe('medium');
        });

        it('should accept very strong password', () => {
            const result = validatePasswordStrength('VeryStrongP@ssw0rd!');

            expect(result.valid).toBe(true);
            expect(result.strength).toBe('strong');
        });

        it('should reject short password', () => {
            const result = validatePasswordStrength('Short1!');

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must be at least 8 characters long');
        });

        it('should reject password without uppercase', () => {
            const result = validatePasswordStrength('lowercase123!');

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain at least one uppercase letter');
        });

        it('should reject password without lowercase', () => {
            const result = validatePasswordStrength('UPPERCASE123!');

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain at least one lowercase letter');
        });

        it('should reject password without number', () => {
            const result = validatePasswordStrength('NoNumbers!');

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain at least one number');
        });

        it('should reject password without special character', () => {
            const result = validatePasswordStrength('NoSpecial123');

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Password must contain at least one special character (@$!%*?&#)');
        });
    });

    describe('generateToken', () => {
        it('should generate random hex token', () => {
            const token = generateToken();

            expect(token).toHaveLength(64); // 32 bytes = 64 hex chars
            expect(token).toMatch(/^[0-9a-f]+$/);
        });

        it('should generate tokens of custom length', () => {
            const token = generateToken(16);

            expect(token).toHaveLength(32); // 16 bytes = 32 hex chars
        });

        it('should generate different tokens each time', () => {
            const token1 = generateToken();
            const token2 = generateToken();

            expect(token1).not.toBe(token2);
        });
    });
});
