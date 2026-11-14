import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { SchoolProfileForm } from "@/components/school/school-profile-form";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "School Profile" };

export default function SchoolProfilePage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="School Profile" description="Basic information and working days of your institution." />
        <SchoolProfileForm />
      </div>
    </RoleGate>
  );
}