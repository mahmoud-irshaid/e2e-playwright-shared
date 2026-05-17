# End-to-end tests (Playwright)

This repository is the shared E2E test suite for Almosafer Business, used by both the frontend team and QA. It is included in the main [`almosafer-business`](https://github.com/tajawal/almosafer-business) repo as a **git submodule** at the `e2e/` path.

## Repository roles

| Context | How it works |
|---------|-------------|
| **`almosafer-business` (main repo)** | Submodule mounted at `e2e/`. Tests run via the root `playwright.config.ts` with `testDir: './e2e'`. CI is triggered by the `run-e2e` label on PRs. |
| **This repo (standalone)** | QA and devs can run tests directly using the `playwright.config.ts` and `package.json` at this root. CI is triggered on push/PR or manually via `workflow_dispatch`. |

---

## First-time setup (standalone)

```bash
npm ci
npx playwright install --with-deps chromium
```

Set credentials in a `.env.e2e` file (git-ignored):

```
B2B_E2E_USER_EMAIL=your@email.com
B2B_E2E_USER_PASSWORD=yourpassword
BASE_URL=https://business.almosafer.com
```

Then run:

```bash
# load .env.e2e and run all tests
export $(cat .env.e2e | xargs) && npm test
```

---

## Running tests (standalone)

```bash
npm test                        # all tests, chromium
npm run test:chromium           # explicit chromium
npm run test:firefox            # firefox
npm run test:mobile             # mobile chrome (Pixel 5)
npm run test:headed             # headed mode (visible browser)
npm run test:debug              # Playwright inspector
npm run test:ui                 # Playwright UI mode
npm run test:report             # open last HTML report
```

Pass `BASE_URL` to target a specific environment:

```bash
BASE_URL=https://staging.almosafer.com npm test
```

---

## First-time setup (as a submodule in almosafer-business)

> These steps apply to the **main repo**. The tests are run via the root `playwright.config.ts` using the main repo's `node_modules`.

```bash
# Clone with submodules
git clone --recurse-submodules git@github.com:tajawal/almosafer-business.git

# Or initialise after a plain clone
git submodule update --init --recursive
```

To update the submodule to the latest commit on the shared repo:

```bash
cd e2e && git pull origin main && cd ..
git add e2e && git commit -m "chore: update e2e submodule"
```

---

## Setting up the submodule for the first time

Run these commands once from the `almosafer-business` root to register this repo as the submodule:

```bash
# Remove the existing e2e directory from git tracking (files stay on disk)
git rm -r --cached e2e

# Add this repo as a submodule at the e2e/ path
git submodule add git@github.com:tajawal/almosafer-business-e2e.git e2e

# Commit
git add .gitmodules e2e
git commit -m "chore: convert e2e folder to git submodule"
```

---

## GitHub Actions

### Shared e2e repo CI (`.github/workflows/e2e-tests.yml`)

- Triggered on push/PR to `main`, or manually via **Actions → E2E Tests → Run workflow**.
- The `workflow_dispatch` input lets you choose `base_url` and `project` (chromium / firefox / mobile-chrome).
- Requires repository secrets: `B2B_E2E_USER_EMAIL`, `B2B_E2E_USER_PASSWORD`.

### Main repo CI (`.github/workflows/e2e-tests.yml`)

- Triggered when the `run-e2e` label is added to a PR.
- Checks out submodules automatically (`submodules: true`).
- Runs against `http://localhost:3001` (dev server started by the `webServer` block in the root `playwright.config.ts`).
- Requires repository secrets: `B2B_E2E_USER_EMAIL`, `B2B_E2E_USER_PASSWORD`.

---

## Directory structure

| Path | Purpose |
|------|---------|
| **`fixtures/`** | Global test fixtures (e.g. authenticated session). Not tied to a single product area. |
| **`shared/`** | Cross-feature constants: timeouts, flight URL helpers, and **`shared/test-data/`** (travelers, charge codes) reused by multiple domains. |
| **`utils/`** | Shared helpers (`test-helpers.ts`) and API mocking / route patterns (`api-helpers.ts`, `api.constants.ts`). |
| **`flights/`** | Flight vertical: page objects, flight-only test data, and specs. |
| **`hotels/`** | Hotel vertical: test data today; add `page-objects/` and `tests/` when hotel flows are automated. |

Feature folders follow the same internal shape:

- **`page-objects/`** — Screen abstractions and colocated `*.constants.ts` (test IDs, timeouts).
- **`test-data/`** — Fixtures for that feature (`index.ts` re-exports).
- **`tests/`** — `*.spec.ts` files.

---

## What each spec file tests

### `flights/tests/smoke.spec.ts`

- Loads `/` with an authenticated session.
- Asserts the flight search widget (`flightSearchWidget`) is visible.

### `flights/tests/flight-search.spec.ts`

Uses `FlightSearchPage`, `FlightResultsPage`, shared flight URLs/timeouts, and data from `flights/test-data/`. All scenarios start from the home flight widget (after login via the auth fixture).

| Block | Coverage |
|-------|----------|
| **Flight Search – One Way** | One-way domestic (RUH→JED) and international (RUH→DXB) searches reach results or no-results; successful search shows results UI or no-results; submitting empty one-way fields stays on home and shows validation errors. |
| **Flight Search – Round Trip** | Full round-trip search (RUH→JED with return date); submitting round-trip without return date does not navigate to raise flow; return date control visible for round trip; switching round trip ↔ one-way updates selected tab. |
| **Flight Search – Multi City** | Two-leg multi-city search (RUH→JED, JED→DXB) reaches results or no-results; add segment increases count; remove segment decreases count; cap of six segments with add disabled/hidden; empty multi-city submit stays on home with validation errors. |

---

## Auth credentials

Auth-based specs need:

- `B2B_E2E_USER_EMAIL`
- `B2B_E2E_USER_PASSWORD`

Set them via `.env.e2e` locally (see above) or as repository secrets in GitHub.

## Related output

- Playwright HTML report: `playwright-report/` (run `npm run test:report` to open).
- Auth storage and run artifacts: `e2e-results/`.
