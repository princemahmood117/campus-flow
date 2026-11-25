// import { LayoutDashboard, UserCircle, Users, type LucideIcon } from "lucide-react";
// import type { Role } from "@/store/auth-store";
// import { ADMIN_ROLES } from "@/lib/constants";

// export interface NavItem {
//   title: string;
//   href: string;
//   icon: LucideIcon;
//   roles?: Role[]; // omit = visible to everyone
// }

// export interface NavGroup {
//   label: string;
//   items: NavItem[];
// }

// // Later phases append items here (Students, Attendance, Fees ...)
// export const NAV_GROUPS: NavGroup[] = [
//   {
//     label: "General",
//     items: [
//       { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
//       { title: "My Profile", href: "/profile", icon: UserCircle },
//     ],
//   },
//   {
//     label: "Administration",
//     items: [{ title: "Users", href: "/users", icon: Users, roles: ADMIN_ROLES }],
//   },
// ];

// export function getNavForRole(role: Role): NavGroup[] {
//   return NAV_GROUPS.map((group) => ({
//     ...group,
//     items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
//   })).filter((group) => group.items.length > 0);
// }





// import {
//   Award,
//   BookOpen,
//   CalendarDays,
//   CalendarRange,
//   Clock,
//   DoorOpen,
//   LayoutDashboard,
//   Layers,
//   School,
//   UserCircle,
//   Users,
//   type LucideIcon,
// } from "lucide-react";
// import type { Role } from "@/store/auth-store";
// import { ADMIN_ROLES } from "@/lib/constants";

// export interface NavItem {
//   title: string;
//   href: string;
//   icon: LucideIcon;
//   roles?: Role[]; // omit = visible to everyone
// }

// export interface NavGroup {
//   label: string;
//   items: NavItem[];
// }

// // Later phases append items here (Students, Attendance, Fees ...)
// export const NAV_GROUPS: NavGroup[] = [
//   {
//     label: "General",
//     items: [
//       { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
//       { title: "My Profile", href: "/profile", icon: UserCircle },
//     ],
//   },
//   {
//     label: "School Setup",
//     items: [
//       { title: "School Profile", href: "/school/profile", icon: School, roles: ADMIN_ROLES },
//       { title: "Academic Years", href: "/school/academic-years", icon: CalendarRange, roles: ADMIN_ROLES },
//       { title: "Classes & Sections", href: "/school/classes", icon: Layers, roles: ADMIN_ROLES },
//       { title: "Subjects", href: "/school/subjects", icon: BookOpen, roles: ADMIN_ROLES },
//       { title: "Rooms", href: "/school/rooms", icon: DoorOpen, roles: ADMIN_ROLES },
//       { title: "Timings", href: "/school/timings", icon: Clock, roles: ADMIN_ROLES },
//       { title: "Holidays", href: "/school/holidays", icon: CalendarDays, roles: ADMIN_ROLES },
//       { title: "Grading", href: "/school/grading", icon: Award, roles: ADMIN_ROLES },
//     ],
//   },
//   {
//     label: "Administration",
//     items: [{ title: "Users", href: "/users", icon: Users, roles: ADMIN_ROLES }],
//   },
// ];

// export function getNavForRole(role: Role): NavGroup[] {
//   return NAV_GROUPS.map((group) => ({
//     ...group,
//     items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
//   })).filter((group) => group.items.length > 0);
// }


import {
  Award,
  BookOpen,
  Briefcase,
  CalendarDays,
  CalendarRange,
  Clock,
  DoorOpen,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Presentation,
  School,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_ROLES, STUDENT_VIEW_ROLES } from "@/lib/constants";
import type { Role } from "@/store/auth-store";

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

// Later phases append items here (Attendance, Exams, Fees ...)
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "General",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "My Profile", href: "/profile", icon: UserCircle },
    ],
  },
  {
    label: "People",
    items: [
      { title: "Students", href: "/students", icon: GraduationCap, roles: STUDENT_VIEW_ROLES },
      { title: "Teachers", href: "/teachers", icon: Presentation, roles: ADMIN_ROLES },
      { title: "Staff", href: "/staff", icon: Briefcase, roles: ADMIN_ROLES },
    ],
  },
  {
    label: "School Setup",
    items: [
      { title: "School Profile", href: "/school/profile", icon: School, roles: ADMIN_ROLES },
      { title: "Academic Years", href: "/school/academic-years", icon: CalendarRange, roles: ADMIN_ROLES },
      { title: "Classes & Sections", href: "/school/classes", icon: Layers, roles: ADMIN_ROLES },
      { title: "Subjects", href: "/school/subjects", icon: BookOpen, roles: ADMIN_ROLES },
      { title: "Rooms", href: "/school/rooms", icon: DoorOpen, roles: ADMIN_ROLES },
      { title: "Timings", href: "/school/timings", icon: Clock, roles: ADMIN_ROLES },
      { title: "Holidays", href: "/school/holidays", icon: CalendarDays, roles: ADMIN_ROLES },
      { title: "Grading", href: "/school/grading", icon: Award, roles: ADMIN_ROLES },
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





