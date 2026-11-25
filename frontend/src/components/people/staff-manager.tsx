
"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Power } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { CreateAccountDialog } from "@/components/common/create-account-dialog";
import { ResourceManager } from "@/components/school/resource-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api";
import { formatDay, fullName, humanize } from "@/lib/format";
import { staffApi } from "@/lib/people-api";
import { ACCOUNT_DESIGNATIONS, GENDERS, STAFF_DESIGNATIONS } from "@/lib/people-options";
import { staffSchema } from "@/lib/people-schemas";
import { departmentsApi } from "@/lib/school-api";
import { useAuthStore } from "@/store/auth-store";
import type { Staff } from "@/types/people";

function StaffRowActions({ staff }: { staff: Staff }) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"account" | "status" | null>(null);

  const statusMut = useMutation({
    mutationFn: () => staffApi.setStatus(staff.id, !staff.isActive),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const canHaveAccount = ACCOUNT_DESIGNATIONS.includes(staff.designation) && !staff.userId && !!staff.email;

  return (
    <>
      {canHaveAccount && (
        <Button variant="ghost" size="icon" onClick={() => setDialog("account")} aria-label="Create login">
          <KeyRound className="size-4" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setDialog("status")}
        aria-label={staff.isActive ? "Deactivate" : "Activate"}
      >
        <Power className="size-4" />
      </Button>

      {dialog === "account" && (
        <CreateAccountDialog
          title={`Create login for ${fullName(staff)}`}
          description={`They will sign in with ${staff.email} as ${humanize(staff.designation)}.`}
          onSubmit={(pw) => staffApi.createAccount(staff.id, pw)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "status" && (
        <ConfirmDialog
          title={staff.isActive ? "Deactivate this staff member?" : "Activate this staff member?"}
          description={staff.isActive ? "Their login (if any) will be disabled." : "Their login (if any) will be enabled again."}
          confirmLabel={staff.isActive ? "Deactivate" : "Activate"}
          onConfirm={() => statusMut.mutate()}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

export function StaffManager() {
  const isSuperAdmin = useAuthStore((s) => s.user?.role === "SUPER_ADMIN");
  const deptQ = useQuery({
    queryKey: ["school", "departments-options"],
    queryFn: () => departmentsApi.list({ all: true }),
  });
  const departmentOptions = (deptQ.data?.data ?? []).map((d) => ({ value: d.id, label: d.name }));

  return (
    <ResourceManager<Staff>
      title="Staff"
      description="Non-teaching employees. Only receptionists, accountants and librarians can have a login."
      singular="staff member"
      queryKey="staff"
      api={staffApi}
      schema={staffSchema}
      canDelete={isSuperAdmin}
      extraActions={(s) => <StaffRowActions staff={s} />}
      columns={[
        { header: "ID", cell: (s) => <Badge variant="outline">{s.employeeId}</Badge> },
        { header: "Name", cell: (s) => <span className="font-medium">{fullName(s)}</span> },
        { header: "Designation", cell: (s) => <Badge variant="secondary">{humanize(s.designation)}</Badge> },
        { header: "Phone", cell: (s) => s.phone, className: "hidden md:table-cell" },
        { header: "Joined", cell: (s) => formatDay(s.joiningDate), className: "hidden lg:table-cell" },
        { header: "Login", cell: (s) => (s.userId ? "Yes" : "—"), className: "hidden sm:table-cell" },
        {
          header: "Status",
          cell: (s) => <Badge variant={s.isActive ? "default" : "outline"}>{s.isActive ? "Active" : "Inactive"}</Badge>,
        },
      ]}
      fields={[
        { name: "designation", label: "Designation", type: "select", required: true, options: STAFF_DESIGNATIONS },
        { name: "gender", label: "Gender", type: "select", required: true, options: GENDERS },
        { name: "firstName", label: "First name", type: "text", required: true },
        { name: "lastName", label: "Last name", type: "text", required: true },
        { name: "phone", label: "Phone", type: "text", required: true },
        { name: "email", label: "Email", type: "text", nullable: true },
        { name: "joiningDate", label: "Joining date", type: "date", required: true },
        { name: "dateOfBirth", label: "Date of birth", type: "date", nullable: true },
        { name: "departmentId", label: "Department", type: "select", nullable: true, options: departmentOptions },
        { name: "basicSalary", label: "Basic salary (৳)", type: "number", nullable: true },
        { name: "photoUrl", label: "Photo URL", type: "text", nullable: true },
        { name: "address", label: "Address", type: "textarea", nullable: true },
        {
          name: "password",
          label: "Initial password (receptionist / accountant / librarian only)",
          type: "password",
          createOnly: true,
          group: "account",
        },
      ]}
    />
  );
}