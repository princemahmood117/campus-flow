import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { SessionsManager, YearsManager } from "@/components/school/academic-managers";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Academic Years" };

export default function AcademicYearsPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Academic Years" description="Manage years and the sessions inside them." />
        <Tabs defaultValue="years">
          <TabsList>
            <TabsTrigger value="years">Academic years</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
          </TabsList>
          <TabsContent value="years">
            <YearsManager />
          </TabsContent>
          <TabsContent value="sessions">
            <SessionsManager />
          </TabsContent>
        </Tabs>
      </div>
    </RoleGate>
  );
}