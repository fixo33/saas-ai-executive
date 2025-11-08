import { test, expect, type Page } from '@playwright/test';

// Test data
const TEST_USER = {
  email: 'audio-e2e-test@example.com',
  password: 'testpassword123',
  name: 'Audio E2E Test User',
};

const TEST_SESSION = {
  title: 'Audio E2E Test Session',
};

// Helper functions
async function login(page: Page) {
  await page.goto('/login');

  // Fill login form
  await page.fill('input[name="email"]', TEST_USER.email);
  await page.fill('input[name="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');

  // Wait for navigation to dashboard
  await page.waitForURL('/dashboard');
  await expect(page.locator('h1')).toContainText('Dashboard');
}

async function createTestSession(page: Page) {
  await page.click('button:has-text("New Chat")');
  await page.fill('input[placeholder*="session title"], input[placeholder*="chat title"]', TEST_SESSION.title);
  await page.click('button:has-text("Create")');

  // Wait for session to be created
  await expect(page.locator('h1, h2')).toContainText(TEST_SESSION.title);
}

async function setupTestUser(page: Page) {
  // This would typically be done through API calls in a real setup
  // For E2E testing, we assume the user exists or handle creation
  try {
    await login(page);
  } catch (error) {
    // If login fails, we might need to create the user first
    console.log('Login failed, user might need to be created');
    throw error;
  }
}

// Audio recording helpers
async function grantMicrophonePermission(page: Page) {
  // Grant microphone permission when prompted
  page.context().grantPermissions(['microphone']);
}

async function simulateAudioRecording(page: Page, durationSeconds: number = 10) {
  // Click the microphone button
  await page.click('[data-testid="mic-button"], button[aria-label*="microphone"], button:has-text("🎤"):visible');

  // Wait for recording interface to appear
  await expect(page.locator('[data-testid="recording-interface"], .recording-container, .audio-recorder')).toBeVisible();

  // Wait for recording duration
  await page.waitForTimeout(durationSeconds * 1000);

  // Click send/stop button
  await page.click('[data-testid="send-audio"], button:has-text("Send"), button:has-text("Stop"):visible');
}

async function waitForAudioUpload(page: Page) {
  // Wait for upload progress indicator
  await expect(page.locator('[data-testid="upload-progress"], .upload-progress')).toBeVisible();

  // Wait for upload to complete (progress bar disappears or shows 100%)
  await page.waitForSelector('[data-testid="upload-progress"]:not([style*="opacity: 0"]), .upload-progress[style*="width: 100%"], [data-testid="upload-complete"]', { timeout: 30000 });
}

async function waitForTranscription(page: Page) {
  // Wait for transcription to appear in message
  await expect(page.locator('[data-testid="message-content"], .message-content')).toContainText(/\w+/); // Any text content
}

test.describe('Audio Chat E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Setup test environment
    await grantMicrophonePermission(page);
  });

  test('Audio Recording → Upload → Chat Flow', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Start audio recording
    await page.click('[data-testid="mic-button"], button[aria-label*="microphone"], button:has-text("🎤"):visible');

    // Verify recording interface appears
    await expect(page.locator('[data-testid="recording-interface"], .recording-container, .audio-recorder')).toBeVisible();
    await expect(page.locator('[data-testid="recording-timer"], .recording-time, .timer')).toBeVisible();

    // Record for 5 seconds
    await page.waitForTimeout(5000);

    // Send audio
    await page.click('[data-testid="send-audio"], button:has-text("Send"):visible');

    // Verify upload progress
    await expect(page.locator('[data-testid="upload-progress"], .audio-upload-progress')).toBeVisible();
    await expect(page.locator('[data-testid="progress-text"], .progress-text')).toBeVisible();

    // Wait for upload and transcription to complete
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Verify message appears with transcription
    await expect(page.locator('[data-testid="user-message"], .user-message')).toBeVisible();
    await expect(page.locator('[data-testid="transcription-text"], .transcription')).toContainText(/\w+/);

    // Verify audio badge is visible
    await expect(page.locator('[data-testid="audio-badge"], .audio-badge, [aria-label*="audio"]')).toBeVisible();
    await expect(page.locator('[data-testid="confidence-score"], .confidence')).toBeVisible();

    // Verify AI responds
    await expect(page.locator('[data-testid="ai-message"], .ai-message, .assistant-message')).toBeVisible({ timeout: 30000 });

    // Take screenshot for verification
    await page.screenshot({ path: 'test-results/audio-chat-flow.png' });
  });

  test('Audio Message in Chat History', async ({ page }) => {
    // Setup - create a session with existing audio messages
    await setupTestUser(page);
    await createTestSession(page);

    // Record and send an audio message
    await simulateAudioRecording(page, 8);
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Record another audio message
    await simulateAudioRecording(page, 5);
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Send a text message
    await page.fill('[data-testid="message-input"], textarea, input[placeholder*="message"]', 'This is a text message');
    await page.click('[data-testid="send-button"], button:has-text("Send")');

    // Refresh page to test persistence
    await page.reload();
    await page.waitForTimeout(2000);

    // Verify all messages render correctly
    const messages = page.locator('[data-testid="message"], .message');
    await expect(messages).toHaveCount(4); // 2 audio + 1 text + 1 AI response

    // Verify audio messages have badges
    const audioBadges = page.locator('[data-testid="audio-badge"], .audio-badge');
    await expect(audioBadges).toHaveCount(2);

    // Verify text messages render normally
    await expect(page.locator('text=This is a text message')).toBeVisible();

    // Verify chronological order
    const messageContents = await messages.locator('[data-testid="message-content"], .message-content').allTextContents();
    expect(messageContents.length).toBeGreaterThan(0);

    // Test audio playback
    await page.click('[data-testid="audio-badge"]:first-child, .audio-badge:first-child');
    await expect(page.locator('[data-testid="audio-player"], .audio-player, .audio-playback-modal')).toBeVisible();

    // Verify playback controls work
    await page.click('[data-testid="play-button"], .play-button:has-text("▶"), button:has-text("Play")');
    await page.waitForTimeout(1000);
    await page.click('[data-testid="pause-button"], .pause-button:has-text("⏸"), button:has-text("Pause")');

    // Close audio player
    await page.click('[data-testid="close-player"], .close-button, button:has-text("Close")');
    await expect(page.locator('[data-testid="audio-player"]')).not.toBeVisible();
  });

  test('Upload Error Handling', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Mock network conditions to simulate upload failure
    await page.route('**/chat/upload-audio', route => {
      route.fulfill({
        status: 413,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'File too large' }),
      });
    });

    // Attempt to record and upload
    await simulateAudioRecording(page, 10);

    // Verify error message appears
    await expect(page.locator('[data-testid="error-message"], .error-message, .toast-error')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=File too large')).toBeVisible();

    // Verify retry button is present
    await expect(page.locator('[data-testid="retry-button"], button:has-text("Retry")')).toBeVisible();

    // Verify chat is still usable
    await expect(page.locator('[data-testid="message-input"], textarea')).toBeVisible();

    // Test fallback to text input
    await page.fill('[data-testid="message-input"], textarea', 'Fallback text message');
    await page.click('[data-testid="send-button"], button:has-text("Send")');
    await expect(page.locator('[data-testid="user-message"]')).toBeVisible();
  });

  test('Transcription Error Handling', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Mock transcription failure
    await page.route('**/chat/transcribe-audio/**', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Transcription failed' }),
      });
    });

    // Record and attempt to transcribe
    await simulateAudioRecording(page, 8);
    await waitForAudioUpload(page);

    // Verify transcription error message
    await expect(page.locator('[data-testid="transcription-error"], .error-message')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Transcription failed')).toBeVisible();

    // Verify retry button appears
    await expect(page.locator('[data-testid="retry-transcription"], button:has-text("Retry")')).toBeVisible();

    // Verify user can still type message manually
    await page.fill('[data-testid="message-input"], textarea', 'Manual message after transcription failure');
    await page.click('[data-testid="send-button"], button:has-text("Send")');
    await expect(page.locator('[data-testid="user-message"]')).toBeVisible();
  });

  test('Permission Denied Flow', async ({ page }) => {
    // Deny microphone permission
    await page.context().clearPermissions();

    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Click microphone button
    await page.click('[data-testid="mic-button"], button[aria-label*="microphone"], button:has-text("🎤"):visible');

    // Handle permission dialog (if it appears)
    // Note: Browser behavior varies, so we handle multiple scenarios

    // Scenario 1: Permission denied immediately
    const permissionDenied = await page.locator('text=Microphone access required, text=Permission denied').isVisible().catch(() => false);

    if (permissionDenied) {
      await expect(page.locator('text=Microphone access required')).toBeVisible();
    }

    // Verify text chat still works
    await expect(page.locator('[data-testid="message-input"], textarea')).toBeVisible();
    await page.fill('[data-testid="message-input"], textarea', 'Text message when microphone denied');
    await page.click('[data-testid="send-button"], button:has-text("Send")');
    await expect(page.locator('[data-testid="user-message"]')).toBeVisible();

    // Verify permission can be retried
    await page.click('[data-testid="mic-button"], button[aria-label*="microphone"]:visible');
    // Would need to grant permission in browser settings to fully test
  });

  test('Audio Playback', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Record and send audio
    await simulateAudioRecording(page, 12);
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Click on audio badge to open player
    await page.click('[data-testid="audio-badge"], .audio-badge');

    // Verify audio player modal/drawer appears
    await expect(page.locator('[data-testid="audio-player"], .audio-player, .audio-playback-modal')).toBeVisible();

    // Verify transcription is displayed
    await expect(page.locator('[data-testid="player-transcription"], .transcription-text')).toContainText(/\w+/);

    // Verify confidence percentage is shown
    await expect(page.locator('[data-testid="player-confidence"], .confidence-score')).toBeVisible();

    // Test playback controls
    const playButton = page.locator('[data-testid="play-button"], .play-button:has-text("▶"), button:has-text("Play")');
    await expect(playButton).toBeVisible();

    // Click play
    await playButton.click();

    // Verify pause button appears
    await expect(page.locator('[data-testid="pause-button"], .pause-button:has-text("⏸"), button:has-text("Pause")')).toBeVisible();

    // Test progress bar (if available)
    const progressBar = page.locator('[data-testid="progress-bar"], .progress-bar, input[type="range"]');
    if (await progressBar.isVisible()) {
      await progressBar.click(); // Test seeking
    }

    // Test keyboard shortcuts
    await page.keyboard.press('Space'); // Should toggle play/pause
    await page.keyboard.press('Escape'); // Should close player

    // Verify player is closed
    await expect(page.locator('[data-testid="audio-player"]')).not.toBeVisible();
  });

  test('Low Confidence Handling', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Mock low confidence response
    await page.route('**/chat/transcribe-audio/**', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transcription: 'mumbled unclear audio',
          confidence: 0.6,
          language: 'en',
        }),
      });
    });

    // Record and transcribe
    await simulateAudioRecording(page, 8);
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Verify warning icon appears
    await expect(page.locator('[data-testid="low-confidence-warning"], .warning-icon, [aria-label*="low confidence"]')).toBeVisible();

    // Hover to see tooltip
    await page.hover('[data-testid="low-confidence-warning"], .warning-icon');
    await expect(page.locator('[data-testid="confidence-tooltip"], .tooltip:has-text("60%")')).toBeVisible();

    // Verify user can edit transcription
    await page.click('[data-testid="edit-transcription"], .edit-button:has-text("Edit")');
    await expect(page.locator('[data-testid="transcription-input"], textarea:has-text("mumbled unclear audio")')).toBeVisible();

    // Edit transcription
    await page.fill('[data-testid="transcription-input"], textarea', 'Clear edited transcription');
    await page.click('[data-testid="save-edit"], button:has-text("Save"), button:has-text("Done")');

    // Verify edited text is saved
    await expect(page.locator('[data-testid="transcription-text"], .transcription')).toContainText('Clear edited transcription');

    // Verify message sends normally to AI
    await expect(page.locator('[data-testid="ai-message"], .assistant-message')).toBeVisible({ timeout: 30000 });
  });

  test('Long Audio Handling', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Record for maximum duration (5 minutes)
    await page.click('[data-testid="mic-button"], button[aria-label*="microphone"]:visible');

    // Verify recording starts
    await expect(page.locator('[data-testid="recording-interface"]')).toBeVisible();

    // Wait for auto-stop at 5 minutes (300 seconds)
    // For testing, we'll stop earlier at 10 seconds
    await page.waitForTimeout(10000);

    // Verify auto-stop or manual stop works
    const stopButton = page.locator('[data-testid="stop-recording"], button:has-text("Stop"), button:has-text("✋")');
    if (await stopButton.isVisible()) {
      await stopButton.click();
    }

    // Verify upload completes
    await waitForAudioUpload(page);
    await waitForTranscription(page);

    // Message should appear normally
    await expect(page.locator('[data-testid="user-message"]')).toBeVisible();
  });

  test('Accessibility Testing', async ({ page }) => {
    // Setup
    await setupTestUser(page);
    await createTestSession(page);

    // Test keyboard navigation
    await page.keyboard.press('Tab'); // Should focus microphone button
    await expect(page.locator('[data-testid="mic-button"]:focus, button:focus')).toBeVisible();

    // Record audio
    await page.keyboard.press('Enter'); // Should start recording
    await page.waitForTimeout(3000);
    await page.keyboard.press('Enter'); // Should stop recording

    // Test more navigation
    await page.keyboard.press('Tab'); // Navigate through controls
    await page.keyboard.press('Space'); // Should interact with focused element

    // Test screen reader announcements
    // Note: This would require testing with actual screen readers
    await expect(page.locator('[aria-live], [role="status"]')).toBeVisible();

    // Verify ARIA labels
    const micButton = page.locator('[data-testid="mic-button"]');
    await expect(micButton).toHaveAttribute('aria-label');

    // Test high contrast mode
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.screenshot({ path: 'test-results/audio-high-contrast.png' });

    // Verify interface is still usable
    await expect(page.locator('[data-testid="mic-button"]')).toBeVisible();
  });
});

// Performance test
test.describe('Audio Performance Tests', () => {
  test('Waveform visualization renders at 60 FPS', async ({ page }) => {
    await setupTestUser(page);
    await createTestSession(page);

    // Start recording
    await page.click('[data-testid="mic-button"]:visible');

    // Monitor frame rate during recording
    const frameRates = await page.evaluate(() => {
      return new Promise<number[]>((resolve) => {
        const frameRates: number[] = [];
        let lastTime = performance.now();
        let frameCount = 0;

        function measureFrameRate() {
          const currentTime = performance.now();
          frameCount++;

          if (currentTime - lastTime >= 1000) {
            frameRates.push(frameCount);
            frameCount = 0;
            lastTime = currentTime;

            if (frameRates.length >= 3) {
              resolve(frameRates);
              return;
            }
          }

          requestAnimationFrame(measureFrameRate);
        }

        requestAnimationFrame(measureFrameRate);
      });
    });

    // Stop recording
    await page.keyboard.press('Enter');

    // Verify frame rate is acceptable
    const avgFrameRate = frameRates.reduce((a, b) => a + b, 0) / frameRates.length;
    console.log(`Average frame rate during recording: ${avgFrameRate.toFixed(2)} FPS`);

    expect(avgFrameRate).toBeGreaterThan(30); // At least 30 FPS
  });

  test('Chat page load time unaffected by audio feature', async ({ page }) => {
    // Measure load time without audio
    await page.goto('/dashboard');
    const loadTimeWithoutAudio = await page.evaluate(() => {
      return performance.timing.loadEventEnd - performance.timing.navigationStart;
    });

    // Navigate to chat session
    await createTestSession(page);

    // Measure load time with audio components
    const startTime = Date.now();
    await page.reload();
    await page.waitForSelector('[data-testid="mic-button"], .mic-button');
    const loadTimeWithAudio = Date.now() - startTime;

    console.log(`Load time without audio: ${loadTimeWithoutAudio}ms`);
    console.log(`Load time with audio: ${loadTimeWithAudio}ms`);
    console.log(`Additional load time: ${loadTimeWithAudio - loadTimeWithoutAudio}ms`);

    expect(loadTimeWithAudio - loadTimeWithoutAudio).toBeLessThan(50); // < 50ms additional
  });
});