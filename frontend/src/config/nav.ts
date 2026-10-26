import { LayoutDashboard, UserCircle, Users, type LucideIcon } from "lucide-react";
import type { Role } from "@/store/auth-store";
import { ADMIN_ROLES } from "@/lib/constants";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: Role[]; // omit = visible to everyone
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// Later phases append items here (Students, Attendance, Fees ...)
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "General",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "My Profile", href: "/profile", icon: UserCircle },
    ],
  },
  {
    label: "Administration",
    items: [{ title: "Users", href: "/users", icon: Users, roles: ADMIN_ROLES }],
  },
];

export function getNavForRole(role: Role): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}