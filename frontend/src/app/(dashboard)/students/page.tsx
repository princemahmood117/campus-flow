
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { StudentsTable } from "@/components/people/students-table";
import { STUDENT_VIEW_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Students" };

export default function StudentsPage() {
  return (
    <RoleGate roles={STUDENT_VIEW_ROLES}>
      <StudentsTable />
    </RoleGate>
  );
}