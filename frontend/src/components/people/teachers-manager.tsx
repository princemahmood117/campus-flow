
"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Eye, KeyRound } from "lucide-react";
import { CreateAccountDialog } from "@/components/common/create-account-dialog";
import { ResourceManager } from "@/components/school/resource-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDay, fullName } from "@/lib/format";
import { teachersApi } from "@/lib/people-api";
import { GENDERS } from "@/lib/people-options";
import { teacherSchema } from "@/lib/people-schemas";
import { departmentsApi } from "@/lib/school-api";
import { useAuthStore } from "@/store/auth-store";
import type { Teacher } from "@/types/people";

export function TeachersManager() {
  const isSuperAdmin = useAuthStore((s) => s.user?.role === "SUPER_ADMIN");
  const [accountFor, setAccountFor] = useState<Teacher | null>(null);

  const deptQ = useQuery({
    queryKey: ["school", "departments-options"],
    queryFn: () => departmentsApi.list({ all: true }),
  });
  const departmentOptions = (deptQ.data?.data ?? []).map((d) => ({ value: d.id, label: d.name }));

  return (
    <>
      <ResourceManager<Teacher>
        title="Teachers"
        description="Employees who teach. Open a profile to assign sections and subjects."
        singular="teacher"
        queryKey="teachers"
        api={teachersApi}
        schema={teacherSchema}
        canDelete={isSuperAdmin}
        extraActions={(t) => (
          <>
            <Button variant="ghost" size="icon" asChild aria-label="View profile">
              <Link href={`/teachers/${t.id}`}>
                <Eye className="size-4" />
              </Link>
            </Button>
            {!t.userId && t.email && (
              <Button variant="ghost" size="icon" onClick={() => setAccountFor(t)} aria-label="Create login">
                <KeyRound className="size-4" />
              </Button>
            )}
          </>
        )}
        columns={[
          { header: "ID", cell: (t) => <Badge variant="outline">{t.employeeId}</Badge> },
          {
            header: "Name",
            cell: (t) => (
              <Link href={`/teachers/${t.id}`} className="font-medium hover:underline">
                {fullName(t)}
              </Link>
            ),
          },
          { header: "Department", cell: (t) => t.department?.name ?? "—", className: "hidden md:table-cell" },
          { header: "Phone", cell: (t) => t.phone, className: "hidden lg:table-cell" },
          { header: "Joined", cell: (t) => formatDay(t.joiningDate), className: "hidden lg:table-cell" },
          { header: "Login", cell: (t) => (t.userId ? "Yes" : "—"), className: "hidden sm:table-cell" },
          {
            header: "Status",
            cell: (t) => <Badge variant={t.isActive ? "default" : "outline"}>{t.isActive ? "Active" : "Inactive"}</Badge>,
          },
        ]}
        fields={[
          { name: "firstName", label: "First name", type: "text", required: true },
          { name: "lastName", label: "Last name", type: "text", required: true },
          { name: "gender", label: "Gender", type: "select", required: true, options: GENDERS },
          { name: "dateOfBirth", label: "Date of birth", type: "date", nullable: true },
          { name: "phone", label: "Phone", type: "text", required: true },
          { name: "email", label: "Email", type: "text", nullable: true },
          { name: "joiningDate", label: "Joining date", type: "date", required: true },
          { name: "departmentId", label: "Department", type: "select", nullable: true, options: departmentOptions },
          { name: "qualification", label: "Qualification", type: "text", nullable: true, placeholder: "M.Sc. in Mathematics" },
          { name: "specialization", label: "Specialization", type: "text", nullable: true },
          { name: "basicSalary", label: "Basic salary (৳)", type: "number", nullable: true },
          { name: "photoUrl", label: "Photo URL", type: "text", nullable: true },
          { name: "address", label: "Address", type: "textarea", nullable: true },
          {
            name: "password",
            label: "Initial password (creates a login, needs email)",
            type: "password",
            createOnly: true,
            group: "account",
          },
        ]}
      />
      {accountFor && (
        <CreateAccountDialog
          title={`Create login for ${fullName(accountFor)}`}
          description={`The teacher will sign in with ${accountFor.email}.`}
          onSubmit={(pw) => teachersApi.createAccount(accountFor.id, pw)}
          onClose={() => setAccountFor(null)}
        />
      )}
    </>
  );
}