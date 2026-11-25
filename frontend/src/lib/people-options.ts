import { humanize } from "./format";

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: humanize(v) }));

export const GENDERS = toOptions(["MALE", "FEMALE", "OTHER"]);

export const BLOOD_GROUPS = [
  { value: "A_POS", label: "A+" },
  { value: "A_NEG", label: "A-" },
  { value: "B_POS", label: "B+" },
  { value: "B_NEG", label: "B-" },
  { value: "AB_POS", label: "AB+" },
  { value: "AB_NEG", label: "AB-" },
  { value: "O_POS", label: "O+" },
  { value: "O_NEG", label: "O-" },
];

export const bloodGroupLabel = (v: string | null) => BLOOD_GROUPS.find((b) => b.value === v)?.label ?? "—";

export const GUARDIAN_RELATIONS = toOptions(["FATHER", "MOTHER", "GUARDIAN", "OTHER"]);

export const STAFF_DESIGNATIONS = toOptions([
  "RECEPTIONIST",
  "ACCOUNTANT",
  "LIBRARIAN",
  "SECURITY",
  "CLEANER",
  "DRIVER",
  "OTHER",
]);

// Designations that can have a login account
export const ACCOUNT_DESIGNATIONS = ["RECEPTIONIST", "ACCOUNTANT", "LIBRARIAN"];

export const STUDENT_STATUSES = toOptions(["ACTIVE", "INACTIVE", "TRANSFERRED_OUT", "GRADUATED"]);