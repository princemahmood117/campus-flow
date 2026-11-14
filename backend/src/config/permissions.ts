// import type { Role } from "../generated/prisma/client.js";

// export const PERMISSIONS = {
//   USERS_READ: "users:read",
//   USERS_CREATE: "users:create",
//   USERS_UPDATE: "users:update",
//   AUDIT_READ: "audit:read",
// } as const;

// export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// const ALL = Object.values(PERMISSIONS) as Permission[];

// // Extended in later phases (students:*, attendance:*, fees:* ...)
// const rolePermissions: Record<Role, readonly Permission[]> = {
//   SUPER_ADMIN: ALL,
//   SCHOOL_ADMIN: ALL,
//   TEACHER: [],
//   STUDENT: [],
//   PARENT: [],
//   ACCOUNTANT: [],
//   LIBRARIAN: [],
//   RECEPTIONIST: [],
// };

// export const hasPermission = (role: Role, permission: Permission) =>
//   rolePermissions[role].includes(permission);





import type { Role } from "../generated/prisma/client.js";

export const PERMISSIONS = {
  USERS_READ: "users:read",
  USERS_CREATE: "users:create",
  USERS_UPDATE: "users:update",
  AUDIT_READ: "audit:read",
  SCHOOL_READ: "school:read",
  SCHOOL_MANAGE: "school:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const ALL = Object.values(PERMISSIONS) as Permission[];
const READ_SCHOOL: Permission[] = [PERMISSIONS.SCHOOL_READ];

// Extended in later phases (students:*, attendance:*, fees:* ...)
const rolePermissions: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: ALL,
  SCHOOL_ADMIN: ALL,
  TEACHER: READ_SCHOOL,
  STUDENT: READ_SCHOOL,
  PARENT: READ_SCHOOL,
  ACCOUNTANT: READ_SCHOOL,
  LIBRARIAN: READ_SCHOOL,
  RECEPTIONIST: READ_SCHOOL,
};

export const hasPermission = (role: Role, permission: Permission) =>
  rolePermissions[role].includes(permission);