import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Auth } from '../../src/services/auth.js';
import { Storage } from '../../src/services/storage.js';

// Mock Storage
vi.mock('../../src/services/storage.js', () => ({
    Storage: {
        authenticateUser: vi.fn(),
        init: vi.fn(),
    }
}));

describe('Auth Service', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    it('should login successfully with valid credentials', async () => {
        const mockUser = {
            username: 'testuser',
            role: 'Tester',
            name: 'Test User'
        };

        Storage.authenticateUser.mockResolvedValue(mockUser);

        const result = await Auth.login('testuser', 'password');

        expect(result.success).toBe(true);
        expect(result.user).toEqual(expect.objectContaining({
            username: 'testuser',
            role: 'Tester'
        }));
        expect(localStorage.getItem('bugTrackerSession')).toBeTruthy();
    });

    it('should fail login with invalid credentials', async () => {
        Storage.authenticateUser.mockResolvedValue(null);

        const result = await Auth.login('wrong', 'pass');

        expect(result.success).toBe(false);
        expect(result.field).toBe('credentials');
        expect(localStorage.getItem('bugTrackerSession')).toBeNull();
    });

    it('should lockout user after 3 failed attempts', async () => {
        Storage.authenticateUser.mockResolvedValue(null);

        // 3 failed attempts
        await Auth.login('user', 'pass');
        await Auth.login('user', 'pass');
        const thirdAttempt = await Auth.login('user', 'pass');

        expect(thirdAttempt.message).toContain('locked');

        // 4th attempt should be locked out immediately
        const fourthAttempt = await Auth.login('user', 'pass');
        expect(fourthAttempt.message).toContain('temporarily locked');
    });

    it('should logout correctly', async () => {
        // Setup session
        const session = { username: 'user', role: 'Dev' };
        localStorage.setItem('bugTrackerSession', JSON.stringify(session));

        // Mock window.location
        delete window.location;
        window.location = { href: '' };

        Auth.logout();

        expect(localStorage.getItem('bugTrackerSession')).toBeNull();
        expect(window.location.href).toBe('/index.html');
    });
});
