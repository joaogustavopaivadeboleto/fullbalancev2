import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";

export interface StatCardProps {
  label: string;
  value: string;
  delta?: number; // percent
  icon: LucideIcon;
  accent?: "primary" | "success" | "warning" | "destructive" | "info";
  hint?: string;
}

const accentMap = {
  primary: "from-primary/30 to-primary/5 text-primary",
  success: "from-success/30 to-success/5 text-success",
  warning: "from-warning/30 to-warning/5 text-warning",
  destructive: "from-destructive/30 to-destructive/5 text-destructive",
  info: "from-info/30 to-info/5 text-info",
};

export function StatCard({ label, value, delta, icon: Icon, accent = "primary", hint }: StatCardProps) {
  const positive = (delta ?? 0) >= 0;
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-gradient-card p-5 shadow-card transition-smooth hover:border-primary/40 hover:shadow-glow">
      <div className={cn("pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br blur-2xl opacity-60", accentMap[accent])} />
      <div className="flex items-start justify-between">
        <div className={cn("grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br", accentMap[accent])}>
          <Icon className="h-5 w-5" />
        </div>
        {delta !== undefined && (
          <span className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
            positive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-5 text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono-num text-2xl font-bold tracking-tight text-foreground md:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
