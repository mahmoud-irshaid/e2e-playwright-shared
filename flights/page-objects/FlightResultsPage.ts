import { Page, Locator, expect } from "@playwright/test";

import { FLIGHT_RAISE_URL_REGEX } from "../../shared/flight-urls";
import {
  FLIGHT_RESULTS_TEST_IDS,
  FLIGHT_RESULTS_TIMEOUT_MS,
} from "./flight-results.constants";
import type { SortOption } from "./flight-results.constants";

export type { SortOption } from "./flight-results.constants";

export class FlightResultsPage {
  // ─── Flight cards ────────────────────────────────────────────────
  readonly flightCards: Locator;
  readonly flightCardSegments: Locator;

  // ─── Loading ─────────────────────────────────────────────────────
  readonly progressBar: Locator;

  // ─── No results ──────────────────────────────────────────────────
  readonly noResultsGeneric: Locator;

  // ─── Sorting ─────────────────────────────────────────────────────
  readonly sortingRecommended: Locator;
  readonly sortingCheapest: Locator;
  readonly sortingShortest: Locator;

  // ─── Results count ───────────────────────────────────────────────
  readonly flightsFoundLabel: Locator;

  // ─── Multi-PNR step-by-step ──────────────────────────────────────
  readonly selectedDepartureContainer: Locator;
  readonly selectedDepartureChangeBtn: Locator;

  // ─── Fare family ───────────────────────────────────────────────
  readonly fareFamilyAccordion: Locator;
  readonly fareFamilyCards: Locator;
  readonly fareFamilySelectButtons: Locator;

  constructor(private page: Page) {
    const ids = FLIGHT_RESULTS_TEST_IDS;
    this.flightCards = page.getByTestId(ids.flightCard);
    this.flightCardSegments = page.getByTestId(ids.flightCardSegment);

    this.progressBar = page.locator('[role="progressbar"]');

    this.noResultsGeneric = page.getByTestId(ids.noResults);

    this.sortingRecommended = page.getByTestId(ids.sortingRecommended);
    this.sortingCheapest = page.getByTestId(ids.sortingCheapest);
    this.sortingShortest = page.getByTestId(ids.sortingShortest);

    this.flightsFoundLabel = page.getByTestId(ids.flightsFound);

    this.selectedDepartureContainer = page.getByTestId(ids.selectedDeparture);
    this.selectedDepartureChangeBtn = page.getByTestId(
      ids.selectedDepartureChange,
    );

    this.fareFamilyAccordion = page.getByTestId(ids.fareFamilyAccordion);
    // Support both legacy and v2 fare family card test IDs
    this.fareFamilyCards = page.locator(
      `[data-testid="${ids.fareFamilyCard}"], [data-testid="${ids.fareFamilyCardV2}"]`,
    );
    this.fareFamilySelectButtons = page.locator(
      `[data-testid="${ids.fareFamilySelectLegacy}"], [data-testid="${ids.fareFamilySelectV2}"]`,
    );
  }

  // ─── Wait helpers ────────────────────────────────────────────────

  async waitForResults(timeout = FLIGHT_RESULTS_TIMEOUT_MS.resultsLoading) {
    // Wait for progress bar to appear (loading indicator)
    await this.progressBar
      .waitFor({
        state: "visible",
        timeout: FLIGHT_RESULTS_TIMEOUT_MS.progressShow,
      })
      .catch(() => {});

    // Wait for the progress bar to disappear (loading complete)
    await this.progressBar
      .waitFor({ state: "hidden", timeout })
      .catch(() => {});

    // After loading, wait for either flight cards or no-results message
    const cardsOrNoResults = Promise.race([
      this.flightCards
        .first()
        .waitFor({
          state: "visible",
          timeout: FLIGHT_RESULTS_TIMEOUT_MS.cardsOrNoResults,
        })
        .then(() => "cards"),
      this.noResultsGeneric
        .waitFor({
          state: "visible",
          timeout: FLIGHT_RESULTS_TIMEOUT_MS.cardsOrNoResults,
        })
        .then(() => "noResults"),
    ]).catch(() => "timeout");

    await cardsOrNoResults;
    await this.page.waitForTimeout(
      FLIGHT_RESULTS_TIMEOUT_MS.afterResultsSettle,
    );
  }

  async waitForFlightCards(timeout = FLIGHT_RESULTS_TIMEOUT_MS.flightCards) {
    await this.flightCards.first().waitFor({ state: "visible", timeout });
  }

  // ─── Counts ──────────────────────────────────────────────────────

  async getFlightCount(): Promise<number> {
    await this.page.waitForTimeout(FLIGHT_RESULTS_TIMEOUT_MS.countPoll);
    return this.flightCards.count();
  }

  async getFlightsFoundText(): Promise<string> {
    return (await this.flightsFoundLabel.textContent()) ?? "";
  }

  // ─── Multi-PNR detection ─────────────────────────────────────────
  // NOTE: Call this AFTER selecting an outbound flight — the selected
  // departure container only appears once an outbound is chosen.

  async isStepByStepFlow(): Promise<boolean> {
    return this.selectedDepartureContainer
      .isVisible({ timeout: FLIGHT_RESULTS_TIMEOUT_MS.stepByStepDetect })
      .catch(() => false);
  }

  // ─── Flight card interactions ────────────────────────────────────

  private getFlightCard(index: number): Locator {
    return this.flightCards.nth(index);
  }

  async selectFlight(index = 0) {
    const card = this.getFlightCard(index);
    await card.scrollIntoViewIfNeeded();

    const selectBtn = card.getByTestId(FLIGHT_RESULTS_TEST_IDS.selectFlight);
    const checkPricesBtn = card.getByTestId(
      FLIGHT_RESULTS_TEST_IDS.checkPrices,
    );

    if (await selectBtn.isVisible().catch(() => false)) {
      await selectBtn.click();
    } else if (await checkPricesBtn.isVisible().catch(() => false)) {
      await checkPricesBtn.click();
    } else {
      await card.click();
    }
  }

  async selectOutboundFlight(index = 0) {
    await this.selectFlight(index);
    await this.selectedDepartureContainer.waitFor({
      state: "visible",
      timeout: FLIGHT_RESULTS_TIMEOUT_MS.outboundSelected,
    });
  }

  async selectInboundFlight(index = 0) {
    await expect(this.selectedDepartureContainer).toBeVisible();
    await this.selectFlight(index);
  }

  async changeOutboundSelection() {
    await this.selectedDepartureChangeBtn.click();
    await this.selectedDepartureContainer
      .waitFor({
        state: "hidden",
        timeout: FLIGHT_RESULTS_TIMEOUT_MS.outboundHidden,
      })
      .catch(() => {});
  }

  // ─── Price ───────────────────────────────────────────────────────

  async getFlightPrice(index = 0): Promise<string> {
    const card = this.getFlightCard(index);
    const priceBlock = card
      .getByTestId(FLIGHT_RESULTS_TEST_IDS.priceValue)
      .or(card.getByTestId(FLIGHT_RESULTS_TEST_IDS.flightCardPriceSection));

    if (
      await priceBlock
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      return (await priceBlock.first().textContent()) ?? "";
    }
    return "";
  }

  // ─── Flight details ──────────────────────────────────────────────

  async clickFlightDetails(index = 0) {
    const card = this.getFlightCard(index);
    const viewDetailsBtn = card.getByTestId(
      FLIGHT_RESULTS_TEST_IDS.viewDetails,
    );
    await viewDetailsBtn.click();
  }

  // ─── Sorting ─────────────────────────────────────────────────────

  async sortBy(option: SortOption) {
    const sortLocators: Record<SortOption, Locator> = {
      recommended: this.sortingRecommended,
      cheapest: this.sortingCheapest,
      shortest: this.sortingShortest,
    };
    await sortLocators[option].click();
    await this.page.waitForTimeout(FLIGHT_RESULTS_TIMEOUT_MS.sortClickSettle);
  }

  async isSortOptionSelected(option: SortOption): Promise<boolean> {
    const sortLocators: Record<SortOption, Locator> = {
      recommended: this.sortingRecommended,
      cheapest: this.sortingCheapest,
      shortest: this.sortingShortest,
    };
    // MUI makeStyles generates class names like "makeStyles-selected-123"
    const classAttr =
      (await sortLocators[option]
        .locator("> div")
        .first()
        .getAttribute("class")) ?? "";
    return classAttr.includes("selected");
  }

  // ─── No results ──────────────────────────────────────────────────

  async hasNoResults(): Promise<boolean> {
    return this.noResultsGeneric
      .isVisible({ timeout: FLIGHT_RESULTS_TIMEOUT_MS.stepByStepDetect })
      .catch(() => false);
  }

  // ─── Fare family ───────────────────────────────────────────────

  async isFareFamilyVisible(
    timeout = FLIGHT_RESULTS_TIMEOUT_MS.fareFamilyDefault,
  ): Promise<boolean> {
    // Check for V2 fare family cards first, then legacy accordion
    return Promise.race([
      this.fareFamilyCards
        .first()
        .waitFor({ state: "visible", timeout })
        .then(() => true),
      this.fareFamilyAccordion
        .waitFor({ state: "visible", timeout })
        .then(() => true),
    ]).catch(() => false);
  }

  async getFareFamilyCount(): Promise<number> {
    return this.fareFamilyCards.count();
  }

  async getFareFamilyNames(): Promise<string[]> {
    const names: string[] = [];
    // V2 uses flights-fare-family-card-header-name; legacy uses card title text
    const nameEls = this.page.locator(
      `[data-testid="${FLIGHT_RESULTS_TEST_IDS.fareFamilyHeaderName}"]`,
    );
    const count = await nameEls.count();
    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const text = await nameEls
          .nth(i)
          .textContent()
          .catch(() => "");
        if (text?.trim()) names.push(text.trim());
      }
    } else {
      // Legacy: extract name from each fare family card header
      const cards = this.fareFamilyCards;
      const cardCount = await cards.count();
      for (let i = 0; i < cardCount; i++) {
        const card = cards.nth(i);
        const header = card.locator('h6, [class*="fareFamilyName"]').first();
        const text = await header.textContent().catch(() => "");
        if (text?.trim()) names.push(text.trim());
      }
    }
    return names;
  }

  async getFareFamilyPrices(): Promise<string[]> {
    const prices: string[] = [];
    // V2 price elements
    const v2PriceEls = this.page.locator(
      `[data-testid="${FLIGHT_RESULTS_TEST_IDS.fareFamilyHeaderPriceV2}"]`,
    );
    // Legacy price elements
    const legacyPriceEls = this.page.locator(
      `[data-testid="${FLIGHT_RESULTS_TEST_IDS.fareFamilyHeaderPriceLegacy}"]`,
    );

    const v2Count = await v2PriceEls.count();
    const legacyCount = await legacyPriceEls.count();

    const priceEls = v2Count > 0 ? v2PriceEls : legacyPriceEls;
    const totalCount = v2Count > 0 ? v2Count : legacyCount;

    for (let i = 0; i < totalCount; i++) {
      const text = await priceEls
        .nth(i)
        .textContent()
        .catch(() => "");
      if (text?.trim()) prices.push(text.trim());
    }
    return prices;
  }

  async selectFareFamily(index = 0) {
    const selectBtn = this.fareFamilySelectButtons.nth(index);
    if (await selectBtn.isVisible().catch(() => false)) {
      await selectBtn.scrollIntoViewIfNeeded();
      await selectBtn.click();
    } else {
      const card = this.fareFamilyCards.nth(index);
      await card.scrollIntoViewIfNeeded();
      await this.page.waitForTimeout(
        FLIGHT_RESULTS_TIMEOUT_MS.fareFamilyCardClickSettle,
      );
      await card.click();
    }
    await this.page.waitForTimeout(
      FLIGHT_RESULTS_TIMEOUT_MS.afterFareFamilyClick,
    );
  }

  /**
   * Select a flight and handle the fare family flow if it appears.
   * "Check Prices" expands fare family options; "Select Flight" navigates directly.
   */
  async selectFlightWithFareFamily(flightIndex = 0, fareFamilyIndex = 0) {
    const card = this.getFlightCard(flightIndex);
    await card.scrollIntoViewIfNeeded();

    const selectBtn = card.getByTestId(FLIGHT_RESULTS_TEST_IDS.selectFlight);
    const checkPricesBtn = card.getByTestId(
      FLIGHT_RESULTS_TEST_IDS.checkPrices,
    );

    if (await checkPricesBtn.isVisible().catch(() => false)) {
      await checkPricesBtn.click();

      // Wait for fare family cards to load INSIDE the clicked flight card
      const ids = FLIGHT_RESULTS_TEST_IDS;
      const cardFfCards = card.locator(
        `[data-testid="${ids.fareFamilyCardV2}"], [data-testid="${ids.fareFamilyCard}"]`,
      );
      await cardFfCards
        .first()
        .waitFor({
          state: "visible",
          timeout: FLIGHT_RESULTS_TIMEOUT_MS.fareFamilyInCard,
        })
        .catch(() => {});
      await this.page.waitForTimeout(
        FLIGHT_RESULTS_TIMEOUT_MS.afterResultsSettle,
      );

      const ffCount = await cardFfCards.count();
      if (ffCount > 0) {
        // Scope select button search to this flight card
        const cardSelectBtn = card
          .locator(
            `[data-testid="${ids.fareFamilySelectV2}"], [data-testid="${ids.fareFamilySelectLegacy}"]`,
          )
          .nth(fareFamilyIndex);

        if (await cardSelectBtn.isVisible().catch(() => false)) {
          await cardSelectBtn.scrollIntoViewIfNeeded();
          await cardSelectBtn.click();
        } else {
          const ffCard = cardFfCards.nth(fareFamilyIndex);
          await ffCard.scrollIntoViewIfNeeded();
          await this.page.waitForTimeout(
            FLIGHT_RESULTS_TIMEOUT_MS.fareFamilyCardClickSettle,
          );
          await ffCard.click();
        }
        await this.page.waitForTimeout(
          FLIGHT_RESULTS_TIMEOUT_MS.afterFareFamilyClick,
        );
      }
    } else if (await selectBtn.isVisible().catch(() => false)) {
      await selectBtn.click();
    } else {
      await card.click();
    }
  }

  // ─── Flight card data extraction ───────────────────────────────

  async getFlightAirlineNames(): Promise<string[]> {
    const names: string[] = [];
    const count = await this.flightCards.count();
    for (let i = 0; i < count; i++) {
      const card = this.flightCards.nth(i);
      const airlineEl = card
        .getByTestId(FLIGHT_RESULTS_TEST_IDS.airlineName)
        .first();
      const text = await airlineEl.textContent().catch(() => "");
      if (text?.trim()) names.push(text.trim());
    }
    return names;
  }

  async getFlightPrices(): Promise<number[]> {
    const prices: number[] = [];
    const count = await this.flightCards.count();
    for (let i = 0; i < count; i++) {
      const card = this.flightCards.nth(i);
      const priceEl = card
        .getByTestId(FLIGHT_RESULTS_TEST_IDS.priceValue)
        .first();
      if (await priceEl.isVisible().catch(() => false)) {
        const text = (await priceEl.textContent()) ?? "";
        const num = parseFloat(text.replace(/[^0-9.]/g, ""));
        if (!isNaN(num)) prices.push(num);
      }
    }
    return prices;
  }

  async getFlightBaggageLabels(): Promise<string[]> {
    const labels: string[] = [];
    const count = await this.flightCards.count();
    for (let i = 0; i < count; i++) {
      const card = this.flightCards.nth(i);
      const baggageEl = card
        .getByTestId(FLIGHT_RESULTS_TEST_IDS.baggageSection)
        .first();
      if (await baggageEl.isVisible().catch(() => false)) {
        const text = (await baggageEl.textContent()) ?? "";
        labels.push(text.trim());
      }
    }
    return labels;
  }

  // ─── Assertions ──────────────────────────────────────────────────

  async expectFlightsVisible(minCount = 1) {
    await this.waitForFlightCards();
    const count = await this.getFlightCount();
    expect(count).toBeGreaterThanOrEqual(minCount);
  }

  async expectOnInboundStep() {
    await expect(this.selectedDepartureContainer).toBeVisible();
  }

  async waitForNavigation(timeout = FLIGHT_RESULTS_TIMEOUT_MS.navigation) {
    await this.page.waitForURL(FLIGHT_RAISE_URL_REGEX, { timeout });
  }
}
