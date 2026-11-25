
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { StaffManager } from "@/components/people/staff-manager";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Staff" description="Non-teaching employees." />
        <StaffManager />
      </div>
    </RoleGate>
  );
}