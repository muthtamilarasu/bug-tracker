import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    test('should display login page with all elements', async ({ page }) => {
        await expect(page).toHaveTitle(/Login - Bug Tracker Tool/);

        // Check form elements
        await expect(page.locator('#username')).toBeVisible();
        await expect(page.locator('#password')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();

        // Check demo credentials
        await expect(page.locator('.demo-box')).toBeVisible();
        await expect(page.getByText('admin / admin123')).toBeVisible();
        await expect(page.getByText('tester / test123')).toBeVisible();
        await expect(page.getByText('dev / dev123')).toBeVisible();
    });

    test('should show validation errors for empty fields', async ({ page }) => {
        await page.click('button[type="submit"]');

        await expect(page.locator('#usernameError')).toContainText('Username is required');
        await expect(page.locator('#passwordError')).toContainText('Password is required');
    });

    test('should login successfully with Admin credentials', async ({ page }) => {
        // Fill in credentials
        await page.fill('#username', 'admin');
        await page.fill('#password', 'admin123');

        // Submit form
        await page.click('button[type="submit"]');

        // Wait for navigation to dashboard
        await page.waitForURL('**/dashboard.html', { timeout: 5000 });

        // Verify we're on dashboard
        await expect(page).toHaveURL(/dashboard\.html/);
        await expect(page.locator('.page-title')).toContainText('Dashboard');
    });

    test('should login successfully with Tester credentials', async ({ page }) => {
        await page.fill('#username', 'tester');
        await page.fill('#password', 'test123');
        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard.html', { timeout: 5000 });
        await expect(page).toHaveURL(/dashboard\.html/);
    });

    test('should show error for invalid credentials', async ({ page }) => {
        await page.fill('#username', 'wronguser');
        await page.fill('#password', 'wrongpass');
        await page.click('button[type="submit"]');

        // Should show error toast
        await expect(page.locator('.toast-container')).toBeVisible();
        await expect(page.locator('.toast')).toContainText(/Invalid credentials/);
    });

    test('should auto-fill credentials when clicking demo role', async ({ page }) => {
        // Click admin demo button
        await page.click('.demo-item:has-text("Admin")');

        // Verify fields are filled
        await expect(page.locator('#username')).toHaveValue('admin');
        await expect(page.locator('#password')).toHaveValue('admin123');
    });

    test('should implement rate limiting after failed attempts', async ({ page }) => {
        // Attempt to login multiple times with wrong credentials
        for (let i = 0; i < 3; i++) {
            await page.fill('#username', 'admin');
            await page.fill('#password', 'wrongpassword');
            await page.click('button[type="submit"]');
            await page.waitForTimeout(500);
        }

        // Should show lockout message
        await expect(page.locator('.toast')).toContainText(/Account temporarily locked/);
    });

    test('should toggle between light and dark theme', async ({ page }) => {
        // Login first
        await page.fill('#username', 'admin');
        await page.fill('#password', 'admin123');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard.html');

        // Check current theme
        const theme1 = await page.locator('html').getAttribute('data-theme');

        // Click theme toggle
        await page.click('#themeToggleBtn');

        // Verify theme changed
        const theme2 = await page.locator('html').getAttribute('data-theme');
        expect(theme1).not.toBe(theme2);
    });

    test('should logout and redirect to login page', async ({ page }) => {
        // Login
        await page.fill('#username', 'admin');
        await page.fill('#password', 'admin123');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard.html');

        // Logout
        await page.click('#logoutBtn');

        // Should redirect to login
        await page.waitForURL('**/index.html', { timeout: 5000 });
        await expect(page).toHaveURL(/index\.html/);
    });
});
