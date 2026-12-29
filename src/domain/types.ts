export const STEPS = ["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "DELIVERED"] as const;
export type Step = (typeof STEPS)[number];

export const STAGES = [...STEPS, "ON_HOLD"] as const;
export type Stage = (typeof STAGES)[number];

export const SERVICES = ["POLICE_CERT", "APOSTILLE", "FINGERPRINT"] as const;
export type Service = (typeof SERVICES)[number];

/** Target for each service, in working days. */
export const TARGET_DAYS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

export const SERVICE_NAMES: Record<Service, string> = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};

export const STAGE_NAMES: Record<Stage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};

export type Order = {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
};
