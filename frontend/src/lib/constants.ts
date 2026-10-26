import type { Role } from "@/store/auth-store";

export const APP_NAME = "EduManage";

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  SCHOOL_ADMIN: "School Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent / Guardian",
  ACCOUNTANT: "Accountant",
  LIBRARIAN: "Librarian",
  RECEPTIONIST: "Receptionist",
};

export const ROLES = Object.keys(ROLE_LABELS) as Role[];

export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "SCHOOL_ADMIN"];