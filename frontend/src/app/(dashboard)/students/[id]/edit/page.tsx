
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { StudentEdit } from "@/components/people/student-edit";
import { STUDENT_MANAGE_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Edit Student" };

export default function EditStudentPage() {
  return (
    <RoleGate roles={STUDENT_MANAGE_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Edit student" />
        <StudentEdit />
      </div>
    </RoleGate>
  );
}