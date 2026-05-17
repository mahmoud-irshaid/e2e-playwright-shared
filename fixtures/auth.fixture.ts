import { test as base, expect, Page } from "@playwright/test";
import fs from "fs";
import {
  AUTH_DIR,
  AUTH_TIMEOUT_MS,
  LOGIN_TEST_IDS,
  STORAGE_STATE_MAX_AGE_MS,
  STORAGE_STATE_PATH,
} from "./auth.constants";

type AuthFixtures = {
  authenticatedPage: Page;
};

async function performLogin(page: Page) {
  const email = process.env.B2B_E2E_USER_EMAIL;
  const password = process.env.B2B_E2E_USER_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "B2B_E2E_USER_EMAIL and B2B_E2E_USER_PASSWORD environment variables must be set. " +
        "Create a .env.e2e file or pass them inline: B2B_E2E_USER_EMAIL=x B2B_E2E_USER_PASSWORD=y npm run test:e2e",
    );
  }

  await page.goto("/auth/login");
  await page.waitForLoadState("domcontentloaded");

  const emailInput = page.getByTestId(LOGIN_TEST_IDS.email).locator("input");
  await emailInput.waitFor({
    state: "visible",
    timeout: AUTH_TIMEOUT_MS.emailFieldVisible,
  });
  await emailInput.fill(email);

  const continueBtn = page.locator('button[type="submit"]');
  await continueBtn.click();

  // The login flow may show a tenant/org selection step before the password field.
  // If the tenant field appears, select the first available tenant option.
  const tenantField = page.getByTestId(LOGIN_TEST_IDS.tenant);
  const passwordInput = page
    .getByTestId(LOGIN_TEST_IDS.password)
    .locator("input");

  const visibleElement = await Promise.race([
    tenantField
      .waitFor({
        state: "visible",
        timeout: AUTH_TIMEOUT_MS.tenantOrPasswordRace,
      })
      .then(() => "tenant" as const),
    passwordInput
      .waitFor({
        state: "visible",
        timeout: AUTH_TIMEOUT_MS.tenantOrPasswordRace,
      })
      .then(() => "password" as const),
  ]);

  if (visibleElement === "tenant") {
    // Some accounts need to select an organization first
    const tenantInput = tenantField.locator("input");
    if (await tenantInput.isVisible().catch(() => false)) {
      await tenantInput.click();
    } else {
      await tenantField.click();
    }
    const firstOption = page
      .locator('[role="option"], [role="listbox"] li')
      .first();
    if (
      await firstOption
        .isVisible({ timeout: AUTH_TIMEOUT_MS.tenantFirstOption })
        .catch(() => false)
    ) {
      await firstOption.click();
    }
    await continueBtn.click();
    await passwordInput.waitFor({
      state: "visible",
      timeout: AUTH_TIMEOUT_MS.passwordAfterTenant,
    });
  }

  await passwordInput.fill(password);
  await continueBtn.click();

  // Wait for successful redirect away from login
  await page.waitForFunction(
    () => !window.location.pathname.includes("/auth/login"),
    { timeout: AUTH_TIMEOUT_MS.redirectAwayFromLogin },
  );
}

function hasValidStorageState(): boolean {
  if (!fs.existsSync(STORAGE_STATE_PATH)) return false;
  try {
    const stat = fs.statSync(STORAGE_STATE_PATH);
    const ageMs = Date.now() - stat.mtimeMs;
    return ageMs < STORAGE_STATE_MAX_AGE_MS;
  } catch {
    return false;
  }
}

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ browser }, use) => {
    let context;

    try {
      if (!hasValidStorageState()) {
        throw new Error("No valid storage state");
      }

      // Trust the storage state without a full navigation check.
      // The expensive goto('/') validation caused timeouts under load.
      // If the session is actually expired, the test's own navigation
      // will redirect to /auth/login and the test will fail clearly.
      context = await browser.newContext({ storageState: STORAGE_STATE_PATH });
      const page = await context.newPage();

      await use(page);
      await context.close();
    } catch {
      if (context) {
        await context.close().catch(() => undefined);
      }

      context = await browser.newContext();
      const page = await context.newPage();

      fs.mkdirSync(AUTH_DIR, { recursive: true });
      await performLogin(page);
      await page.context().storageState({ path: STORAGE_STATE_PATH });

      await use(page);
      await context.close();
    }
  },
});

export { expect };
export { performLogin };
