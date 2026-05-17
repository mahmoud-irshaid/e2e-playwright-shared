/**
 * Timeouts shared across specs and fixtures (combine duplicates here).
 */
export const E2E_TIMEOUT_MS = {
  smokeWidgetVisible: 15_000,
  flightSpecNavigation: 60_000,
  flightSpecAction: 30_000,
  flightSearchNavigation: 30_000,
  shortUiPause: 300,
} as const;
