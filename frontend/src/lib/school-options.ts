import { humanize } from "./format";

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: humanize(v) }));

export const ROOM_TYPES = toOptions(["CLASSROOM", "LAB", "LIBRARY", "AUDITORIUM", "OFFICE", "OTHER"]);
export const SUBJECT_TYPES = toOptions(["THEORY", "PRACTICAL", "BOTH"]);
export const HOLIDAY_TYPES = toOptions(["PUBLIC", "SCHOOL", "EXAM_BREAK", "OTHER"]);

export const WEEK_DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];