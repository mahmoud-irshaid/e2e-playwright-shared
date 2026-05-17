export interface ChargeCode {
  id: string;
  code: string;
  description: string;
}

export const SAMPLE_CHARGE_CODE: ChargeCode = {
  id: "e2e-charge-code-001",
  code: "CC-E2E-001",
  description: "E2E Test Charge Code",
};

export const SAMPLE_CHARGE_CODES: ChargeCode[] = [
  SAMPLE_CHARGE_CODE,
  {
    id: "e2e-charge-code-002",
    code: "CC-E2E-002",
    description: "E2E Secondary Charge Code",
  },
];
