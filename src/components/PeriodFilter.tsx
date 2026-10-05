import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CalendarRange, CalendarDays } from "lucide-react";

export type PeriodKey =
  | "today"
  | "7d"
  | "30d"
  | "90d"
  | "6m"
  | "12m"
  | "month"
  | "ytd"
  | "all"
  | "custom";

export interface DateRange {
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
}

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "month", label: "Este mês" },
  { value: "6m", label: "Últimos 6 meses" },
  { value: "12m", label: "Últimos 12 meses" },
  { value: "ytd", label: "Este ano" },
  { value: "all", label: "Todo o período" },
  { value: "custom", label: "Período personalizado" },
];

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d: Date) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
const parseISO = (s?: string) => (s ? new Date(`${s}T12:00:00`) : null);

export const getPeriodStart = (period: PeriodKey, range?: DateRange): Date | null => {
  const now = new Date();
  switch (period) {
    case "today": return startOfDay(now);
    case "7d": return new Date(now.getTime() - 7 * 86400000);
    case "30d": return new Date(now.getTime() - 30 * 86400000);
    case "90d": return new Date(now.getTime() - 90 * 86400000);
    case "month": return new Date(now.getFullYear(), now.getMonth(), 1);
    case "6m": { const d = new Date(now); d.setMonth(d.getMonth() - 6); return d; }
    case "12m": { const d = new Date(now); d.setMonth(d.getMonth() - 12); return d; }
    case "ytd": return new Date(now.getFullYear(), 0, 1);
    case "custom": { const f = parseISO(range?.from); return f ? startOfDay(f) : null; }
    case "all": return null;
  }
};

export const getPeriodEnd = (period: PeriodKey, range?: DateRange): Date | null => {
  if (period === "today") return endOfDay(new Date());
  if (period === "custom") { const t = parseISO(range?.to); return t ? endOfDay(t) : null; }
  return null;
};

export const isInPeriod = (date: string | Date, period: PeriodKey, range?: DateRange) => {
  const d = typeof date === "string" ? new Date(date) : date;
  const start = getPeriodStart(period, range);
  const end = getPeriodEnd(period, range);
  if (start && d < start) return false;
  if (end && d > end) return false;
  return true;
};

export const monthsForPeriod = (period: PeriodKey, range?: DateRange): number => {
  switch (period) {
    case "today":
    case "month":
    case "7d":
    case "30d": return 1;
    case "90d": return 3;
    case "6m": return 6;
    case "12m": return 12;
    case "ytd": return new Date().getMonth() + 1;
    case "custom": {
      const f = parseISO(range?.from);
      const t = parseISO(range?.to) ?? new Date();
      if (!f) return 12;
      const diff = (t.getFullYear() - f.getFullYear()) * 12 + (t.getMonth() - f.getMonth()) + 1;
      return Math.min(Math.max(diff, 1), 60);
    }
    case "all": return 12;
  }
};

const fmt = (s?: string) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString("pt-BR") : "—");

interface Props {
  value: PeriodKey;
  onChange: (v: PeriodKey) => void;
  range?: DateRange;
  onRangeChange?: (r: DateRange) => void;
}

export function PeriodFilter({ value, onChange, range, onRangeChange }: Props) {
  const supportsCustom = !!onRangeChange;
  const options = supportsCustom ? PERIOD_OPTIONS : PERIOD_OPTIONS.filter((o) => o.value !== "custom");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2">
        <CalendarRange className="h-4 w-4 text-muted-foreground" />
        <Select value={value} onValueChange={(v) => onChange(v as PeriodKey)}>
          <SelectTrigger className="h-9 w-[190px] border-border bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {supportsCustom && value === "custom" && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 border-border bg-card font-normal">
              <CalendarDays className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              {fmt(range?.from)} — {fmt(range?.to)}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 space-y-3 p-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Data inicial</Label>
              <input
                type="date"
                value={range?.from ?? ""}
                onChange={(e) => onRangeChange?.({ ...range, from: e.target.value })}
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Data final</Label>
              <input
                type="date"
                value={range?.to ?? ""}
                onChange={(e) => onRangeChange?.({ ...range, to: e.target.value })}
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => onRangeChange?.({})}
            >
              Limpar datas
            </Button>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
