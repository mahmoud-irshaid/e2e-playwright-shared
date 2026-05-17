export interface TravelerData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  gender: "male" | "female";
  formalTitle: string;
  documentType: "passport" | "iqama" | "national_id";
  documentNumber: string;
}

export const PRIMARY_TRAVELER: TravelerData = {
  firstName: "Test",
  lastName: "Traveler",
  email: "test.traveler@almosafer.com",
  phone: "500000001",
  nationality: "SA",
  gender: "male",
  formalTitle: "mr",
  documentType: "passport",
  documentNumber: "T1234567",
};

export const SECONDARY_TRAVELER: TravelerData = {
  firstName: "Jane",
  lastName: "Doe",
  email: "jane.doe@almosafer.com",
  phone: "500000002",
  nationality: "SA",
  gender: "female",
  formalTitle: "ms",
  documentType: "passport",
  documentNumber: "T7654321",
};
