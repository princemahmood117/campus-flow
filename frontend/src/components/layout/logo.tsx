import { GraduationCap } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-5" />
      </div>
      <span className="text-lg font-bold tracking-tight">{APP_NAME}</span>
    </div>
  );
}