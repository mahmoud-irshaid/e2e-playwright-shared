import { Page, Route } from "@playwright/test";

import { API_PATTERNS } from "./api.constants";

export { API_PATTERNS };

// ─── Mock helpers ────────────────────────────────────────────────

function fulfillJson(route: Route, response: Record<string, unknown>) {
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(response),
  });
}

export async function mockFlightSearch(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.FLIGHT.SEARCH, (route) =>
    fulfillJson(route, response),
  );
  await page.route(API_PATTERNS.FLIGHT.SEARCH_V2, (route) =>
    fulfillJson(route, response),
  );
}

export async function mockFlightFilter(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.FLIGHT.FILTER, (route) =>
    fulfillJson(route, response),
  );
  await page.route(API_PATTERNS.FLIGHT.FILTER_V2, (route) =>
    fulfillJson(route, response),
  );
}

export async function mockFlightSelect(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.FLIGHT.SELECT, (route) =>
    fulfillJson(route, response),
  );
  await page.route(API_PATTERNS.FLIGHT.SELECT_V2, (route) =>
    fulfillJson(route, response),
  );
}

export async function mockFlightSubmit(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.FLIGHT.SUBMIT, (route) => {
    if (route.request().method() === "POST") {
      return fulfillJson(route, response);
    }
    return route.continue();
  });
}

export async function mockMultiPnrSearch(
  page: Page,
  opts: {
    initResponse: Record<string, unknown>;
    outboundResponse: Record<string, unknown>;
    inboundResponse: Record<string, unknown>;
  },
) {
  // Order matters: register more-specific patterns first so they match before the generic init
  await page.route(API_PATTERNS.FLIGHT.OUTBOUND_POLL, (route) =>
    fulfillJson(route, opts.outboundResponse),
  );
  await page.route(API_PATTERNS.FLIGHT.INBOUND_SEARCH, (route) =>
    fulfillJson(route, opts.inboundResponse),
  );
  await page.route(API_PATTERNS.FLIGHT.INIT_ASYNC_SEARCH, (route) =>
    fulfillJson(route, opts.initResponse),
  );
}

export async function mockHotelSearch(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.HOTEL.SEARCH, (route) => {
    const resourceType = route.request().resourceType();
    if (resourceType === "xhr" || resourceType === "fetch") {
      return fulfillJson(route, response);
    }
    return route.continue();
  });
}

export async function mockHotelDetails(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.HOTEL.FIND_HOTEL, (route) =>
    fulfillJson(route, response),
  );
}

export async function mockHotelCart(
  page: Page,
  response: Record<string, unknown>,
) {
  await page.route(API_PATTERNS.HOTEL.GET_CART, (route) =>
    fulfillJson(route, response),
  );
}

// ─── Intercept & log (debugging) ────────────────────────────────

export interface InterceptedCall {
  method: string;
  url: string;
  status: number;
  requestBody: unknown;
  responseBody: unknown;
  timestamp: number;
}

/**
 * Attach a listener to log API calls matching the given pattern.
 * Returns a mutable array that accumulates entries as responses arrive.
 *
 * @param urlSubstring — plain substring to match against the response URL.
 *   Pass an empty string to capture all responses.
 */
export function interceptApiCalls(
  page: Page,
  urlSubstring = "",
): InterceptedCall[] {
  const calls: InterceptedCall[] = [];

  page.on("response", async (response) => {
    const url = response.url();
    if (urlSubstring && !url.includes(urlSubstring)) return;

    let requestBody: unknown = null;
    try {
      requestBody = response.request().postDataJSON();
    } catch {
      requestBody = response.request().postData();
    }

    let responseBody: unknown = null;
    try {
      responseBody = await response.json();
    } catch {
      /* non-JSON response */
    }

    calls.push({
      method: response.request().method(),
      url,
      status: response.status(),
      requestBody,
      responseBody,
      timestamp: Date.now(),
    });
  });

  return calls;
}

export async function passthrough(route: Route) {
  return route.continue();
}
