/** Shared flight booking / raise URL pattern (search navigation). */
export const FLIGHT_RAISE_URL_REGEX = /\/travelrequest\/raise\/flight|\/travel-case\/raise\/flight/;

export const FLIGHT_SEARCH_WIDGET_TEST_ID = "flightSearchWidget";

/** Substrings matched in `waitForResponse` for flight search XHR. */
export const FLIGHT_SEARCH_RESPONSE_URL_PARTS = [
  "/flights/search",
  "/gateway/flight/search",
] as const;
