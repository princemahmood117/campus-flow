
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { StudentProfile } from "@/components/people/student-profile";
import { STUDENT_VIEW_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Student Profile" };

export default function StudentProfilePage() {
  return (
    <RoleGate roles={STUDENT_VIEW_ROLES}>
      <StudentProfile />
    </RoleGate>
  );
}