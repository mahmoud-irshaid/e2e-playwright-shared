import { Page, Locator, expect } from "@playwright/test";

import {
  FLIGHT_RAISE_URL_REGEX,
  FLIGHT_SEARCH_RESPONSE_URL_PARTS,
} from "../../shared/flight-urls";
import {
  ARABIC_CALENDAR_MONTH_NAMES,
  CABIN_CLASS_VALUES,
  CALENDAR_MAX_MONTH_NAV_ATTEMPTS,
  FLIGHT_SEARCH_TEST_IDS,
  FLIGHT_SEARCH_TIMEOUT_MS,
  MULTI_CITY_DATEPICKER_PREFIX,
  TRIP_TYPE_TEST_IDS,
} from "./flight-search.constants";
import type { CabinClass, TripType } from "./flight-search.constants";

export type { CabinClass, TripType } from "./flight-search.constants";

export interface FlightSearchParams {
  tripType?: TripType;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  cabinClass?: CabinClass;
  adults?: number;
  children?: number;
  infants?: number;
  chargeCode?: string;
}

export class FlightSearchPage {
  // ─── Root ────────────────────────────────────────────────────────
  readonly widget: Locator;
  readonly form: Locator;

  // ─── Trip type ───────────────────────────────────────────────────
  readonly tripTypeGroup: Locator;

  // ─── Airport selectors ───────────────────────────────────────────
  readonly originAutocomplete: Locator;
  readonly destinationAutocomplete: Locator;
  readonly swapButton: Locator;

  // ─── Date pickers ────────────────────────────────────────────────
  readonly departureDateBtn: Locator;
  readonly returnDateBtn: Locator;
  readonly datePickerDoneBtn: Locator;

  // ─── Travelers & cabin ───────────────────────────────────────────
  readonly travelersMenuToggle: Locator;
  readonly travelersMenu: Locator;
  readonly adultIncrement: Locator;
  readonly adultDecrement: Locator;
  readonly childIncrement: Locator;
  readonly childDecrement: Locator;
  readonly infantIncrement: Locator;
  readonly infantDecrement: Locator;

  // ─── Charge code ─────────────────────────────────────────────────
  readonly chargeCodeField: Locator;

  // ─── Multi-city ──────────────────────────────────────────────────
  readonly multiCityForm: Locator;
  readonly addFlightBtn: Locator;
  readonly multiCityRemoveBtns: Locator;
  readonly multiCityDatesError: Locator;

  // ─── Validation ──────────────────────────────────────────────────
  readonly validationErrors: Locator;

  // ─── Submit ──────────────────────────────────────────────────────
  readonly submitButton: Locator;

  constructor(readonly page: Page) {
    const ids = FLIGHT_SEARCH_TEST_IDS;
    this.widget = page.getByTestId(ids.widget);
    this.form = page.locator("form#widgetForm");

    this.tripTypeGroup = page.getByTestId(ids.tripTypeGroup);

    this.originAutocomplete = page.getByTestId(ids.originAutocomplete);
    this.destinationAutocomplete = page.getByTestId(
      ids.destinationAutocomplete,
    );
    this.swapButton = page.getByTestId(ids.swapButton);

    this.departureDateBtn = page.getByTestId(ids.departureDateBtn);
    this.returnDateBtn = page.getByTestId(ids.returnDateBtn);
    this.datePickerDoneBtn = page.getByTestId(ids.datePickerDone);

    this.travelersMenuToggle = page.getByTestId(ids.travelersMenuToggle);
    this.travelersMenu = page.getByTestId(ids.travelersMenu);
    this.adultIncrement = page.getByTestId(ids.adultIncrement);
    this.adultDecrement = page.getByTestId(ids.adultDecrement);
    this.childIncrement = page.getByTestId(ids.childIncrement);
    this.childDecrement = page.getByTestId(ids.childDecrement);
    this.infantIncrement = page.getByTestId(ids.infantIncrement);
    this.infantDecrement = page.getByTestId(ids.infantDecrement);

    // FieldWithErrorMsg doesn't forward data-testid to the DOM.
    // Find the charge code MUI Select by the hidden input name or by the label text.
    this.chargeCodeField = page.getByTestId(ids.selectMenuDesktop).filter({
      has: page.locator('input[name="chargeCode"], [name="chargeCode"]'),
    });

    this.multiCityForm = page.getByTestId(ids.multiCityForm);
    this.addFlightBtn = page.getByTestId(ids.addFlightButton);
    this.multiCityRemoveBtns = page.getByTestId(ids.multiCityRemove);
    this.multiCityDatesError = page.getByTestId(ids.multiCityDatesNotOrdered);

    this.validationErrors = page.getByTestId(ids.validationError);

    this.submitButton = page.getByTestId(ids.submit);
  }

  async goto() {
    await this.page.goto("/", { waitUntil: "domcontentloaded" });
    await this.widget.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.widgetVisible,
    });
  }

  // ─── Trip type ───────────────────────────────────────────────────

  async selectTripType(type: TripType) {
    const tab = this.page.getByTestId(TRIP_TYPE_TEST_IDS[type]);
    await tab.click();
  }

  // ─── Airport autocomplete ───────────────────────────────────────

  private async fillAutocomplete(locator: Locator, airportCode: string) {
    const input = locator.locator("input").first();
    await input.click();
    await input.clear();
    await input.fill(airportCode);

    // disablePortal is set, so the listbox renders inside the autocomplete wrapper.
    // Use a page-level listbox selector as MUI may hoist it.
    const listbox = this.page.locator('[role="listbox"]');
    await listbox.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.listbox,
    });

    const option = listbox
      .locator('[role="option"]')
      .filter({
        hasText: new RegExp(airportCode, "i"),
      })
      .first();
    await option.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.option,
    });
    await option.click();

    // Wait for the listbox to close after selection
    await listbox
      .waitFor({
        state: "hidden",
        timeout: FLIGHT_SEARCH_TIMEOUT_MS.listboxClose,
      })
      .catch(() => {});
  }

  async setOrigin(airportCode: string) {
    await this.fillAutocomplete(this.originAutocomplete, airportCode);
  }

  async setDestination(airportCode: string) {
    await this.fillAutocomplete(this.destinationAutocomplete, airportCode);
  }

  // ─── Date pickers ────────────────────────────────────────────────

  async setDepartureDate(date: string, keepCalendarOpen = false) {
    await this.departureDateBtn.click();
    await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.calendarOpenDelay);
    await this.selectCalendarDate(date, keepCalendarOpen);
  }

  async setReturnDate(date: string) {
    // For DateRangePicker, the calendar may already be open after selecting departure.
    const calendarVisible = await this.form
      .locator(".DayPicker, .CalendarMonthGrid")
      .first()
      .isVisible()
      .catch(() => false);

    if (!calendarVisible) {
      await this.returnDateBtn.click();
      await this.page.waitForTimeout(
        FLIGHT_SEARCH_TIMEOUT_MS.calendarOpenDelay,
      );
    }

    await this.selectCalendarDate(date, false);
  }

  private getArabicMonthName(monthIndex: number): string {
    return ARABIC_CALENDAR_MONTH_NAMES[monthIndex];
  }

  private async selectCalendarDate(date: string, keepOpen = false) {
    const [year, month, day] = date.split("-").map(Number);
    const arMonth = this.getArabicMonthName(month - 1);
    const enMonth = new Date(year, month - 1).toLocaleString("en-US", {
      month: "long",
    });

    // Scope to form to avoid matching dashboard calendars
    const scope = this.form;

    for (
      let attempt = 0;
      attempt < CALENDAR_MAX_MONTH_NAV_ATTEMPTS;
      attempt++
    ) {
      // Match day cells by day number + year in aria-label
      const dayCells = scope.locator(
        `td.CalendarDay[aria-label*=" ${day} "][aria-label*="${year}"]`,
      );
      const count = await dayCells.count();

      for (let i = 0; i < count; i++) {
        const cell = dayCells.nth(i);
        const isVisible = await cell.isVisible().catch(() => false);
        if (!isVisible) continue;

        const ariaDisabled =
          (await cell.getAttribute("aria-disabled")) ?? "false";
        if (ariaDisabled === "true") continue;

        // Verify the MONTH matches to avoid picking same day from a different month
        const ariaLabel = (await cell.getAttribute("aria-label")) ?? "";
        if (!ariaLabel.includes(arMonth) && !ariaLabel.includes(enMonth))
          continue;

        await cell.click();
        if (
          !keepOpen &&
          (await this.datePickerDoneBtn.isVisible().catch(() => false))
        ) {
          await this.datePickerDoneBtn.click();
        }
        return;
      }

      // Day not found in current view — navigate forward
      const nextButton = scope
        .locator(
          '[aria-label*="forward"], [aria-label*="next month"], [aria-label*="Next month"]',
        )
        .first();

      if (await nextButton.isEnabled().catch(() => false)) {
        await nextButton.click();
        await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.calendarNav);
      } else {
        break;
      }
    }
  }

  // ─── Travelers ───────────────────────────────────────────────────

  async openTravelersMenu() {
    const isVisible = await this.travelersMenu.isVisible().catch(() => false);
    if (!isVisible) {
      await this.travelersMenuToggle.click();
      await this.travelersMenu.waitFor({
        state: "visible",
        timeout: FLIGHT_SEARCH_TIMEOUT_MS.travelersMenu,
      });
    }
  }

  async closeTravelersMenu() {
    const isVisible = await this.travelersMenu.isVisible().catch(() => false);
    if (isVisible) {
      // Click outside to close
      await this.page.keyboard.press("Escape");
      await this.travelersMenu
        .waitFor({
          state: "hidden",
          timeout: FLIGHT_SEARCH_TIMEOUT_MS.travelersMenuClose,
        })
        .catch(() => {});
    }
  }

  async setTravelers(adults: number, children = 0, infants = 0) {
    await this.openTravelersMenu();

    await this.adjustStepper(
      this.adultIncrement,
      this.adultDecrement,
      adults,
      1,
    );
    if (children > 0) {
      await this.adjustStepper(
        this.childIncrement,
        this.childDecrement,
        children,
        0,
      );
    }
    if (infants > 0) {
      await this.adjustStepper(
        this.infantIncrement,
        this.infantDecrement,
        infants,
        0,
      );
    }
  }

  private async adjustStepper(
    incrementBtn: Locator,
    decrementBtn: Locator,
    target: number,
    defaultValue: number,
  ) {
    let current = defaultValue;
    while (current < target) {
      await incrementBtn.click();
      current++;
      await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.stepperClick);
    }
    while (current > target && current > 0) {
      await decrementBtn.click();
      current--;
      await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.stepperClick);
    }
  }

  // ─── Cabin class ─────────────────────────────────────────────────

  async selectCabinClass(cabin: CabinClass) {
    await this.openTravelersMenu();

    const cabinValue = CABIN_CLASS_VALUES[cabin];

    // The cabin class select is inside the travelers menu
    const selectWrapper = this.travelersMenu
      .locator(`[data-testid="${FLIGHT_SEARCH_TEST_IDS.selectMenuDesktop}"]`)
      .first();
    await selectWrapper.click();

    // MUI Select renders options in a portal — use page-level locator
    const option = this.page
      .locator('[role="option"]')
      .filter({
        has: this.page.locator(`[data-value="${cabinValue}"]`),
      })
      .or(this.page.locator(`[role="option"][data-value="${cabinValue}"]`))
      .or(
        this.page
          .locator(
            `[data-testid="${FLIGHT_SEARCH_TEST_IDS.selectMenuDesktopOption}"]`,
          )
          .filter({
            hasText: new RegExp(cabin, "i"),
          }),
      )
      .first();

    await option.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeOption,
    });
    await option.click();
  }

  // ─── Multi-city ───────────────────────────────────────────────────

  async addMultiCitySegment() {
    await this.addFlightBtn.click();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.multiCitySegmentClick,
    );
  }

  async removeMultiCitySegment(index: number) {
    const removeBtn = this.multiCityRemoveBtns.nth(index);
    await removeBtn.click();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.multiCitySegmentClick,
    );
  }

  async getMultiCitySegmentCount(): Promise<number> {
    // Each segment has its own datepicker; count them
    const datepickers = this.page.locator(
      `[data-testid^="${MULTI_CITY_DATEPICKER_PREFIX}"]`,
    );
    return datepickers.count();
  }

  /**
   * Set origin for a specific multi-city segment.
   * In multi-city mode, multiple AirportSelectors share the same testid;
   * use nth() to target the correct segment.
   */
  async setMultiCitySegmentOrigin(segmentIndex: number, airportCode: string) {
    const origins = this.page.getByTestId(
      FLIGHT_SEARCH_TEST_IDS.originAutocomplete,
    );
    const origin = origins.nth(segmentIndex);
    await this.fillAutocomplete(origin, airportCode);
  }

  async setMultiCitySegmentDestination(
    segmentIndex: number,
    airportCode: string,
  ) {
    const destinations = this.page.getByTestId(
      FLIGHT_SEARCH_TEST_IDS.destinationAutocomplete,
    );
    const destination = destinations.nth(segmentIndex);
    await this.fillAutocomplete(destination, airportCode);
  }

  async setMultiCitySegmentDate(segmentIndex: number, date: string) {
    const datepicker = this.page.getByTestId(
      `${MULTI_CITY_DATEPICKER_PREFIX}${segmentIndex}`,
    );
    // The datepicker wrapper has an overlay button on top of the input.
    // Use force: true to bypass pointer event interception.
    const input = datepicker.locator("input").first();
    if (await input.isVisible().catch(() => false)) {
      await input.click({ force: true });
    } else {
      await datepicker.click({ force: true });
    }
    await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.calendarOpenDelay);
    await this.selectCalendarDate(date);
  }

  // ─── Charge code ─────────────────────────────────────────────────

  async selectChargeCode(code: string) {
    try {
      await this.chargeCodeField.waitFor({
        state: "visible",
        timeout: FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeField,
      });
    } catch {
      return;
    }

    const selectTrigger = this.chargeCodeField
      .locator('[role="button"]')
      .first();
    await selectTrigger.focus();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeOpenDelay,
    );
    await this.page.keyboard.press("Space");
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeAfterOpen,
    );

    const option = this.page
      .getByTestId(FLIGHT_SEARCH_TEST_IDS.selectMenuDesktopOption)
      .filter({
        hasText: new RegExp(code, "i"),
      })
      .first();
    await option.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeOption,
    });
    await option.click();
  }

  /**
   * Select the first available charge code from the dropdown.
   * The charge code field loads asynchronously. If only 1 charge code exists,
   * it's auto-selected and the section is hidden — this method handles both cases.
   *
   * The travelers section can overlap the charge code field, intercepting
   * pointer events. We open the MUI Select via focus + Space which bypasses
   * the overlay entirely. MUI Select listens for mousedown (not click), so
   * standard Playwright click({ force: true }) on overlaid elements doesn't work.
   */
  async selectFirstChargeCode() {
    await this.closeTravelersMenu();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.selectFirstChargeCodeSettle,
    );

    const chargeCodeWrapper = this.chargeCodeField;
    const isVisible = await chargeCodeWrapper.isVisible().catch(() => false);
    if (!isVisible) return;

    await chargeCodeWrapper.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.multiCitySegmentClick,
    );

    const selectTrigger = chargeCodeWrapper.locator('[role="button"]').first();
    await selectTrigger.focus();
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeOpenDelay,
    );
    await this.page.keyboard.press("Space");
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeAfterOpen,
    );

    const firstOption = this.page
      .getByTestId(FLIGHT_SEARCH_TEST_IDS.selectMenuDesktopOption)
      .first();
    if (
      await firstOption
        .isVisible({ timeout: FLIGHT_SEARCH_TIMEOUT_MS.chargeCodeOption })
        .catch(() => false)
    ) {
      await firstOption.click();
    } else {
      await this.page.keyboard.press("Escape");
    }
    await this.page.waitForTimeout(
      FLIGHT_SEARCH_TIMEOUT_MS.multiCitySegmentClick,
    );
  }

  // ─── Submit ──────────────────────────────────────────────────────

  async submitSearch() {
    await this.closeTravelersMenu();
    await this.submitButton.click();
  }

  // ─── Convenience: full search flow ───────────────────────────────

  async searchFlight(params: FlightSearchParams) {
    if (params.tripType) {
      await this.selectTripType(params.tripType);
    }

    await this.setOrigin(params.origin);
    await this.setDestination(params.destination);
    await this.setDepartureDate(params.departureDate);

    if (params.returnDate) {
      await this.setReturnDate(params.returnDate);
    }

    const needsTravelerChange =
      (params.adults && params.adults > 1) ||
      (params.children && params.children > 0) ||
      (params.infants && params.infants > 0);

    if (needsTravelerChange) {
      await this.setTravelers(
        params.adults ?? 1,
        params.children ?? 0,
        params.infants ?? 0,
      );
    }

    if (params.cabinClass && params.cabinClass !== "Economy") {
      await this.selectCabinClass(params.cabinClass);
    }

    if (params.chargeCode) {
      await this.selectChargeCode(params.chargeCode);
    } else {
      await this.selectFirstChargeCode();
    }

    await this.submitSearch();
  }

  // ─── Assertions ──────────────────────────────────────────────────

  async expectWidgetVisible() {
    await expect(this.widget).toBeVisible();
  }

  async expectTripTypeSelected(type: TripType) {
    const tab = this.page.getByTestId(TRIP_TYPE_TEST_IDS[type]);
    await expect(tab).toHaveAttribute("aria-selected", "true");
  }

  async waitForSearchNavigation(
    timeout = FLIGHT_SEARCH_TIMEOUT_MS.searchNavigation,
  ) {
    await this.page.waitForURL(FLIGHT_RAISE_URL_REGEX, {
      timeout,
      waitUntil: "domcontentloaded",
    });
  }

  async waitForSearchResults(
    timeout = FLIGHT_SEARCH_TIMEOUT_MS.searchResponse,
  ) {
    await this.page.waitForResponse(
      (response) => {
        const url = response.url();
        return FLIGHT_SEARCH_RESPONSE_URL_PARTS.some((part) =>
          url.includes(part),
        );
      },
      { timeout },
    );
  }

  // ─── Modify search (from results page) ──────────────────────────

  async openModifySearch() {
    const modifyBtn = this.page.getByTestId(
      FLIGHT_SEARCH_TEST_IDS.flightSearchSummaryModify,
    );
    // Desktop: button inside the summary strip
    if (await modifyBtn.isVisible().catch(() => false)) {
      await modifyBtn.click();
    } else {
      // Mobile: modify button may have a different testid
      const mobileModify = this.page.getByTestId(
        FLIGHT_SEARCH_TEST_IDS.modifyBtnMobile,
      );
      await mobileModify.click();
    }
    await this.widget.waitFor({
      state: "visible",
      timeout: FLIGHT_SEARCH_TIMEOUT_MS.modifyWidget,
    });
  }

  async closeModifySearch() {
    const closeBtn = this.page.getByTestId(FLIGHT_SEARCH_TEST_IDS.closeModal);
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await this.widget
        .waitFor({
          state: "hidden",
          timeout: FLIGHT_SEARCH_TIMEOUT_MS.modalClose,
        })
        .catch(() => {});
    }
  }

  // ─── Validation helpers ──────────────────────────────────────────

  async getValidationErrors(): Promise<string[]> {
    await this.page.waitForTimeout(FLIGHT_SEARCH_TIMEOUT_MS.validationPoll);
    const count = await this.validationErrors.count();
    const errors: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = await this.validationErrors.nth(i).textContent();
      if (text?.trim()) errors.push(text.trim());
    }
    return errors;
  }

  async hasValidationErrors(): Promise<boolean> {
    const errors = await this.getValidationErrors();
    return errors.length > 0;
  }

  async getOriginValue(): Promise<string> {
    const input = this.originAutocomplete.locator("input").first();
    return (await input.inputValue()) ?? "";
  }

  async getDestinationValue(): Promise<string> {
    const input = this.destinationAutocomplete.locator("input").first();
    return (await input.inputValue()) ?? "";
  }

  async isReturnDateVisible(): Promise<boolean> {
    return this.returnDateBtn.isVisible().catch(() => false);
  }

  async isAddFlightButtonVisible(): Promise<boolean> {
    return this.addFlightBtn.isVisible().catch(() => false);
  }

  async isAddFlightButtonDisabled(): Promise<boolean> {
    const disabled = await this.addFlightBtn.getAttribute("disabled");
    const ariaDisabled = await this.addFlightBtn.getAttribute("aria-disabled");
    const classAttr = (await this.addFlightBtn.getAttribute("class")) ?? "";
    return (
      disabled !== null ||
      ariaDisabled === "true" ||
      classAttr.includes("disabled")
    );
  }

  async isIncrementDisabled(locator: Locator): Promise<boolean> {
    const disabled = await locator.getAttribute("disabled");
    const ariaDisabled = await locator.getAttribute("aria-disabled");
    return disabled !== null || ariaDisabled === "true";
  }
}
