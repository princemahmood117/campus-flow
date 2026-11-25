
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { StudentForm } from "@/components/people/student-form";
import { STUDENT_MANAGE_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Admit Student" };

export default function NewStudentPage() {
  return (
    <RoleGate roles={STUDENT_MANAGE_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Admit a student" description="Student ID and roll number are generated automatically." />
        <StudentForm />
      </div>
    </RoleGate>
  );
}