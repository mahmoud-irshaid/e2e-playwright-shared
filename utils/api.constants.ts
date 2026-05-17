// ─── API URL patterns (Playwright glob syntax) ──────────────────

export const API_PATTERNS = {
  AUTH: {
    LOGIN: "**/login/login",
    REFRESH_TOKEN: "**/login/login/refresh",
    TENANTS: "**/login/login/tenants",
  },
  FLIGHT: {
    SEARCH: "**/flights/search**",
    SEARCH_V2: "**/gateway/flight/search?**",
    FILTER: "**/flights/results/**",
    FILTER_V2: "**/gateway/flight/results/**",
    SELECT: "**/flights/select",
    SELECT_V2: "**/gateway/flight/select",
    SUBMIT: "**/travel-service/requests",
    FARE_RULES: "**/gateway/flight/fare-rules**",
    FARE_FAMILIES: "**/gateway/flight/fetch-fare-families",
    // Multi-PNR — INIT must not match the poll/inbound sub-paths
    INIT_ASYNC_SEARCH: "**/gateway/flight/v2/search",
    OUTBOUND_POLL: "**/gateway/flight/v2/search/*/poll",
    INBOUND_SEARCH: "**/gateway/flight/v2/search/*/inbound/**",
  },
  HOTEL: {
    SEARCH: "**/hotels/**",
    FIND_HOTEL: "**/api/enigma/findHotels/**",
    GET_CART: "**/api/enigma/cart/**",
    CREATE_SALE: "**/api/enigma/sale",
    GET_SALE: "**/api/enigma/sale/**",
  },
  SHARED: {
    ROUTES: "**/travel-service/routes/autocomplete/**",
    AIRPORTS: "**/travel-service/airports**",
    CHARGE_CODES: "**/travel-service/customer/chargeCodes**",
    CREDIT_LIMIT: "**/gateway/customer/credit-limit/**",
    CONSTANTS: "**/travel-service/config/constants",
    COUNTRIES: "**/travel-service/countries",
    USER_PROFILE: "**/users/users/profile",
  },
} as const;
