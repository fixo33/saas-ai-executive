import { test, expect } from '@playwright/test';
import { testUsers } from './fixtures/test-data';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    // Clear any existing session
    await page.context().clearCookies();
  });

  test('should redirect to /chat after successful login - Epic 7 behavior', async ({ page }) => {
    await page.goto('/en/login');

    // Verify login page loads
    await expect(page).toHaveURL(/.*login/);

    // Fill in login form
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);

    // Submit login
    await page.click('button[type="submit"]');

    // Wait for redirect to /chat (Epic 7 chat-first routing)
    await expect(page).toHaveURL(/.*chat/);

    // Verify chat interface loads
    await expect(page.locator('h1, h2, .chat-header, [data-testid="chat-interface"]')).toBeVisible();
    await expect(page.locator('text=Chat')).toBeVisible();
  });

  test('should logout correctly and clear JWT', async ({ page }) => {
    // First login
    await page.goto('/en/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*chat/);

    // Click user dropdown
    await page.click('[data-testid="user-dropdown"], .user-avatar, button[aria-label="User menu"]');

    // Click logout
    await page.click('text=Logout, text=Cerrar sesión');

    // Should redirect to login page
    await expect(page).toHaveURL(/.*login/);

    // Verify logout by trying to access protected route
    await page.goto('/en/chat');
    await expect(page).toHaveURL(/.*login/);
  });

  test('should redirect to login when accessing protected routes without authentication', async ({ page }) => {
    const protectedRoutes = ['/en/chat', '/en/documents', '/en/profile', '/en/usage'];

    for (const route of protectedRoutes) {
      await page.goto(route);
      // Should redirect to login page
      await expect(page).toHaveURL(/.*login/);
    }
  });

  test('should persist JWT token across page reloads', async ({ page }) => {
    // Login
    await page.goto('/en/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*chat/);

    // Reload page
    await page.reload();

    // Should still be logged in and on chat page
    await expect(page).toHaveURL(/.*chat/);
    await expect(page.locator('text=Chat')).toBeVisible();
  });

  test('should display validation errors for invalid credentials', async ({ page }) => {
    await page.goto('/en/login');

    // Fill in invalid credentials
    await page.fill('[name="email"]', 'invalid@example.com');
    await page.fill('[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Should stay on login page and show error
    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('text=Invalid credentials, text=Credenciales inválidas, .error-message')).toBeVisible();
  });

  test('should have no accessibility violations on login page', async ({ page }) => {
    await page.goto('/en/login');

    const AxeBuilder = require('@axe-core/playwright').default;
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});