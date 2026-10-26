import type { Metadata } from "next";
import { RoleGate } from "@/components/auth/guards";
import { UsersTable } from "@/components/users/users-table";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <RoleGate roles={ADMIN_ROLES}>
      <UsersTable />
    </RoleGate>
  );
}