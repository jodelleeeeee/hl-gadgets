import { AlertCircle, CheckCircle2, Users, Wallet } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint: string;
  tone: "info" | "warning" | "danger" | "success";
}) {
  const Icon = { info: Users, warning: Wallet, danger: AlertCircle, success: CheckCircle2 }[tone];
  return (
    <div
      className={cn(
        "rounded-xl border p-5 shadow-card",
        tone === "info" && "border-primary/15 bg-info-soft",
        tone === "warning" && "border-warning/25 bg-warning-soft",
        tone === "danger" && "border-destructive/20 bg-danger-soft",
        tone === "success" && "border-success/20 bg-success-soft",
      )}
    >
      <div className="flex items-center gap-4">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full",
            tone === "info" && "bg-primary text-primary-foreground",
            tone === "warning" && "bg-warning text-warning-foreground",
            tone === "danger" && "bg-destructive text-destructive-foreground",
            tone === "success" && "bg-success text-success-foreground",
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
