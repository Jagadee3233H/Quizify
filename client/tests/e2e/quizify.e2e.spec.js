// @ts-check
import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:5000';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test.describe.serial('Quizify Live-DB End-to-End Suite', () => {
  const ts = Date.now();
  const hostEmail = `e2e.host.${ts}@example.com`;
  const studentEmail = `e2e.student.${ts}@example.com`;
  const managedHostEmail = `e2e.managed.${ts}@example.com`;
  const password = 'E2eUser@2026';
  const quizTitle = `E2E Quiz ${ts}`;

  let liveSessionId = '';
  let liveGamePin = '';

  test('1. API health & Landing page load cleanly', async ({ page, request }) => {
    const health = await request.get(`${API_URL}/api/health`);
    expect(health.status()).toBe(200);
    const body = await health.json();
    expect(body.success).toBe(true);

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await expect(page).toHaveTitle(/Quizify/i);
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('2. Host registers, creates quiz with randomization, adds questions & publishes', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await page.getByLabel('Full Name', { exact: false }).first().fill('E2E Host');
    await page.getByLabel('Email', { exact: false }).first().fill(hostEmail);
    await page.locator('select#role').selectOption('host');
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="confirmPassword"]').fill(password);
    await page.locator('input#terms').check();
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL('**/host/dashboard', { timeout: 15000 });
    await expect(page.getByText(/host/i).first()).toBeVisible();

    // Logged-in host visiting /login skips straight to /host/dashboard
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/host\/dashboard/);

    await page.goto(`${BASE_URL}/host/quizzes/create`, { waitUntil: 'networkidle' });
    await page.getByLabel('Quiz Title', { exact: false }).first().fill(quizTitle);
    await page.getByLabel('Subject', { exact: false }).first().fill('Software Engineering');
    await page.locator('select[name="category"]').selectOption('technology');
    await page.locator('select[name="difficulty"]').selectOption('medium');
    await page.getByLabel('Duration', { exact: false }).first().fill('10');
    await page.locator('input[name="shuffleQuestions"]').check();
    await page.getByRole('button', { name: /continue to questions/i }).click();

    await page.getByText('Build Questions').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('input[placeholder="Enter your question..."]').first().fill('What does MERN stand for in web development?');
    const qOpts = page.locator('input[placeholder^="Option "]');
    await qOpts.nth(0).fill('MongoDB, Express, React, Node.js');
    await qOpts.nth(1).fill('MySQL, Ember, Ruby, Next');
    await qOpts.nth(2).fill('Mongo, Elixir, Redux, Nest');
    await qOpts.nth(3).fill('MariaDB, Express, React, Nuxt');

    await page.getByRole('button', { name: /add question/i }).first().click();
    await page.locator('input[placeholder="Enter your question..."]').nth(1).fill('Which library powers real-time live quizzes in Quizify?');
    await qOpts.nth(4).fill('Socket.IO');
    await qOpts.nth(5).fill('GraphQL');
    await qOpts.nth(6).fill('Redis');
    await qOpts.nth(7).fill('gRPC');

    await page.getByRole('button', { name: /save & finish quiz/i }).click();
    await page.waitForURL('**/host/quizzes', { timeout: 15000 });
    await expect(page.getByText(quizTitle)).toBeVisible();

    const publishBtn = page.getByRole('button', { name: /^publish$/i }).first();
    await publishBtn.click();
    await expect(page.getByRole('button', { name: /^unpublish$/i }).first()).toBeVisible({ timeout: 10000 });
  });

  test('3. Student RBAC, quiz attempt, automated evaluation, analytics & standard leaderboard', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await page.getByLabel('Full Name', { exact: false }).first().fill('E2E Student');
    await page.getByLabel('Email', { exact: false }).first().fill(studentEmail);
    await page.locator('select#role').selectOption('student');
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="confirmPassword"]').fill(password);
    await page.locator('input#terms').check();
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL('**/dashboard', { timeout: 15000 });

    // Logged-in student visiting /login or /register skips straight to /dashboard
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/dashboard/);

    // RBAC check: student cannot access host dashboard
    await page.goto(`${BASE_URL}/host/dashboard`, { waitUntil: 'networkidle' });
    await expect(page).not.toHaveURL(/\/host\/dashboard/);

    // Explore and locate the quiz created by host
    await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' });
    await page.locator('input[placeholder="Search quizzes..."]').fill(quizTitle);
    await sleep(600);
    const quizLink = page.locator('a[href^="/quizzes/"]').first();
    await expect(quizLink).toBeVisible({ timeout: 10000 });
    await quizLink.click();

    await page.waitForURL('**/quizzes/*', { timeout: 10000 });
    await page.getByRole('button', { name: /start quiz/i }).first().click();
    await page.waitForURL('**/attempt/*', { timeout: 15000 });

    // Answer both questions (Option A is correct for both)
    for (let i = 0; i < 5; i++) {
      const radio = page.locator('[role="radio"]').first();
      await radio.waitFor({ state: 'visible', timeout: 5000 });
      await radio.click();

      const submitQuizBtn = page.getByRole('button', { name: /submit quiz/i });
      if (await submitQuizBtn.isVisible().catch(() => false)) {
        await submitQuizBtn.click();
        await page.getByRole('button', { name: /^submit$/i }).click();
        break;
      }
      await page.getByRole('button', { name: /^next$/i }).click();
    }

    await page.waitForURL('**/result/*', { timeout: 15000 });
    await expect(page.getByText('100%').first()).toBeVisible({ timeout: 10000 });

    // Check Quiz History & Analytics
    await page.goto(`${BASE_URL}/history`, { waitUntil: 'networkidle' });
    await expect(page.getByText(quizTitle).first()).toBeVisible();

    await page.goto(`${BASE_URL}/analytics`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Subject-wise Performance').first()).toBeVisible();
    await expect(page.getByText('Monthly Participation').first()).toBeVisible();

    // Check Student Leaderboard (Global + Per-Quiz)
    await page.getByRole('link', { name: /leaderboard/i }).first().click();
    await page.waitForURL('**/leaderboard', { timeout: 10000 });
    await expect(page.getByText('Student Leaderboard').first()).toBeVisible();
    await expect(page.getByText('E2E Student').first()).toBeVisible();

    const quizFilter = page.getByLabel('Filter leaderboard by quiz');
    const targetOption = quizFilter.locator('option', { hasText: quizTitle }).first();
    const val = await targetOption.getAttribute('value');
    expect(val).toBeTruthy();
    await quizFilter.selectOption(val);
    await expect(page.getByText('100%').first()).toBeVisible();
  });

  test('4. Live Quiz Competition: PIN creation, guest join, real-time answer & leaderboard', async ({ browser }) => {
    const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const hPage = await hostCtx.newPage();

    // Login as host
    await hPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await hPage.getByLabel('Email', { exact: false }).first().fill(hostEmail);
    await hPage.getByLabel('Password', { exact: false }).first().fill(password);
    await hPage.getByRole('button', { name: /sign in/i }).click();
    await hPage.waitForURL('**/host/dashboard', { timeout: 15000 });

    // Create Live Session
    await hPage.goto(`${BASE_URL}/host/live`, { waitUntil: 'networkidle' });
    const quizSelect = hPage.locator('select[name="quizId"]');
    const optVal = await quizSelect.locator('option', { hasText: quizTitle }).first().getAttribute('value');
    await quizSelect.selectOption(optVal);
    await hPage.getByRole('button', { name: /create & manage live session/i }).click();
    await hPage.waitForURL('**/host/live/*', { timeout: 15000 });

    liveSessionId = hPage.url().split('/').pop() || '';
    liveGamePin = (await hPage.locator('p.font-mono.font-extrabold').textContent() || '').trim();
    expect(liveGamePin).toMatch(/^\d{6}$/);

    // Guest joins in second browser context
    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const gPage = await guestCtx.newPage();
    await gPage.goto(`${BASE_URL}/live/join`, { waitUntil: 'networkidle' });
    await gPage.getByLabel('6-Digit Join Code', { exact: false }).first().fill(liveGamePin);
    await gPage.getByRole('button', { name: /^continue$/i }).click();
    await gPage.locator('input[placeholder="Enter your name manually"]').fill('Live Guest E2E');
    await gPage.getByRole('button', { name: /join waiting hall/i }).click();
    await gPage.waitForURL(`**/live/waiting/${liveSessionId}`, { timeout: 15000 });

    // Host starts session
    await expect(hPage.getByRole('button', { name: /start quiz/i }).first()).toContainText('1');
    await hPage.getByRole('button', { name: /start quiz/i }).first().click();
    await gPage.waitForURL(`**/live/quiz/${liveSessionId}`, { timeout: 15000 });

    // Guest selects Option A and submits
    await gPage.locator('[role="radiogroup"] button, [role="group"] button').first().click();
    await gPage.getByRole('button', { name: /submit answer/i }).click();
    await expect(gPage.getByText(/correct|answer recorded/i).first()).toBeVisible({ timeout: 10000 });

    // Host ends quiz and guest reaches final result podium
    await hPage.getByRole('button', { name: /end quiz/i }).click();
    await gPage.waitForURL(`**/live/result/${liveSessionId}`, { timeout: 15000 });
    await expect(gPage.getByText('Live Guest E2E').first()).toBeVisible();
    await expect(gPage.getByText('#1').first()).toBeVisible();

    await guestCtx.close();
    await hostCtx.close();
  });

  test('5. Administrator dashboard, host lifecycle (create/toggle/delete), attempts & statistics', async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.getByLabel('Admin Email', { exact: false }).first().fill('admin@quizify.com');
    await page.getByLabel('Password', { exact: false }).first().fill('AdminQuizify@2026');
    await page.getByRole('button', { name: /sign in as admin/i }).click();

    await page.waitForURL('**/admin', { timeout: 15000 });
    await expect(page.getByText('Admin Dashboard').first()).toBeVisible();

    // Logged-in admin visiting /admin/login or /login skips straight to /admin
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin$/);

    // Host lifecycle
    await page.goto(`${BASE_URL}/admin/hosts`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /add host/i }).first().click();
    await page.locator('form input[type="text"]').last().fill('Managed Host E2E');
    await page.locator('form input[type="email"]').last().fill(managedHostEmail);
    await page.locator('form input[type="password"]').last().fill(password);
    await page.getByRole('button', { name: /create host/i }).click();

    const row = page.locator('tr', { hasText: 'Managed Host E2E' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    await row.getByRole('button', { name: /deactivate/i }).click();
    await expect(row.getByText('Inactive')).toBeVisible({ timeout: 10000 });
    await row.getByRole('button', { name: /activate/i }).click();
    await expect(row.getByText('Active')).toBeVisible({ timeout: 10000 });

    // Clean up test host
    await row.getByRole('button', { name: /delete/i }).click();
    await page.getByRole('button', { name: /delete host|confirm|delete$/i }).last().click();
    await expect(page.locator('tr', { hasText: managedHostEmail })).toHaveCount(0);

    // Check attempt logs & statistics & live sessions
    await page.goto(`${BASE_URL}/admin/attempts`, { waitUntil: 'networkidle' });
    await expect(page.getByText(quizTitle).first()).toBeVisible();

    await page.goto(`${BASE_URL}/admin/statistics`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Platform Statistics').first()).toBeVisible();

    await page.goto(`${BASE_URL}/admin/live-sessions`, { waitUntil: 'networkidle' });
    await expect(page.getByText(liveGamePin).first()).toBeVisible();
  });
});
