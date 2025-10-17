# Stripe Setup Guide

This guide walks you through setting up Stripe for payment processing in the Executive AI Assistant application.

## Prerequisites

- Node.js 18+ installed
- A valid email address for Stripe account registration
- Basic understanding of environment variables

## Step 1: Create Stripe Account

1. Go to [Stripe.com](https://stripe.com) and click **"Start now"**
2. Fill in your email and create a password
3. Complete email verification (check your inbox)
4. Skip business details for now (test mode doesn't require verification)
5. Navigate to your Stripe Dashboard

## Step 2: Access Test Mode API Keys

1. In your Stripe Dashboard, ensure **"Test mode"** toggle is ON (top right corner)
   - Toggle should be purple when enabled
2. Navigate to: **Developers > API keys** (left sidebar)
3. Copy your test keys:
   - **Publishable key**: Starts with `pk_test_...`
   - **Secret key**: Click **"Reveal test key token"** to see it (starts with `sk_test_...`)

⚠️ **Security Note**: Never commit real API keys to git. Always use test mode for development.

## Step 3: Create Product and Price

1. Navigate to: **Products > Add product** (left sidebar)
2. Fill in product details:
   - **Name**: "Executive AI Advisor Premium"
   - **Description**: "Premium subscription with 100 documents and 1000 messages/month"
   - **Pricing**: Check "Recurring"
   - **Billing period**: Monthly
   - **Price**: $29.00 USD (or your chosen amount)
3. Click **"Save product"**
4. After saving, copy the **Price ID** (format: `price_xxxxx`)
   - Found in the "Pricing" section of your product page

## Step 4: Configure Webhook Secret (For Future Use)

Webhooks will be implemented in Story 7.10, but here's how to set them up:

### Option A: Local Development with Stripe CLI

1. Install Stripe CLI:
   ```bash
   # macOS
   brew install stripe/stripe-cli/stripe

   # Windows
   scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli
   scoop install stripe

   # Linux
   curl -s https://packages.stripe.com/api/security/keypairs/stripe-cli-gpg/public | gpg --dearmor | sudo tee /usr/share/keyrings/stripe.gpg
   echo "deb [signed-by=/usr/share/keyrings/stripe.gpg] https://packages.stripe.com/stripe-cli-debian-local stable main" | sudo tee -a /etc/apt/sources.list.d/stripe.list
   sudo apt-get update
   sudo apt-get install stripe
   ```

2. Login to Stripe:
   ```bash
   stripe login
   ```
   This will open your browser to authenticate with Stripe.

3. Forward webhooks to your local server:
   ```bash
   stripe listen --forward-to localhost:3001/stripe/webhooks
   ```

4. Copy the webhook signing secret from the CLI output (starts with `whsec_`)

### Option B: For Production

1. In Stripe Dashboard, go to **Developers > Webhooks**
2. Click **"Add endpoint"**
3. Enter your webhook URL: `https://yourdomain.com/stripe/webhooks`
4. Select events to listen to (for future stories):
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Copy the webhook signing secret

## Step 5: Update Environment Variables

Add your Stripe credentials to `apps/api/.env`:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxx
STRIPE_PREMIUM_PRICE_ID=price_xxxxxxxxxxxxxxxxxxxxxxxx
```

### Environment Variable Reference

| Variable | Description | Format | Required |
|----------|-------------|--------|----------|
| `STRIPE_SECRET_KEY` | Secret API key for server-side requests | `sk_test_...` | ✅ Yes |
| `STRIPE_PUBLISHABLE_KEY` | Publishable key for client-side requests | `pk_test_...` | ✅ Yes |
| `STRIPE_WEBHOOK_SECRET` | Secret for verifying webhook signatures | `whsec_...` | ✅ Yes |
| `STRIPE_PREMIUM_PRICE_ID` | Price ID for premium subscription | `price_...` | ✅ Yes |

## Step 6: Test Cards for Development

Use these test card numbers for testing in Stripe test mode:

| Card Number | Usage | Result |
|-------------|-------|--------|
| `4242 4242 4242 4242` | General testing | ✅ Success |
| `4000 0000 0000 0002` | Declined card | ❌ Declined |
| `4000 0025 0000 3155` | 3D Secure required | 🔐 Authentication |
| `5555 5555 5555 4444` | Mastercard | ✅ Success |
| `2223 0000 1000 0005` | 3D Secure 2 | 🔐 Authentication |

**For all cards:**
- **Expiry**: Any future date (e.g., 12/25)
- **CVC**: Any 3 digits (e.g., 123)
- **ZIP**: Any 5 digits (e.g., 12345)

## Step 7: Verify Installation

1. Ensure your application builds without errors:
   ```bash
   cd apps/api && npm run build
   cd apps/web && npm run build
   ```

2. Check that Stripe module is properly initialized:
   - Look for "Stripe client initialized successfully" in logs
   - Ensure no "STRIPE_SECRET_KEY is required" errors

## Step 8: Test the Setup

The current implementation (Story 7.8 + 7.9) provides checkout functionality. Additional features will be added in:

- **Story 7.10**: Webhook event handling
- **Story 7.11**: Customer portal for subscription management

## Testing Checkout Flow (Story 7.9)

### Prerequisites

Ensure you have completed Steps 1-5 and have your environment variables configured.

### Testing the Checkout Flow

1. **Start your application**:
   ```bash
   # Terminal 1: Backend API
   cd apps/api && npm run start:dev

   # Terminal 2: Frontend
   cd apps/web && npm run dev
   ```

2. **Login as a trial user**:
   - Navigate to `http://localhost:3000`
   - Login or register with your account
   - Ensure your subscription status is "trial"

3. **Test checkout from Profile page**:
   - Navigate to `/profile`
   - Look for the "Upgrade to Premium" button (visible for trial/inactive users)
   - Click the button
   - Verify you're redirected to Stripe Checkout (test mode)

4. **Complete test payment**:
   - Use test card: `4242 4242 4242 4242`
   - Enter any future expiry date (e.g., 12/25)
   - Enter any 3-digit CVC (e.g., 123)
   - Complete the payment form
   - Click "Pay"

5. **Verify success flow**:
   - You should be redirected to `/payment-success?session_id=xxx`
   - The page should show "Processing your payment..."
   - The page will poll for activation (Note: Will continue polling until Story 7.10 webhooks are implemented)

6. **Test cancel flow**:
   - Start checkout again
   - Click "Cancel" or close the Stripe window
   - Verify you're redirected back to `/profile`

### Expected Behaviors

#### ✅ Working Features
- "Upgrade to Premium" button appears on Profile page for trial users
- Button appears in Limit Warning Banner when usage is high
- Successful redirect to Stripe Checkout
- Payment form loads with correct product details
- Success/cancel redirects work correctly

#### ⚠️ Known Limitations (until Story 7.10)
- Payment success page will poll indefinitely for activation
- User subscription status won't automatically change to "active"
- This is expected behavior - webhooks will handle activation in Story 7.10

### Troubleshooting Checkout Issues

**"Failed to start checkout" error**:
- Check that `STRIPE_SECRET_KEY` and `STRIPE_PREMIUM_PRICE_ID` are set correctly
- Verify your Stripe account is in Test mode
- Check API server logs for detailed error messages

**"401 Unauthorized" from API**:
- Ensure you're logged in and have a valid JWT token
- Check that cookies/localStorage contain auth token
- Try logging out and logging back in

**"Invalid price ID" error**:
- Verify `STRIPE_PREMIUM_PRICE_ID` matches your Stripe product price ID
- Check that the price ID format is correct: `price_xxxxx`
- Ensure the price exists in your Stripe Dashboard (Test mode)

**Stripe Checkout page doesn't load**:
- Check that `FRONTEND_URL` is set correctly in backend `.env`
- Verify the checkout URL starts with `https://checkout.stripe.com/`
- Check browser console for JavaScript errors

### Verifying in Stripe Dashboard

1. Navigate to your Stripe Dashboard (Test mode)
2. Go to **Payments** to see successful/failed payment attempts
3. Go to **Checkout** to see checkout sessions created
4. Go to **Customers** to see customers created by email

### Debug Tips

- Check browser Network tab for API requests/responses
- Review backend console logs for Stripe API calls
- Verify all environment variables are loaded (no undefined values)
- Test with different browsers to rule out caching issues

## Troubleshooting

### Common Issues

**Error: "STRIPE_SECRET_KEY is required"**
- Ensure your `.env` file has the `STRIPE_SECRET_KEY` variable
- Check that you're loading the `.env` file in your development environment
- Verify the key starts with `sk_test_` (not `pk_test_`)

**Build fails with TypeScript errors**
- Ensure you've installed the Stripe packages: `npm install stripe` and `npm install @stripe/stripe-js`
- Check that you're using the correct API version in `stripe.service.ts`

**Webhook verification fails**
- Ensure you're using the correct webhook secret (starts with `whsec_`)
- Check that your webhook endpoint URL matches what you configured in Stripe
- Verify the request body hasn't been modified before signature verification

### Getting Help

- Check the [Stripe Documentation](https://stripe.com/docs)
- Review your Stripe Dashboard for API usage and logs
- Ensure you're in Test mode for development
- Verify all environment variables are set correctly

## Security Best Practices

1. **Never commit real API keys** to git
2. **Always use test mode** for development and testing
3. **Rotate API keys** if accidentally exposed
4. **Use environment variables** for all sensitive configuration
5. **Implement proper webhook verification** when handling webhook events
6. **Keep webhook secrets secure** (same importance as API keys)

## Production Deployment

When moving to production:

1. Switch to live mode in Stripe Dashboard
2. Replace test keys with live keys (start with `sk_live_` and `pk_live_`)
3. Update your production environment variables
4. Configure production webhook endpoints
5. Test thoroughly with small amounts first

## Resources

- [Stripe Test Mode Documentation](https://stripe.com/docs/testing)
- [Stripe API Reference](https://stripe.com/docs/api)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe CLI Documentation](https://stripe.com/docs/stripe-cli)

---

**Last Updated**: October 17, 2025
**Version**: 1.0
**Applies to**: Story 7.8 - Stripe Setup and Configuration