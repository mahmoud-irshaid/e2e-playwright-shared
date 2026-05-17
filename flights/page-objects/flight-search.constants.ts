export type TripType = "oneWay" | "roundTrip" | "multiCity";
export type CabinClass = "Economy" | "Premium Economy" | "Business" | "First";

export const CABIN_CLASS_VALUES: Record<CabinClass, string> = {
  Economy: "economy",
  "Premium Economy": "premium_economy",
  Business: "business",
  First: "first",
};

export const TRIP_TYPE_TEST_IDS: Record<TripType, string> = {
  oneWay: "flightSearchWidget--single",
  roundTrip: "flightSearchWidget--round",
  multiCity: "flightSearchWidget--multi",
};

export const FLIGHT_SEARCH_TEST_IDS = {
  widget: "flightSearchWidget",
  tripTypeGroup: "flightSearchWidget--flightType",
  originAutocomplete: "flightAutocomplete--origin",
  destinationAutocomplete: "flightAutocomplete--destination",
  swapButton: "swapFlights--button",
  departureDateBtn: "addDepartDate--button",
  returnDateBtn: "addReturnDate--button",
  datePickerDone: "datePicker--done",
  travelersMenuToggle: "selectCabinClassBtn",
  travelersMenu: "cabinClassMenu",
  adultIncrement: "incrementBtn--travelers.adult",
  adultDecrement: "decrementBtn--travelers.adult",
  childIncrement: "incrementBtn--travelers.child",
  childDecrement: "decrementBtn--travelers.child",
  infantIncrement: "incrementBtn--travelers.infant",
  infantDecrement: "decrementBtn--travelers.infant",
  selectMenuDesktop: "selectMenuDesktop",
  selectMenuDesktopOption: "selectMenuDesktop--option",
  multiCityForm: "multiCityForm",
  addFlightButton: "addFlight--button",
  multiCityRemove: "multiCityForm--remove",
  multiCityDatesNotOrdered: "multiCityForm--datesNotOrdered",
  validationError: "errorMessage",
  submit: "flightForm--submit",
  flightSearchSummaryModify: "flightSearchSummary--modify",
  modifyBtnMobile: "modify-btn",
  closeModal: "closeModal",
} as const;

/** Prefix for multi-city datepicker test ids: `multi-city__datepicker--${index}` */
export const MULTI_CITY_DATEPICKER_PREFIX = "multi-city__datepicker--";

export const FLIGHT_SEARCH_TIMEOUT_MS = {
  widgetVisible: 30_000,
  searchNavigation: 30_000,
  searchResponse: 30_000,
  listbox: 10_000,
  option: 10_000,
  listboxClose: 5_000,
  travelersMenu: 5_000,
  travelersMenuClose: 3_000,
  chargeCodeField: 5_000,
  chargeCodeOption: 5_000,
  modifyWidget: 10_000,
  modalClose: 5_000,
  calendarOpenDelay: 500,
  chargeCodeOpenDelay: 200,
  chargeCodeAfterOpen: 500,
  stepperClick: 100,
  calendarNav: 400,
  multiCitySegmentClick: 300,
  selectFirstChargeCodeSettle: 2_000,
  validationPoll: 300,
} as const;

export const ARABIC_CALENDAR_MONTH_NAMES = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
] as const;

export const CALENDAR_MAX_MONTH_NAV_ATTEMPTS = 12;
