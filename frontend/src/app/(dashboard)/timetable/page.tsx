import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { TimetableView } from "@/components/timetable/timetable-view";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Timetable" };

export default function TimetablePage() {
  return (
    <RoleGate roles={[...ADMIN_ROLES, "TEACHER", "STUDENT"]}>
      <TimetableView />
    </RoleGate>
  );
}