import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { HolidaysManager } from "@/components/school/academic-managers";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Holidays" };

export default function HolidaysPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Holidays" description="Public holidays and school closures." />
        <HolidaysManager />
      </div>
    </RoleGate>
  );
}