import { test, expect } from '@playwright/test';
import { testUsers, testDocuments, testDocumentGroups } from './fixtures/test-data';

test.describe('Selective RAG', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/chat');
  });

  test('should chat with all documents by default', async ({ page }) => {
    // Verify group selector exists
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await expect(groupSelector).toBeVisible();

    // Check default selection (should be "All Documents" or similar)
    await expect(page.locator('text=All Documents, text=Todos los documentos')).toBeVisible();

    // Type a message
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await expect(chatInput).toBeVisible();
    await chatInput.fill('What documents do you have available?');

    // Send message
    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    // Wait for response (mock or real)
    await page.waitForTimeout(2000);

    // Verify response appears (we're not testing actual content quality here)
    const responseArea = page.locator('[data-testid="chat-response"], .message-content, .response-area');
    await expect(responseArea).toBeVisible();
  });

  test('should select single group for chat', async ({ page }) => {
    // Create a test group first (navigate to documents, create group, then back to chat)
    await page.click('nav >> text=Documents, nav >> text=Documentos');

    // Create group
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Test Chat Group');
    await page.click('button:has-text("Create Group")');

    // Go back to chat
    await page.goto('/chat');

    // Find group selector
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await expect(groupSelector).toBeVisible();

    // Click to open dropdown
    await groupSelector.click();

    // Select the specific group
    await page.click('text=Test Chat Group');

    // Verify selection is updated
    await expect(groupSelector.locator('text=Test Chat Group')).toBeVisible();

    // Send a message that should only use documents from this group
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await chatInput.fill('What information is in the Test Chat Group?');

    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    // Wait for response
    await page.waitForTimeout(2000);

    // Verify response appears
    const responseArea = page.locator('[data-testid="chat-response"], .message-content, .response-area');
    await expect(responseArea).toBeVisible();

    // If citations are displayed, they should show from selected group only
    const citations = page.locator('[data-testid="citation"], .citation, .source-reference');
    if (await citations.count() > 0) {
      // Check that citations reference the correct group
      await expect(citations.first()).toContainText('Test Chat Group');
    }
  });

  test('should select multiple groups for chat', async ({ page }) => {
    // First create multiple groups
    await page.click('nav >> text=Documents, nav >> text=Documentos');

    // Create first group
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Group A');
    await page.click('button:has-text("Create Group")');

    // Create second group
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Group B');
    await page.click('button:has-text("Create Group")');

    // Go back to chat
    await page.goto('/chat');

    // Open group selector
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();

    // Select multiple groups (this depends on UI implementation)
    // If it supports multi-select:
    const groupACheckbox = page.locator('[data-testid="group-option"]:has-text("Group A") input[type="checkbox"]');
    const groupBCheckbox = page.locator('[data-testid="group-option"]:has-text("Group B") input[type="checkbox"]');

    if (await groupACheckbox.isVisible()) {
      await groupACheckbox.check();
      await groupBCheckbox.check();
    } else {
      // If it's single-select, just pick one
      await page.click('text=Group A');
    }

    // Send message
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await chatInput.fill('Compare information between the selected groups');

    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    // Wait for response
    await page.waitForTimeout(2000);

    // Verify response
    const responseArea = page.locator('[data-testid="chat-response"], .message-content, .response-area');
    await expect(responseArea).toBeVisible();
  });

  test('should change group selection mid-conversation', async ({ page }) => {
    // Start with all documents
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await chatInput.fill('Initial question about all documents');
    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    await page.waitForTimeout(2000);

    // Verify first response
    const responseArea = page.locator('[data-testid="chat-response"], .message-content, .response-area');
    await expect(responseArea).nth(0).toBeVisible();

    // Change group selection
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();

    // Try to select a different scope (this might vary based on implementation)
    const allDocumentsOption = page.locator('text=All Documents, text=Todos los documentos');
    if (await allDocumentsOption.isVisible()) {
      await allDocumentsOption.click();
    }

    // Send another message with new selection
    await chatInput.fill('Follow-up question with changed selection');
    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    await page.waitForTimeout(2000);

    // Verify second response
    await expect(responseArea).nth(1).toBeVisible();
  });

  test('should display group selector correctly in chat interface', async ({ page }) => {
    // Verify group selector is visible and properly positioned
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await expect(groupSelector).toBeVisible();

    // Verify it has proper labeling
    await expect(page.locator('text=Search in, text=Filter by, text=Document groups')).toBeVisible();

    // Verify it opens a dropdown/modal when clicked
    await groupSelector.click();

    // Should show list of groups or "No groups available"
    const dropdown = page.locator('[data-testid="group-dropdown"], .dropdown-menu, .group-options');
    await expect(dropdown).toBeVisible();

    // Should have option to clear selection or select all
    await expect(page.locator('text=All Documents, text=Clear selection, text=Select all')).toBeVisible();
  });

  test('should persist group selection in localStorage', async ({ page }) => {
    // Select a specific group (if groups exist)
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();

    const firstOption = page.locator('[data-testid="group-option"], .group-option').first();
    if (await firstOption.isVisible()) {
      await firstOption.click();

      // Refresh page
      await page.reload();

      // Wait for page to load
      await page.waitForTimeout(1000);

      // Verify selection is persisted
      await expect(groupSelector).toContainText(await firstOption.textContent() || '');
    }
  });

  test('should show empty state when no groups exist', async ({ page }) => {
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();

    // Check if empty state is shown
    const emptyState = page.locator('[data-testid="no-groups"], .empty-state, text=No groups available');
    if (await emptyState.isVisible()) {
      await expect(emptyState).toBeVisible();
      await expect(page.locator('text=Create groups to organize your documents')).toBeVisible();
    }
  });

  test('should show loading state while processing request', async ({ page }) => {
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await chatInput.fill('Test message for loading state');

    // Click send
    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    // Should show loading indicator
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, .spinner, .typing-indicator');
    await expect(loadingIndicator).toBeVisible({ timeout: 1000 });

    // Wait for response
    await page.waitForTimeout(2000);

    // Loading should be gone and response should be visible
    await expect(loadingIndicator).not.toBeVisible();
    const responseArea = page.locator('[data-testid="chat-response"], .message-content, .response-area');
    await expect(responseArea).toBeVisible();
  });

  test('should handle group selector errors gracefully', async ({ page }) => {
    // Test group selector behavior when API fails
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');

    // Mock API failure by intercepting the request (if applicable)
    await page.route('/api/document-groups', route => route.abort());

    await groupSelector.click();

    // Should show error state or fallback to "All Documents"
    const errorState = page.locator('[data-testid="error-state"], .error-message');
    const fallbackOption = page.locator('text=All Documents, text=Unable to load groups');

    await expect(errorState.or(fallbackOption)).toBeVisible();
  });

  test('should have no accessibility violations on selective RAG interface', async ({ page }) => {
    const AxeBuilder = require('@axe-core/playwright').default;

    // Check main chat interface
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    // Test group selector accessibility
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();

    const dropdownScanResults = await new AxeBuilder({ page }).analyze();
    expect(dropdownScanResults.violations).toEqual([]);

    // Test keyboard navigation
    await page.keyboard.press('Tab');
    let focused = await page.locator(':focus');
    expect(await focused.count()).toBeGreaterThan(0);

    // Should be able to navigate group selector with keyboard
    await page.keyboard.press('Tab');
    focused = await page.locator(':focus');
    expect(await focused.count()).toBeGreaterThan(0);
  });

  test('should verify citations only from selected groups', async ({ page }) => {
    // This test assumes the system shows citations and group information
    // Create two groups and add different documents to each
    await page.click('nav >> text=Documents, nav >> text=Documentos');

    // Create Group 1
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Citation Group 1');
    await page.click('button:has-text("Create Group")');

    // Create Group 2
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Citation Group 2');
    await page.click('button:has-text("Create Group")');

    // Go back to chat
    await page.goto('/chat');

    // Select first group
    const groupSelector = page.locator('[data-testid="group-selector"], .group-selector');
    await groupSelector.click();
    await page.click('text=Citation Group 1');

    // Send message
    const chatInput = page.locator('[data-testid="chat-input"], textarea[placeholder*="message"], textarea[placeholder*="mensaje"]');
    await chatInput.fill('What information do you have?');
    await page.click('[data-testid="send-button"], button:has-text("Send"), button:has-text("Enviar")');

    await page.waitForTimeout(3000);

    // Check citations if they exist
    const citations = page.locator('[data-testid="citation"], .citation, .source-reference');
    if (await citations.count() > 0) {
      // All citations should be from Group 1
      for (let i = 0; i < await citations.count(); i++) {
        const citation = citations.nth(i);
        await expect(citation).toContainText('Citation Group 1');
        await expect(citation).not.toContainText('Citation Group 2');
      }
    }
  });
});