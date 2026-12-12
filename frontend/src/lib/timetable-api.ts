import { apiRequest } from "./api";
import type { Period } from "@/types/school";

export interface TimetableSlot {
  id: string;
  day: number;
  periodId: string;
  subject: { id: string; name: string };
  roomId: string | null;
  roomName: string | null;
  sectionLabel: string;
  teacherName: string | null;
}

export interface Timetable {
  year: string;
  workingDays: number[];
  periods: Period[];
  entries: TimetableSlot[];
  options: { subjectId: string; label: string }[];
}

export const timetableApi = {
  bySection: (sectionId: string) => apiRequest<Timetable>("/timetable", { query: { sectionId } }),
  mine: () => apiRequest<Timetable>("/timetable/me"),
  saveSlot: (body: object) => apiRequest<null>("/timetable/slot", { method: "PUT", body }),
  remove: (id: string) => apiRequest<null>(`/timetable/${id}`, { method: "DELETE" }),
};