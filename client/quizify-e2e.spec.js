// @ts-check
import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:5000';

test.describe('Quizify E2E Tests', () => {
  let consoleErrors = [];
  let pageErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    pageErrors = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', error => {
      pageErrors.push(error.message);
    });
  });

  test.afterEach(async ({ page }, testInfo) => {
    // Take screenshot on failure
    if (testInfo.status !== testInfo.expectedStatus) {
      await page.screenshot({ path: `test-results/${testInfo.title.replace(/\s+/g, '-')}-failure.png`, fullPage: true });
    }

    // Report console errors
    if (consoleErrors.length > 0) {
      console.log(`\n🔴 Console Errors (${testInfo.title}):`);
      consoleErrors.forEach(err => console.log(`  - ${err}`));
    }

    // Report page errors
    if (pageErrors.length > 0) {
      console.log(`\n🔴 Page Errors (${testInfo.title}):`);
      pageErrors.forEach(err => console.log(`  - ${err}`));
    }
  });

  test('1. Landing page loads correctly', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check title
    await expect(page).toHaveTitle(/Quizify/);

    // Check for landing page elements
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    // Take screenshot
    await page.screenshot({ path: 'test-results/01-landing-page.png', fullPage: true });
  });

  test('2. Registration flow', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`);
    await page.waitForLoadState('networkidle');

    // Check register page loads
    await expect(page.locator('h1, h2').first()).toBeVisible();

    // Fill registration form with unique email
    const timestamp = Date.now();
    const testEmail = `test${timestamp}@example.com`;

    await page.fill('input[name="name"], input[placeholder*="name" i]', 'Test User');
    await page.fill('input[name="email"], input[type="email"]', testEmail);
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.fill('input[name="confirmPassword"], input[placeholder*="confirm" i]', 'TestPass123!');

    // Select role if present
    const roleSelect = page.locator('select[name="role"]');
    if (await roleSelect.isVisible()) {
      await roleSelect.selectOption('student');
    }

    // Submit
    await page.click('button[type="submit"], button:has-text("Register"), button:has-text("Sign Up")');

    // Wait for redirect or success
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check for success (redirect to dashboard or login)
    const url = page.url();
    console.log(`Registration redirect to: ${url}`);

    await page.screenshot({ path: 'test-results/02-registration.png', fullPage: true });
  });

  test('3. Login flow', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Check login page loads
    await expect(page.locator('h1, h2').first()).toBeVisible();

    // Fill login form (use the email we just registered)
    // We need to find a valid user - let's try a known test user or register first
    await page.fill('input[name="email"], input[type="email"]', 'test@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');

    // Submit
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const url = page.url();
    console.log(`Login redirect to: ${url}`);

    await page.screenshot({ path: 'test-results/03-login.png', fullPage: true });
  });

  test('4. Navigation after login', async ({ page }) => {
    // First login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"], input[type="email"]', 'test@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check navigation elements
    const nav = page.locator('nav, header').first();
    await expect(nav).toBeVisible();

    // Check for dashboard link
    await expect(page.locator('a:has-text("Dashboard"), a[href*="dashboard"]')).toBeVisible();

    await page.screenshot({ path: 'test-results/04-navigation.png', fullPage: true });
  });

  test('5. Quiz page access', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"], input[type="email"]', 'test@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Navigate to quiz page
    await page.goto(`${BASE_URL}/student/quizzes`);
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();

    await page.screenshot({ path: 'test-results/05-quiz-page.png', fullPage: true });
  });

  test('6. Host quiz creation', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Try host login
    await page.fill('input[name="email"], input[type="email"]', 'host@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Navigate to create quiz
    await page.goto(`${BASE_URL}/host/quizzes/create`);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'test-results/06-create-quiz.png', fullPage: true });
  });

  test('7. Live quiz session', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"], input[type="email"]', 'test@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Try to join a live session
    await page.goto(`${BASE_URL}/live/join`);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'test-results/07-live-join.png', fullPage: true });
  });

  test('8. Admin dashboard', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Try admin login
    await page.fill('input[name="email"], input[type="email"]', 'admin@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'TestPass123!');
    await page.click('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'test-results/08-admin-dashboard.png', fullPage: true });
  });

  test('9. Check for broken UI elements', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check for common broken UI indicators
    const brokenImages = await page.locator('img[src=""], img[src*="broken"]').count();
    const emptyButtons = await page.locator('button:empty, button:has-text("")').count();
    const errorMessages = await page.locator('.error, [role="alert"], .alert-danger').count();

    console.log(`Broken images: ${brokenImages}`);
    console.log(`Empty buttons: ${emptyButtons}`);
    console.log(`Error messages visible: ${errorMessages}`);

    // Take full page screenshot for visual inspection
    await page.screenshot({ path: 'test-results/09-full-page-inspection.png', fullPage: true });
  });
});