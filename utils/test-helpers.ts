import { Page } from "@playwright/test";

export function getFutureDate(daysFromNow: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateDDMMYYYY(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Wait for network to become idle. Falls back gracefully if the page
 * has persistent connections (SSE, long-polling) that prevent true idle.
 */
export async function waitForNetworkIdle(
  page: Page,
  timeout = 10_000,
): Promise<void> {
  try {
    await page.waitForLoadState("networkidle", { timeout });
  } catch {
    // networkidle may never fire if the app has persistent connections.
    // Fall back to a short wait for the DOM to settle.
    await page.waitForTimeout(1_000);
  }
}

export async function waitForApiResponse(
  page: Page,
  urlPattern: string | RegExp,
  timeout = 30_000,
) {
  return page.waitForResponse(
    (response) => {
      const url = response.url();
      if (typeof urlPattern === "string") return url.includes(urlPattern);
      return urlPattern.test(url);
    },
    { timeout },
  );
}

/**
 * Retry a flaky action with exponential-ish backoff.
 */
export async function retryAction(
  action: () => Promise<void>,
  { maxRetries = 3, delayMs = 1_000 } = {},
): Promise<void> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await action();
      return;
    } catch (error) {
      if (attempt === maxRetries) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
}
