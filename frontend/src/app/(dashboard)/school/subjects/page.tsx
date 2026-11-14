import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { PageHeader } from "@/components/common/page-header";
import { DepartmentsManager, SubjectsManager } from "@/components/school/curriculum-managers";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Subjects" };

export default function SubjectsPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <div className="space-y-6">
        <PageHeader title="Subjects" description="Subjects and the departments they belong to." />
        <Tabs defaultValue="subjects">
          <TabsList>
            <TabsTrigger value="subjects">Subjects</TabsTrigger>
            <TabsTrigger value="departments">Departments</TabsTrigger>
          </TabsList>
          <TabsContent value="subjects">
            <SubjectsManager />
          </TabsContent>
          <TabsContent value="departments">
            <DepartmentsManager />
          </TabsContent>
        </Tabs>
      </div>
    </RoleGate>
  );
}