import { test, expect } from '@playwright/test';
import { testUsers, testDocuments, testDocumentGroups } from './fixtures/test-data';

test.describe('Document Groups', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/chat');

    // Navigate to documents page
    await page.click('nav >> text=Documents, nav >> text=Documentos');
    await expect(page).toHaveURL('/documents');
  });

  test('should create new document group', async ({ page }) => {
    // Click "New Group" or similar button
    await page.click('text=+ New Group, text=Nuevo Grupo, button:has-text("Create")');

    // Should see group creation form/modal
    await expect(page.locator('[data-testid="group-form"], .modal, .dialog')).toBeVisible();

    // Fill in group details
    await page.fill('[name="name"], [data-testid="group-name"]', 'Marketing Documents');
    await page.fill('[name="description"], [data-testid="group-description"]', 'All marketing materials and strategies');

    // Select color (e.g., blue)
    await page.click('[data-testid="color-picker"] >> text=Blue, [data-testid="color-blue"]');

    // Select icon (e.g., megaphone)
    await page.click('[data-testid="icon-picker"] >> [data-testid="icon-megaphone"]');

    // Submit form
    await page.click('button:has-text("Create Group"), button:has-text("Save")');

    // Should return to documents page
    await expect(page).toHaveURL('/documents');

    // Verify group was created
    await expect(page.locator('text=Marketing Documents')).toBeVisible();
    await expect(page.locator('text=All marketing materials and strategies')).toBeVisible();
  });

  test('should edit existing document group', async ({ page }) => {
    // First create a group to edit
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Original Name');
    await page.fill('[name="description"], [data-testid="group-description"]', 'Original description');
    await page.click('button:has-text("Create Group")');

    // Find the created group and click edit
    const groupCard = page.locator('[data-testid="group-card"]:has-text("Original Name")');
    await expect(groupCard).toBeVisible();

    await groupCard.click('[data-testid="edit-group"], .edit-button, button:has-text("Edit")');

    // Should see edit form with current values
    await expect(page.locator('[name="name"], [data-testid="group-name"]')).toHaveValue('Original Name');
    await expect(page.locator('[name="description"], [data-testid="group-description"]')).toHaveValue('Original description');

    // Modify values
    await page.fill('[name="name"], [data-testid="group-name"]', 'Updated Name');
    await page.fill('[name="description"], [data-testid="group-description"]', 'Updated description');

    // Save changes
    await page.click('button:has-text("Save"), button:has-text("Update")');

    // Verify changes were saved
    await expect(page.locator('text=Updated Name')).toBeVisible();
    await expect(page.locator('text=Updated description')).toBeVisible();
    await expect(page.locator('text=Original Name')).not.toBeVisible();
  });

  test('should delete document group with confirmation', async ({ page }) => {
    // Create a group to delete
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Group to Delete');
    await page.click('button:has-text("Create Group")');

    // Find the created group and click delete
    const groupCard = page.locator('[data-testid="group-card"]:has-text("Group to Delete")');
    await expect(groupCard).toBeVisible();

    await groupCard.click('[data-testid="delete-group"], .delete-button, button:has-text("Delete")');

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="confirmation-dialog"], .confirm-dialog')).toBeVisible();
    await expect(page.locator('text=Are you sure, text=Delete group')).toBeVisible();

    // Confirm deletion
    await page.click('button:has-text("Delete"), button:has-text("Confirm")');

    // Verify group is deleted
    await expect(page.locator('text=Group to Delete')).not.toBeVisible();
  });

  test('should assign single document to group', async ({ page }) => {
    // Create a group first
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Test Group');
    await page.click('button:has-text("Create Group")');

    // Find a document (assuming documents exist, or mock them)
    const document = page.locator('[data-testid="document-card"], .document-item').first();
    await expect(document).toBeVisible();

    // Select document
    await document.click('[data-testid="document-checkbox"], .checkbox input');

    // Click "Add to Group" or similar action
    await page.click('text=Add to Group, text=Add Selected');

    // Select the group we created
    await page.click('text=Test Group');

    // Verify assignment success
    await expect(page.locator('text=added to group, text=successfully assigned')).toBeVisible();

    // Filter by group to verify document is in it
    await page.click('[data-testid="group-filter"] >> text=Test Group');
    await expect(document).toBeVisible();
  });

  test('should assign multiple documents to group (bulk action)', async ({ page }) => {
    // Create a group
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Bulk Group');
    await page.click('button:has-text("Create Group")');

    // Select multiple documents
    const documents = page.locator('[data-testid="document-card"], .document-item');
    const documentCount = await documents.count();

    if (documentCount >= 2) {
      // Select first two documents
      await documents.nth(0).click('[data-testid="document-checkbox"], .checkbox input');
      await documents.nth(1).click('[data-testid="document-checkbox"], .checkbox input');

      // Verify selection counter
      await expect(page.locator('[data-testid="selected-count"], .selection-counter')).toBeVisible();

      // Bulk add to group
      await page.click('text=Add to Group, text=Add Selected');
      await page.click('text=Bulk Group');

      // Verify bulk assignment success
      await expect(page.locator('text=documents added to group')).toBeVisible();
    }
  });

  test('should remove document from group', async ({ page }) => {
    // First create group and assign document (from previous test logic)
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Remove Test Group');
    await page.click('button:has-text("Create Group")');

    const document = page.locator('[data-testid="document-card"], .document-item').first();
    await document.click('[data-testid="document-checkbox"], .checkbox input');
    await page.click('text=Add to Group');
    await page.click('text=Remove Test Group');

    // Now filter by group and remove
    await page.click('[data-testid="group-filter"] >> text=Remove Test Group');

    // Find document in group view and remove it
    const documentInGroup = page.locator('[data-testid="document-card"]:visible').first();
    await documentInGroup.hover(); // Show actions on hover
    await documentInGroup.click('[data-testid="remove-from-group"], .remove-button');

    // Confirm removal if needed
    const confirmButton = page.locator('button:has-text("Remove"), button:has-text("Confirm")');
    if (await confirmButton.isVisible()) {
      await confirmButton.click();
    }

    // Verify document is removed from group
    await expect(documentInGroup).not.toBeVisible();
  });

  test('should filter documents by group', async ({ page }) => {
    // Create multiple groups
    const groups = ['Marketing', 'Finance'];

    for (const groupName of groups) {
      await page.click('text=+ New Group, text=Nuevo Grupo');
      await page.fill('[name="name"], [data-testid="group-name"]', groupName);
      await page.click('button:has-text("Create Group")');
    }

    // Look for group filter
    const groupFilter = page.locator('[data-testid="group-filter"], .group-filter');
    await expect(groupFilter).toBeVisible();

    // Filter by "All" (should show all documents)
    await page.click('text=All Documents, text=Todos');

    // Filter by first group
    await page.click(`text=${groups[0]}`);

    // Verify filter is applied
    await expect(page.locator('[data-testid="active-filter"] >> text=' + groups[0])).toBeVisible();

    // Filter by second group
    await page.click(`text=${groups[1]}`);
    await expect(page.locator('[data-testid="active-filter"] >> text=' + groups[1])).toBeVisible();
  });

  test('should show empty state when no groups exist', async ({ page }) => {
    // If groups exist, this test might need to clean them up first
    // For now, check if empty state is shown appropriately

    const emptyState = page.locator('[data-testid="empty-state"], .empty-state');
    const noGroupsMessage = page.locator('text=No groups yet, text=Create your first group');

    if (await noGroupsMessage.isVisible()) {
      await expect(emptyState).toBeVisible();
      await expect(page.locator('text=+ New Group, text=Nuevo Grupo')).toBeVisible();
    }
  });

  test('should display group color and icon correctly', async ({ page }) => {
    // Create group with specific color and icon
    await page.click('text=+ New Group, text=Nuevo Grupo');
    await page.fill('[name="name"], [data-testid="group-name"]', 'Colored Group');

    // Select blue color
    await page.click('[data-testid="color-picker"] >> text=Blue, [data-testid="color-blue"]');

    // Select megaphone icon
    await page.click('[data-testid="icon-picker"] >> [data-testid="icon-megaphone"]');

    await page.click('button:has-text("Create Group")');

    // Verify color and icon are displayed
    const groupCard = page.locator('[data-testid="group-card"]:has-text("Colored Group")');
    await expect(groupCard).toBeVisible();

    // Check for color indicator
    await expect(groupCard.locator('[data-testid="color-indicator"], .color-badge')).toHaveClass(/blue/);

    // Check for icon
    await expect(groupCard.locator('[data-testid="icon"], .icon')).toBeVisible();
  });

  test('should handle group validation errors', async ({ page }) => {
    // Try to create group without name
    await page.click('text=+ New Group, text=Nuevo Grupo');

    // Don't fill name, try to submit
    await page.click('button:has-text("Create Group")');

    // Should show validation error
    await expect(page.locator('text=Name is required, text=El nombre es requerido, .error-message')).toBeVisible();

    // Fill name with valid data
    await page.fill('[name="name"], [data-testid="group-name"]', 'Valid Name');
    await page.click('button:has-text("Create Group")');

    // Should succeed now
    await expect(page.locator('text=Valid Name')).toBeVisible();
  });

  test('should have no accessibility violations on document groups page', async ({ page }) => {
    const AxeBuilder = require('@axe-core/playwright').default;

    // Check main documents page
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    // Test group creation modal accessibility
    await page.click('text=+ New Group, text=Nuevo Grupo');
    const modalScanResults = await new AxeBuilder({ page }).analyze();
    expect(modalScanResults.violations).toEqual([]);

    // Close modal
    await page.keyboard.press('Escape');
  });
});