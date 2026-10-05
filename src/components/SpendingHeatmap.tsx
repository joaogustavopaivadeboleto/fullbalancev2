import { useMemo } from "react";
import { formatBRL } from "@/hooks/useFinance";

interface Props {
  data: { date: string; amount: number }[]; // ISO date YYYY-MM-DD
  weeks?: number;
}

const DAY_LABELS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MONTH_LABELS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

export function SpendingHeatmap({ data, weeks = 14 }: Props) {
  const { grid, max, monthMarkers } = useMemo(() => {
    const map = new Map<string, number>();
    data.forEach((d) => map.set(d.date, (map.get(d.date) ?? 0) + d.amount));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // align to Saturday (end of last column)
    const end = new Date(today);
    const endDay = end.getDay(); // 0..6
    end.setDate(end.getDate() + (6 - endDay));

    const totalDays = weeks * 7;
    const start = new Date(end);
    start.setDate(end.getDate() - totalDays + 1);

    const grid: { date: Date; key: string; amount: number; future: boolean }[][] = [];
    let max = 0;
    for (let w = 0; w < weeks; w++) {
      const col: typeof grid[number] = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + d);
        const key = cur.toISOString().slice(0, 10);
        const amount = map.get(key) ?? 0;
        if (amount > max) max = amount;
        col.push({ date: cur, key, amount, future: cur > today });
      }
      grid.push(col);
    }

    const monthMarkers: { col: number; label: string }[] = [];
    let lastMonth = -1;
    grid.forEach((col, idx) => {
      const m = col[0].date.getMonth();
      if (m !== lastMonth) {
        monthMarkers.push({ col: idx, label: MONTH_LABELS[m] });
        lastMonth = m;
      }
    });

    return { grid, max, monthMarkers };
  }, [data, weeks]);

  const intensity = (v: number) => {
    if (v <= 0) return 0;
    if (max <= 0) return 0;
    return Math.min(1, 0.15 + (v / max) * 0.85);
  };

  const CELL = 18;
  const GAP = 4;

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="flex gap-[4px] pl-7 mb-1.5 text-[11px] font-medium text-muted-foreground">
          {grid.map((_, i) => {
            const m = monthMarkers.find((x) => x.col === i);
            return (
              <div key={i} style={{ width: CELL }} className="text-center">{m?.label ?? ""}</div>
            );
          })}
        </div>
        <div className="flex gap-[4px]">
          <div className="flex flex-col gap-[4px] pr-1 text-[11px] font-medium text-muted-foreground">
            {DAY_LABELS.map((d, i) => (
              <div key={i} style={{ height: CELL, lineHeight: `${CELL}px` }}>{i % 2 === 1 ? d : ""}</div>
            ))}
          </div>
          {grid.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[4px]">
              {col.map((cell) => {
                const a = intensity(cell.amount);
                const bg = cell.future
                  ? "hsl(var(--muted) / 0.15)"
                  : a === 0
                  ? "hsl(var(--muted) / 0.3)"
                  : `hsl(var(--primary) / ${a})`;
                return (
                  <div
                    key={cell.key}
                    title={`${cell.date.toLocaleDateString("pt-BR")} — ${formatBRL(cell.amount)}`}
                    style={{ width: CELL, height: CELL, background: bg }}
                    className="rounded-[4px] transition-colors hover:ring-1 hover:ring-primary"
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
          <span>Menos</span>
          {[0.15, 0.4, 0.65, 0.9].map((a) => (
            <div key={a} className="h-[12px] w-[12px] rounded-[3px]" style={{ background: `hsl(var(--primary) / ${a})` }} />
          ))}
          <span>Mais</span>
        </div>
      </div>
    </div>
  );
}
