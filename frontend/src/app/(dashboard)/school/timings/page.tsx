import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { PeriodsManager } from "@/components/school/facility-managers";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "School Timings" };

export default function TimingsPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="School Timings" description="The periods that make up a school day." />
        <PeriodsManager />
      </div>
    </RoleGate>
  );
}