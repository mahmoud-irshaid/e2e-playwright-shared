import path from "path";

export const AUTH_DIR = path.resolve(process.cwd(), "e2e-results/.auth");
export const STORAGE_STATE_PATH = path.join(AUTH_DIR, "storage-state.json");

/** Consider Playwright storage state stale after this age. */
export const STORAGE_STATE_MAX_AGE_MS = 30 * 60 * 1000;

export const LOGIN_TEST_IDS = {
  email: "login--email",
  tenant: "login--tenant",
  password: "login--password",
} as const;

export const AUTH_TIMEOUT_MS = {
  emailFieldVisible: 15_000,
  tenantOrPasswordRace: 10_000,
  tenantFirstOption: 3_000,
  passwordAfterTenant: 10_000,
  redirectAwayFromLogin: 20_000,
} as const;
