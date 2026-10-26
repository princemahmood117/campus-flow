import { AuthShell } from "@/components/auth/auth-shell";
import { GuestOnly } from "@/components/auth/guards";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuestOnly>
      <AuthShell>{children}</AuthShell>
    </GuestOnly>
  );
}