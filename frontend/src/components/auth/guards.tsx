"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PageLoader } from "@/components/common/page-loader";
import { Button } from "@/components/ui/button";
import { getSafeNext } from "@/lib/navigation";
import { useAuthStore, type Role } from "@/store/auth-store";

// Wraps pages that need a logged-in user
export function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const manualLogout = useAuthStore((s) => s.manualLogout);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(manualLogout ? "/login" : `/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, manualLogout, pathname, router]);

  if (status !== "authenticated") return <PageLoader />;
  return <>{children}</>;
}

// Wraps login/register pages: logged-in users are sent to the dashboard
export function GuestOnly({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      const next = getSafeNext(new URLSearchParams(window.location.search).get("next"));
      router.replace(next ?? "/dashboard");
    }
  }, [status, router]);

  if (status !== "unauthenticated") return <PageLoader />;
  return <>{children}</>;
}

// Wraps pages restricted to certain roles
export function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const role = useAuthStore((s) => s.user?.role);

  if (!role || !roles.includes(role)) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <ShieldAlert className="size-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Access denied</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}