"use client";

import { useQuery } from "@tanstack/react-query";
import { GraduationCap, UserCheck, Users, UsersRound, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROLES, ROLE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { usersApi, type ListUsersParams } from "@/lib/users-api";
import { useAuthStore } from "@/store/auth-store";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

function StatCard({ title, icon: Icon, params }: { title: string; icon: LucideIcon; params: ListUsersParams }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["users", "count", params],
    queryFn: async () => (await usersApi.list({ ...params, limit: 1 })).meta?.total ?? 0,
  });

  return (
    <motion.div variants={item}>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardDescription>{title}</CardDescription>
          <Icon className="size-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : isError ? (
            <p className="text-sm text-destructive">Failed to load</p>
          ) : (
            <p className="text-3xl font-bold">{data?.toLocaleString()}</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  const isAdmin = ADMIN_ROLES.includes(user.role);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user.firstName}</h1>
          <p className="text-sm text-muted-foreground">Last login: {formatDateTime(user.lastLoginAt)}</p>
        </div>
        <Badge variant="secondary" className="w-fit">
          {ROLE_LABELS[user.role]}
        </Badge>
      </div>

      {isAdmin ? (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard title="Total users" icon={Users} params={{}} />
          <StatCard title="Active users" icon={UserCheck} params={{ isActive: true }} />
          <StatCard title="Teachers" icon={UsersRound} params={{ role: "TEACHER" }} />
          <StatCard title="Students" icon={GraduationCap} params={{ role: "STUDENT" }} />
        </motion.div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your workspace</CardTitle>
            <CardDescription>
              Modules for your role, such as attendance, results and fees, will appear here as they are released.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}