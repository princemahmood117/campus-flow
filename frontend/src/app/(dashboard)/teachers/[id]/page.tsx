
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { TeacherProfile } from "@/components/people/teacher-profile";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Teacher Profile" };

export default function TeacherProfilePage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <TeacherProfile />
    </RoleGate>
  );
}