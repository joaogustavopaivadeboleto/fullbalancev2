import type { DBTransaction } from "@/hooks/useFinance";

export interface DBRecurring {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  account_id: string | null;
  category_id: string | null;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  start_date: string; // YYYY-MM-DD
  end_mode: "never" | "count" | "until";
  occurrences_count: number | null;
  end_date: string | null;
  status: "active" | "paused" | "ended";
  skipped_occurrences: number[];
}

const addToDate = (d: Date, freq: DBRecurring["frequency"], n: number) => {
  const r = new Date(d);
  if (freq === "daily") r.setDate(r.getDate() + n);
  else if (freq === "weekly") r.setDate(r.getDate() + n * 7);
  else if (freq === "monthly") r.setMonth(r.getMonth() + n);
  else if (freq === "yearly") r.setFullYear(r.getFullYear() + n);
  return r;
};

export interface VirtualOccurrence extends DBTransaction {
  recurring_id: string;
  occurrence_index: number;
  isVirtual: true;
}

/**
 * Expande uma série de recorrências em ocorrências virtuais (não materializadas no banco)
 * até `horizon`. Pula ocorrências já existentes em `realTxs` (por recurring_id + occurrence_index)
 * e as listadas em skipped_occurrences.
 */
export const expandRecurrences = (
  series: DBRecurring[],
  realTxs: DBTransaction[],
  horizon: Date,
): VirtualOccurrence[] => {
  const out: VirtualOccurrence[] = [];
  const realByKey = new Set(
    realTxs
      .filter((t) => (t as any).recurring_id)
      .map((t) => `${(t as any).recurring_id}:${(t as any).occurrence_index}`),
  );

  for (const s of series) {
    if (s.status !== "active") continue;
    const start = new Date(s.start_date + "T00:00:00");
    const limitByDate = s.end_mode === "until" && s.end_date ? new Date(s.end_date + "T23:59:59") : null;
    const limitByCount = s.end_mode === "count" ? s.occurrences_count ?? 0 : Infinity;
    const interval = Math.max(1, s.interval || 1);
    const skipped = new Set(s.skipped_occurrences || []);

    for (let i = 1; i <= 500; i++) {
      if (i > limitByCount) break;
      const date = addToDate(start, s.frequency, (i - 1) * interval);
      if (date > horizon) break;
      if (limitByDate && date > limitByDate) break;
      if (skipped.has(i)) continue;
      if (realByKey.has(`${s.id}:${i}`)) continue;

      out.push({
        id: `recurring:${s.id}:${i}`,
        user_id: s.user_id,
        account_id: s.account_id,
        category_id: s.category_id,
        date: date.toISOString(),
        description: s.description,
        amount: s.amount,
        type: s.type,
        status: "scheduled",
        recurring_id: s.id,
        occurrence_index: i,
        isVirtual: true,
      });
    }
  }
  return out;
};

export const frequencyLabel = (f: DBRecurring["frequency"]) =>
  ({ daily: "Diária", weekly: "Semanal", monthly: "Mensal", yearly: "Anual" })[f];
