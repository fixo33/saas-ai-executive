import { test, expect } from '@playwright/test';
import { testUsers, stripeTestCards } from './fixtures/test-data';

test.describe('Stripe Checkout', () => {
  test.beforeEach(async ({ page }) => {
    // Login as trial user
    await page.goto('/login');
    await page.fill('[name="email"]', testUsers[0].email);
    await page.fill('[name="password"]', testUsers[0].password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/chat');
  });

  test('should show Upgrade button for trial user', async ({ page }) => {
    // Navigate to profile page
    await page.click('nav >> text=Profile, nav >> text=Perfil');
    await expect(page).toHaveURL('/profile');

    // Should show upgrade button or banner
    const upgradeButton = page.locator('text=Upgrade to Premium, text=Actualizar a Premium, [data-testid="upgrade-button"]');
    await expect(upgradeButton).toBeVisible();

    // Should show trial status
    await expect(page.locator('text=Trial, text=Prueba, text=Free')).toBeVisible();
  });

  test('should redirect to Stripe Checkout when clicking Upgrade', async ({ page }) => {
    // Navigate to profile and click upgrade
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium, [data-testid="upgrade-button"]');

    // Should navigate to Stripe Checkout
    await expect(page).toHaveURL(/checkout\.stripe\.com/);

    // Should see Stripe checkout form
    await expect(page.locator('form')).toBeVisible();
    await expect(page.locator('input[name="cardNumber"]')).toBeVisible();
    await expect(page.locator('input[name="cardExpiry"]')).toBeVisible();
    await expect(page.locator('input[name="cardCvc"]')).toBeVisible();
  });

  test('should complete checkout with test card successfully', async ({ page }) => {
    // Start checkout
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    // Wait for Stripe Checkout to load
    await page.waitForURL(/checkout\.stripe\.com/);

    // Fill in test card details
    await page.fill('input[name="cardNumber"]', stripeTestCards.success);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');
    await page.fill('input[name="billingName"]', 'Test User');

    // Fill billing address if required
    const emailField = page.locator('input[name="email"], input[type="email"]');
    if (await emailField.isVisible()) {
      await emailField.fill(testUsers[0].email);
    }

    // Submit payment
    await page.click('button[type="submit"], button:has-text("Pay"), button:has-text("Pagar")');

    // Wait for payment processing
    await page.waitForTimeout(3000);

    // Should redirect to success page
    await expect(page).toHaveURL(/success|payment-success|thank-you/);

    // Should show success message
    await expect(page.locator('text=Payment successful, text=Thank you, text=Subscription activated')).toBeVisible();
  });

  test('should handle declined payment correctly', async ({ page }) => {
    // Start checkout
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    await page.waitForURL(/checkout\.stripe\.com/);

    // Use declined test card
    await page.fill('input[name="cardNumber"]', stripeTestCards.decline);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');
    await page.fill('input[name="billingName"]', 'Test User');

    // Submit payment
    await page.click('button[type="submit"], button:has-text("Pay")');

    // Should show error message
    await expect(page.locator('text=declined, text=payment failed, text=insufficient funds')).toBeVisible();
  });

  test('should activate subscription after successful payment via webhook', async ({ page }) => {
    // This test requires webhook handling to be working locally
    // Complete successful checkout first
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    await page.waitForURL(/checkout\.stripe\.com/);

    await page.fill('input[name="cardNumber"]', stripeTestCards.success);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');
    await page.fill('input[name="billingName"]', 'Test User');

    await page.click('button[type="submit"]');

    // Wait for redirect back to app
    await page.waitForURL(/localhost:3000/);

    // Wait for webhook to process (this might take a few seconds)
    await page.waitForTimeout(5000);

    // Check profile page for premium status
    await page.goto('/profile');

    // Should show premium status
    await expect(page.locator('text=Premium, text=Active')).toBeVisible();
    await expect(page.locator('text=Status: Active, text=Estado: Activo')).toBeVisible();

    // Should show "Manage Subscription" instead of "Upgrade"
    await expect(page.locator('text=Manage Subscription, text=Gestionar suscripción, [data-testid="manage-subscription"]')).toBeVisible();
    await expect(page.locator('text=Upgrade to Premium')).not.toBeVisible();
  });

  test('should open customer portal for premium user', async ({ page }) => {
    // This test assumes user is already premium
    // In real implementation, you might need to create a premium user first

    await page.goto('/profile');

    const manageButton = page.locator('text=Manage Subscription, text=Gestionar suscripción, [data-testid="manage-subscription"]');
    if (await manageButton.isVisible()) {
      await manageButton.click();

      // Should open Stripe Customer Portal
      await expect(page).toHaveURL(/billing\.stripe\.com|customer\.stripe\.com/);

      // Should see customer portal options
      await expect(page.locator('text=Update payment method, text=Cancel subscription, text=Subscription details')).toBeVisible();
    }
  });

  test('should handle subscription cancellation flow', async ({ page }) => {
    // This test assumes access to customer portal
    await page.goto('/profile');

    const manageButton = page.locator('text=Manage Subscription, text=Gestionar suscripción, [data-testid="manage-subscription"]');
    if (await manageButton.isVisible()) {
      await manageButton.click();

      // In customer portal, find cancellation option
      await page.waitForURL(/billing\.stripe\.com|customer\.stripe\.com/);

      const cancelOption = page.locator('text=Cancel subscription, text=Cancelar suscripción');
      if (await cancelOption.isVisible()) {
        await cancelOption.click();

        // Should show cancellation confirmation
        await expect(page.locator('text=Are you sure, text=Confirm cancellation')).toBeVisible();

        // Confirm cancellation
        await page.click('button:has-text("Confirm"), button:has-text("Cancel subscription")');

        // Should show cancellation success
        await expect(page.locator('text=Subscription cancelled, text=Will expire')).toBeVisible();

        // Return to app
        await page.goto('/profile');

        // Should show cancelled status
        await expect(page.locator('text=Cancelled, text=Canceled, text=Will expire')).toBeVisible();
      }
    }
  });

  test('should display pricing information correctly', async ({ page }) => {
    await page.goto('/profile');

    // Should show pricing details on upgrade button/banner
    const upgradeButton = page.locator('[data-testid="upgrade-button"]');
    if (await upgradeButton.isVisible()) {
      await expect(upgradeButton).toContainText('$'); // Price symbol
      await expect(upgradeButton).toContainText('/month'); // Billing period
    }

    await upgradeButton.click();

    // On Stripe Checkout page, should show order summary
    await page.waitForURL(/checkout\.stripe\.com/);

    const orderSummary = page.locator('[data-testid="order-summary"], .order-summary');
    if (await orderSummary.isVisible()) {
      await expect(orderSummary).toContainText('Premium');
      await expect(orderSummary).toContainText('$');
    }
  });

  test('should handle 3D Secure authentication if required', async ({ page }) => {
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    await page.waitForURL(/checkout\.stripe\.com/);

    // Use card that requires 3D Secure
    await page.fill('input[name="cardNumber"]', stripeTestCards.requires3ds);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');
    await page.fill('input[name="billingName"]', 'Test User');

    await page.click('button[type="submit"]');

    // If 3D Secure is triggered, should redirect to authentication page
    // In test mode, this might auto-complete or show mock interface
    const threeDSFrame = page.locator('iframe[src*="3ds"], .challenge-frame');
    if (await threeDSFrame.isVisible()) {
      // Complete 3D Secure authentication (this is test mode specific)
      // The exact implementation depends on Stripe's test setup
      await page.frameLocator('iframe').locator('button:has-text("Complete"), button:has-text("Submit")').click();
    }

    // Should complete successfully after authentication
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/success|localhost:3000/);
  });

  test('should show error handling for payment failures', async ({ page }) => {
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    await page.waitForURL(/checkout\.stripe\.com/);

    // Use insufficient funds card
    await page.fill('input[name="cardNumber"]', stripeTestCards.insufficientFunds);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');

    await page.click('button[type="submit"]');

    // Should show specific error message
    await expect(page.locator('text=insufficient funds, text=do not honor, text=payment declined')).toBeVisible();

    // Should allow user to try different card
    await expect(page.locator('input[name="cardNumber"]')).toBeVisible();
  });

  test('should have no accessibility violations on payment flow', async ({ page }) => {
    const AxeBuilder = require('@axe-core/playwright').default;

    // Test profile page with upgrade option
    await page.goto('/profile');
    const profileScanResults = await new AxeBuilder({ page }).analyze();
    expect(profileScanResults.violations).toEqual([]);

    // Test upgrade button accessibility
    const upgradeButton = page.locator('[data-testid="upgrade-button"]');
    if (await upgradeButton.isVisible()) {
      await upgradeButton.click();
    }

    // Test Stripe Checkout page (if accessible)
    if (page.url().includes('stripe.com')) {
      // Note: Stripe Checkout is a third-party service, so accessibility might be limited
      // We focus on our own pages
      await page.goBack();
    }

    // Test payment success/error pages (if implemented)
    const successPageAccessibility = await new AxeBuilder({ page }).analyze();
    expect(successPageAccessibility.violations).toEqual([]);
  });

  test('should persist login state through payment flow', async ({ page }) => {
    // Start payment flow
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    await page.waitForURL(/checkout\.stripe\.com/);

    // Cancel and return to app (if possible)
    await page.goto('/profile');

    // Should still be logged in
    await expect(page).toHaveURL('/profile');
    await expect(page.locator('[data-testid="user-dropdown"], .user-avatar')).toBeVisible();
  });

  test('should show loading states during payment processing', async ({ page }) => {
    await page.goto('/profile');
    await page.click('text=Upgrade to Premium, text=Actualizar a Premium');

    // Show loading while redirecting to Stripe
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, .spinner');
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 });

    await page.waitForURL(/checkout\.stripe\.com/);

    // On Stripe page, show processing state after form submission
    await page.fill('input[name="cardNumber"]', stripeTestCards.success);
    await page.fill('input[name="cardExpiry"]', '12/34');
    await page.fill('input[name="cardCvc"]', '123');
    await page.fill('input[name="billingName"]', 'Test User');

    await page.click('button[type="submit"]');

    // Should show processing state
    const processingIndicator = page.locator('.processing, [data-testid="processing"]');
    await expect(processingIndicator).toBeVisible({ timeout: 2000 });
  });
});