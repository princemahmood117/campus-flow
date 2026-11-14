import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { RoomsManager } from "@/components/school/facility-managers";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Rooms" };

export default function RoomsPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Rooms" description="Spaces available for classes and activities." />
        <RoomsManager />
      </div>
    </RoleGate>
  );
}