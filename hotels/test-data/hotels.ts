import { formatDate, getFutureDate } from "../../utils/test-helpers";

export interface HotelSearchParams {
  destination: string;
  destinationLabel: string;
  checkIn: string;
  checkOut: string;
  rooms: { adults: number; children: number }[];
}

export const HOTEL_SEARCH_DUBAI: HotelSearchParams = {
  destination: "dubai",
  destinationLabel: "Dubai",
  checkIn: formatDate(getFutureDate(14)),
  checkOut: formatDate(getFutureDate(17)),
  rooms: [{ adults: 1, children: 0 }],
};

export const HOTEL_SEARCH_RIYADH: HotelSearchParams = {
  destination: "riyadh",
  destinationLabel: "Riyadh",
  checkIn: formatDate(getFutureDate(14)),
  checkOut: formatDate(getFutureDate(16)),
  rooms: [{ adults: 2, children: 0 }],
};

export const HOTEL_SEARCH_MULTI_ROOM: HotelSearchParams = {
  destination: "dubai",
  destinationLabel: "Dubai",
  checkIn: formatDate(getFutureDate(21)),
  checkOut: formatDate(getFutureDate(24)),
  rooms: [
    { adults: 2, children: 0 },
    { adults: 1, children: 1 },
  ],
};
