import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { GradesManager } from "@/components/school/facility-managers";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Grading System" };

export default function GradingPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Grading System" description="Used to calculate letter grades and GPA in exams." />
        <GradesManager />
      </div>
    </RoleGate>
  );
}