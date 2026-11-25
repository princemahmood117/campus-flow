
import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { TeachersManager } from "@/components/people/teachers-manager";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Teachers" };

export default function TeachersPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Teachers" description="Manage teaching staff, logins and assignments." />
        <TeachersManager />
      </div>
    </RoleGate>
  );
}