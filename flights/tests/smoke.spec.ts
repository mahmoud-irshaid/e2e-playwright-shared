import { test, expect } from "../../fixtures/auth.fixture";
import { E2E_TIMEOUT_MS } from "../../shared/e2e-timeouts";
import { FLIGHT_SEARCH_WIDGET_TEST_ID } from "../../shared/flight-urls";

test.describe("Smoke Test", () => {
  test("home page loads and flight search widget is visible", async ({
    authenticatedPage,
  }) => {
    await authenticatedPage.goto("/");
    await expect(
      authenticatedPage.getByTestId(FLIGHT_SEARCH_WIDGET_TEST_ID),
    ).toBeVisible({ timeout: E2E_TIMEOUT_MS.smokeWidgetVisible });
  });
});
