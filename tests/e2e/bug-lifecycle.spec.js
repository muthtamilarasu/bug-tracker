import { test, expect } from '@playwright/test';

test.describe('Bug Lifecycle', () => {
    // Shared setup: Login as Admin
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        await page.fill('#username', 'admin');
        await page.fill('#password', 'admin123');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard.html');
    });

    test('should create, view, and delete a bug', async ({ page }) => {
        // 1. Navigate to Create Bug
        await page.click('a[href="create-bug.html"]'); // Sidebar link might still be relative, Playwright handles click
        await page.waitForURL('**/create-bug.html');

        // 2. Fill Form
        const bugTitle = `E2E Test Bug ${Date.now()}`;
        await page.fill('#title', bugTitle);
        await page.selectOption('#severity', 'Critical');
        await page.selectOption('#priority', 'High');
        await page.fill('#description', 'This is an automated test bug.');
        await page.fill('#steps', '1. Run test\n2. Verify result');
        await page.fill('#expected', 'Bug created');
        await page.fill('#actual', 'Bug creating...');
        await page.selectOption('#browser', 'Chrome');
        await page.selectOption('#os', 'Windows');
        await page.selectOption('#device', 'Desktop');

        // 3. Submit
        await page.click('button[type="submit"]');

        // 4. Verify Redirection to Detail
        await page.waitForURL('**/bug-detail.html*');

        // 5. Verify Content
        await expect(page.locator('.bug-title')).toContainText(bugTitle);
        await expect(page.locator('.severity-badge.critical')).toBeVisible();

        // 6. Delete Bug
        // Wait for delete button to be actionable
        await page.waitForSelector('#deleteBtn');

        // Handle Confirm Modal
        // Note: We implemented a custom modal, so we don't need page.on('dialog')
        await page.click('#deleteBtn');

        // Expect Modal
        await expect(page.locator('#confirmModal')).toBeVisible();
        await page.click('#confirmDeleteBtn');

        // 7. Verify Redirect to List/Dashboard
        // Detail page redirects to bugs.html usually
        await page.waitForURL('**/bugs.html');

        // 8. Verify Bug is Gone (Optional, tricky if list is paginated, but we can search if search exists)
        // For now, URL check confirms deletion flow finished.
    });

    test('should validate create bug form', async ({ page }) => {
        await page.goto('/pages/create-bug.html'); // Direct nav

        await page.click('button[type="submit"]');

        // Check for error class or toast
        await expect(page.locator('.form-error').first()).toBeVisible(); // Or specific fields
        await expect(page.locator('#title')).toHaveClass(/error/);
    });
});
