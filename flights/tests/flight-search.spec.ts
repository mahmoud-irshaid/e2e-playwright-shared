import { test, expect } from "../../fixtures/auth.fixture";
import { FlightSearchPage } from "../page-objects/FlightSearchPage";
import { FlightResultsPage } from "../page-objects/FlightResultsPage";
import {
  FLIGHT_SEARCH_ONE_WAY,
  FLIGHT_SEARCH_DOMESTIC,
  FLIGHT_SEARCH_ROUND_TRIP,
} from "../test-data";
import { E2E_TIMEOUT_MS } from "../../shared/e2e-timeouts";
import { FLIGHT_RAISE_URL_REGEX } from "../../shared/flight-urls";
import { getFutureDate, formatDate } from "../../utils/test-helpers";

test.use({
  navigationTimeout: E2E_TIMEOUT_MS.flightSpecNavigation,
  actionTimeout: E2E_TIMEOUT_MS.flightSpecAction,
});

let searchPage: FlightSearchPage;
let resultsPage: FlightResultsPage;

// ─── One Way ──────────────────────────────────────────────────────

test.describe("Flight Search - One Way", () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    searchPage = new FlightSearchPage(authenticatedPage);
    resultsPage = new FlightResultsPage(authenticatedPage);
    await searchPage.goto();
  });

  test("should search for one-way domestic flight (RUH to JED)", async () => {
    await searchPage.selectTripType("oneWay");
    await searchPage.setOrigin(FLIGHT_SEARCH_DOMESTIC.origin);
    await searchPage.setDestination(FLIGHT_SEARCH_DOMESTIC.destination);
    await searchPage.setDepartureDate(FLIGHT_SEARCH_DOMESTIC.departureDate);
    await searchPage.selectFirstChargeCode();
    await searchPage.submitSearch();

    await searchPage.waitForSearchNavigation(
      E2E_TIMEOUT_MS.flightSearchNavigation,
    );
    await resultsPage.waitForResults();

    const flightCount = await resultsPage.getFlightCount();
    const noResults = await resultsPage.hasNoResults();
    expect(flightCount > 0 || noResults).toBeTruthy();
  });

  test("should search for one-way international flight (RUH to DXB)", async () => {
    await searchPage.selectTripType("oneWay");
    await searchPage.setOrigin(FLIGHT_SEARCH_ONE_WAY.origin);
    await searchPage.setDestination(FLIGHT_SEARCH_ONE_WAY.destination);
    await searchPage.setDepartureDate(FLIGHT_SEARCH_ONE_WAY.departureDate);
    await searchPage.selectFirstChargeCode();
    await searchPage.submitSearch();

    await searchPage.waitForSearchNavigation(
      E2E_TIMEOUT_MS.flightSearchNavigation,
    );
    await resultsPage.waitForResults();

    const flightCount = await resultsPage.getFlightCount();
    const noResults = await resultsPage.hasNoResults();
    expect(flightCount > 0 || noResults).toBeTruthy();
  });

  test("should display search results after successful search", async () => {
    await searchPage.selectTripType("oneWay");
    await searchPage.setOrigin("RUH");
    await searchPage.setDestination("JED");
    await searchPage.setDepartureDate(FLIGHT_SEARCH_DOMESTIC.departureDate);
    await searchPage.selectFirstChargeCode();
    await searchPage.submitSearch();

    await searchPage.waitForSearchNavigation(
      E2E_TIMEOUT_MS.flightSearchNavigation,
    );
    await resultsPage.waitForResults();

    const count = await resultsPage.getFlightCount();
    if (count > 0) {
      await resultsPage.expectFlightsVisible();
      const foundText = await resultsPage.getFlightsFoundText();
      expect(foundText).toBeTruthy();
    } else {
      const noResults = await resultsPage.hasNoResults();
      expect(noResults).toBeTruthy();
    }
  });

  test("should show error for invalid search criteria", async () => {
    await searchPage.selectTripType("oneWay");
    // Submit without filling origin, destination, date, or charge code
    await searchPage.submitSearch();

    // Should stay on home page — not navigate
    const url = searchPage.page.url();
    expect(url).not.toMatch(FLIGHT_RAISE_URL_REGEX);

    const hasErrors = await searchPage.hasValidationErrors();
    expect(hasErrors).toBeTruthy();
  });
});

// ─── Round Trip ───────────────────────────────────────────────────

test.describe("Flight Search - Round Trip", () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    searchPage = new FlightSearchPage(authenticatedPage);
    resultsPage = new FlightResultsPage(authenticatedPage);
    await searchPage.goto();
  });

  test("should search for round-trip flight", async () => {
    await searchPage.selectTripType("roundTrip");
    await searchPage.setOrigin(FLIGHT_SEARCH_ROUND_TRIP.origin);
    await searchPage.setDestination(FLIGHT_SEARCH_ROUND_TRIP.destination);
    // Keep calendar open after departure so return date can be selected
    await searchPage.setDepartureDate(
      FLIGHT_SEARCH_ROUND_TRIP.departureDate,
      true,
    );
    await searchPage.setReturnDate(FLIGHT_SEARCH_ROUND_TRIP.returnDate!);
    await searchPage.selectFirstChargeCode();
    await searchPage.submitSearch();

    await searchPage.waitForSearchNavigation(
      E2E_TIMEOUT_MS.flightSearchNavigation,
    );
    await resultsPage.waitForResults();

    const flightCount = await resultsPage.getFlightCount();
    const noResults = await resultsPage.hasNoResults();
    expect(flightCount > 0 || noResults).toBeTruthy();
  });

  test("should require return date for round trip", async () => {
    await searchPage.selectTripType("roundTrip");
    await searchPage.setOrigin("RUH");
    await searchPage.setDestination("JED");
    await searchPage.setDepartureDate(FLIGHT_SEARCH_ROUND_TRIP.departureDate);
    await searchPage.selectFirstChargeCode();
    // Do NOT set return date
    await searchPage.submitSearch();

    const url = searchPage.page.url();
    expect(url).not.toMatch(FLIGHT_RAISE_URL_REGEX);
  });

  test("should show return date picker when round trip is selected", async () => {
    await searchPage.selectTripType("roundTrip");
    const returnVisible = await searchPage.isReturnDateVisible();
    expect(returnVisible).toBeTruthy();
  });

  test("should change trip type tab selection between round trip and one way", async ({
    authenticatedPage,
  }) => {
    await searchPage.selectTripType("roundTrip");
    await searchPage.expectTripTypeSelected("roundTrip");

    await searchPage.selectTripType("oneWay");
    await authenticatedPage.waitForTimeout(E2E_TIMEOUT_MS.shortUiPause);
    await searchPage.expectTripTypeSelected("oneWay");
  });
});

// ─── Multi City ───────────────────────────────────────────────────

test.describe("Flight Search - Multi City", () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    searchPage = new FlightSearchPage(authenticatedPage);
    resultsPage = new FlightResultsPage(authenticatedPage);
    await searchPage.goto();
    await searchPage.selectTripType("multiCity");
  });

  test("should search for multi-city flights", async () => {
    const leg1Date = formatDate(getFutureDate(60));
    const leg2Date = formatDate(getFutureDate(64));

    await searchPage.setMultiCitySegmentOrigin(0, "RUH");
    await searchPage.setMultiCitySegmentDestination(0, "JED");
    await searchPage.setMultiCitySegmentDate(0, leg1Date);

    await searchPage.setMultiCitySegmentOrigin(1, "JED");
    await searchPage.setMultiCitySegmentDestination(1, "DXB");
    await searchPage.setMultiCitySegmentDate(1, leg2Date);

    await searchPage.selectFirstChargeCode();
    await searchPage.submitSearch();

    await searchPage.waitForSearchNavigation(
      E2E_TIMEOUT_MS.flightSearchNavigation,
    );
    await resultsPage.waitForResults();

    const flightCount = await resultsPage.getFlightCount();
    const noResults = await resultsPage.hasNoResults();
    expect(flightCount > 0 || noResults).toBeTruthy();
  });

  test("should allow adding multiple segments", async () => {
    let segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(2);

    await searchPage.addMultiCitySegment();
    segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(3);

    await searchPage.addMultiCitySegment();
    segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(4);
  });

  test("should allow removing segments", async () => {
    await searchPage.addMultiCitySegment();
    let segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(3);

    const removeCount = await searchPage.multiCityRemoveBtns.count();
    await searchPage.multiCityRemoveBtns.nth(removeCount - 1).click();
    await searchPage.page.waitForTimeout(E2E_TIMEOUT_MS.shortUiPause);

    segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(2);
  });

  test("should enforce maximum of 6 segments", async () => {
    for (let i = 0; i < 4; i++) {
      await searchPage.addMultiCitySegment();
    }

    const segmentCount = await searchPage.getMultiCitySegmentCount();
    expect(segmentCount).toBe(6);

    const isDisabled = await searchPage.isAddFlightButtonDisabled();
    const isHidden = !(await searchPage.isAddFlightButtonVisible());
    expect(isDisabled || isHidden).toBeTruthy();
  });

  test("should require at least 2 segments", async () => {
    // Submit without filling segment data — should show validation errors
    await searchPage.submitSearch();

    const url = searchPage.page.url();
    expect(url).not.toMatch(FLIGHT_RAISE_URL_REGEX);

    const hasErrors = await searchPage.hasValidationErrors();
    expect(hasErrors).toBeTruthy();
  });
});
