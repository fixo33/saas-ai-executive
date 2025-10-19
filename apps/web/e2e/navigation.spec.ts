import { test, expect } from '@playwright/test';
import { testUsers } from './fixtures/test-data';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/chat');
  });

  test('should have sidebar navigation between sections', async ({ page }) => {
    // Should be on chat page initially
    await expect(page).toHaveURL('/chat');

    // Click Documents link in sidebar
    await page.click('nav >> text=Documents, nav >> text=Documentos');
    await expect(page).toHaveURL('/documents');
    await expect(page.locator('text=Documents, text=Documentos')).toBeVisible();

    // Click Usage & Limits in sidebar
    await page.click('nav >> text=Usage & Limits, nav >> text=Uso y Límites');
    await expect(page).toHaveURL('/usage');
    await expect(page.locator('text=Usage & Limits, text=Uso y Límites')).toBeVisible();

    // Click Profile in sidebar
    await page.click('nav >> text=Profile, nav >> text=Perfil');
    await expect(page).toHaveURL('/profile');
    await expect(page.locator('text=Profile, text=Perfil')).toBeVisible();

    // Go back to Chat
    await page.click('nav >> text=Chat');
    await expect(page).toHaveURL('/chat');
  });

  test('should show active section highlighting in sidebar', async ({ page }) => {
    const navigationTests = [
      { page: '/chat', expectedActive: 'Chat' },
      { page: '/documents', expectedActive: 'Documents, Documentos' },
      { page: '/usage', expectedActive: 'Usage & Limits, Uso y Límites' },
      { page: '/profile', expectedActive: 'Profile, Perfil' },
    ];

    for (const { page: route, expectedActive } of navigationTests) {
      await page.goto(route);

      // Check that the current page is highlighted
      const activeElement = page.locator('nav >> [aria-current="page"]');
      await expect(activeElement).toBeVisible();
      await expect(activeElement).toContainText(expectedActive);
    }
  });

  test('should have mobile sidebar toggle functionality', async ({ page }) => {
    // Simulate mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Sidebar should be collapsed initially on mobile
    const sidebar = page.locator('[data-testid="sidebar"], .sidebar, nav');
    await expect(sidebar).toHaveClass(/collapsed|hidden|mobile/);

    // Click hamburger menu to open sidebar
    await page.click('[data-testid="mobile-menu-toggle"], .hamburger, button[aria-label="Menu"]');

    // Sidebar should now be visible
    await expect(sidebar).not.toHaveClass(/collapsed|hidden/);

    // Click outside or on close button to close sidebar
    await page.keyboard.press('Escape');
    // Alternative: await page.click('[data-testid="sidebar-overlay"]');

    // Sidebar should be hidden again
    await expect(sidebar).toHaveClass(/collapsed|hidden|mobile/);
  });

  test('should display recent chat sessions in sidebar', async ({ page }) => {
    // Look for recent chat sessions section
    const recentChats = page.locator('[data-testid="recent-chats"], .recent-chats, .chat-history');
    await expect(recentChats).toBeVisible();

    // Check for "Recent Chats" or similar heading
    await expect(page.locator('text=Recent Chats, text=Chats Recientes, text=Chat History')).toBeVisible();

    // There should be a "New Chat" button
    const newChatButton = page.locator('[data-testid="new-chat-button"], button:has-text("New Chat"), button:has-text("Nuevo Chat")');
    await expect(newChatButton).toBeVisible();
  });

  test('should create new chat session when clicking New Chat button', async ({ page }) => {
    // Get current URL to verify change
    const currentUrl = page.url();

    // Click New Chat button
    await page.click('[data-testid="new-chat-button"], button:has-text("New Chat"), button:has-text("Nuevo Chat")');

    // Should navigate to new chat session (might have new URL or just clear the interface)
    await page.waitForTimeout(1000); // Wait for navigation

    // Verify chat interface is ready for new conversation
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await expect(chatInput).toBeVisible();
  });

  test('should have working user dropdown menu', async ({ page }) => {
    // Click user dropdown
    await page.click('[data-testid="user-dropdown"], .user-avatar, button[aria-label="User menu"]');

    // Dropdown menu should be visible
    const dropdown = page.locator('[data-testid="user-menu"], .user-menu, .dropdown-menu');
    await expect(dropdown).toBeVisible();

    // Should contain Profile, Settings, Logout options
    await expect(page.locator('text=Profile, text=Perfil')).toBeVisible();
    await expect(page.locator('text=Logout, text=Cerrar sesión')).toBeVisible();
  });

  test('should redirect to /chat when clicking logo', async ({ page }) => {
    // Navigate to a different page first
    await page.goto('/documents');

    // Click logo/brand
    await page.click('[data-testid="logo"], .logo, .brand, a[aria-label="Home"]');

    // Should redirect to chat page
    await expect(page).toHaveURL('/chat');
  });

  test('should have working language selector', async ({ page }) => {
    // Look for language selector
    const languageSelector = page.locator('[data-testid="language-selector"], .language-selector, select[name="language"]');
    if (await languageSelector.isVisible()) {
      // Click language selector
      await languageSelector.click();

      // Should show language options
      await expect(page.locator('text=English')).toBeVisible();
      await expect(page.locator('text=Español')).toBeVisible();

      // Select Spanish
      await page.click('text=Español');

      // Wait for language change
      await page.waitForTimeout(1000);

      // Verify some text is now in Spanish (e.g., "Chat" might become "Chat" still, but check other elements)
      const spanishText = page.locator('text=Documentos, text=Perfil, text=Uso y Límites');
      await expect(spanishText.first()).toBeVisible();
    }
  });

  test('should have no accessibility violations on navigation', async ({ page }) => {
    // Test navigation accessibility
    const AxeBuilder = require('@axe-core/playwright').default;

    // Check main navigation page
    await page.goto('/chat');
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    // Test keyboard navigation
    await page.keyboard.press('Tab');
    let focused = await page.locator(':focus');
    expect(await focused.count()).toBeGreaterThan(0);

    // Test Tab through navigation elements
    let tabCount = 0;
    while (tabCount < 10) { // Prevent infinite loop
      await page.keyboard.press('Tab');
      focused = await page.locator(':focus');
      if (await focused.count() === 0) break;
      tabCount++;
    }
  });

  test('should handle navigation properly on different screen sizes', async ({ page }) => {
    const viewports = [
      { width: 1920, height: 1080 }, // Desktop
      { width: 768, height: 1024 },  // Tablet
      { width: 375, height: 667 },   // Mobile
    ];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.goto('/chat');

      // Sidebar should be visible and functional
      const sidebar = page.locator('[data-testid="sidebar"], .sidebar, nav');
      await expect(sidebar).toBeVisible();

      // Test navigation to documents
      await page.click('nav >> text=Documents, nav >> text=Documentos');
      await expect(page).toHaveURL('/documents');

      // Go back to chat
      await page.goto('/chat');
    }
  });
});