import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { ClassesManager, SectionsManager } from "@/components/school/structure-managers";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Classes & Sections" };

export default function ClassesPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Classes & Sections" description="Build your academic structure." />
        <Tabs defaultValue="classes">
          <TabsList>
            <TabsTrigger value="classes">Classes</TabsTrigger>
            <TabsTrigger value="sections">Sections</TabsTrigger>
          </TabsList>
          <TabsContent value="classes">
            <ClassesManager />
          </TabsContent>
          <TabsContent value="sections">
            <SectionsManager />
          </TabsContent>
        </Tabs>
      </div>
    </RoleGate>
  );
}