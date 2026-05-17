import { formatDate, getFutureDate } from "../../utils/test-helpers";

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  cabinClass: "Economy" | "Premium Economy" | "Business" | "First";
  adults: number;
  children: number;
  infants: number;
}

export const FLIGHT_SEARCH_ONE_WAY: FlightSearchParams = {
  origin: "RUH",
  destination: "DXB",
  departureDate: formatDate(getFutureDate(60)),
  cabinClass: "Economy",
  adults: 1,
  children: 0,
  infants: 0,
};

export const FLIGHT_SEARCH_DOMESTIC: FlightSearchParams = {
  origin: "RUH",
  destination: "JED",
  departureDate: formatDate(getFutureDate(60)),
  cabinClass: "Economy",
  adults: 1,
  children: 0,
  infants: 0,
};

export const FLIGHT_SEARCH_ROUND_TRIP: FlightSearchParams = {
  origin: "RUH",
  destination: "JED",
  departureDate: formatDate(getFutureDate(60)),
  returnDate: formatDate(getFutureDate(67)),
  cabinClass: "Economy",
  adults: 1,
  children: 0,
  infants: 0,
};

export const FLIGHT_SEARCH_MULTI_TRAVELER: FlightSearchParams = {
  origin: "RUH",
  destination: "DXB",
  departureDate: formatDate(getFutureDate(60)),
  returnDate: formatDate(getFutureDate(67)),
  cabinClass: "Business",
  adults: 2,
  children: 1,
  infants: 0,
};
