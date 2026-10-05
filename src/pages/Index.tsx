import { AppLayout } from "@/components/AppLayout";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PeriodFilter, isInPeriod, monthsForPeriod, type PeriodKey, type DateRange } from "@/components/PeriodFilter";
import { SpendingHeatmap } from "@/components/SpendingHeatmap";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useAccounts, useCategories, useTransactions, useGoals, useProfile, computeAccountBalance, formatBRL } from "@/hooks/useFinance";
import { useAuth } from "@/hooks/useAuth";
import { DollarSign, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight, Target } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMemo, useState } from "react";

const tooltipStyle = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 12,
  fontSize: 12,
  color: "hsl(var(--foreground))",
};
const tooltipItemStyle = { color: "hsl(var(--foreground))" };
const tooltipLabelStyle = { color: "hsl(var(--muted-foreground))" };

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const Dashboard = () => {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: accounts = [] } = useAccounts();
  const { data: allTxs = [] } = useTransactions();
  const { data: categories = [] } = useCategories();
  const { data: goals = [] } = useGoals();

  const [period, setPeriod] = useState<PeriodKey>("12m");
  const [accountId, setAccountId] = useState<string>("all");
  const [range, setRange] = useState<DateRange>({});

  const firstName = ((profile?.display_name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || "").trim().split(/\s+/)[0]) || "Usuário";

  const txs = useMemo(() => {
    return allTxs.filter((t) => {
      if (t.status !== "completed") return false;
      if (accountId !== "all" && t.account_id !== accountId) return false;
      if (!isInPeriod(t.date, period, range)) return false;
      return true;
    });
  }, [allTxs, period, range, accountId]);

  const totals = useMemo(() => {
    const entradas = txs.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
    const saidas = txs.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
    const saldoBase = accountId === "all"
      ? accounts.reduce((s, a) => s + computeAccountBalance(a, allTxs), 0)
      : (() => { const a = accounts.find(x => x.id === accountId); return a ? computeAccountBalance(a, allTxs) : 0; })();
    const savingsRate = entradas > 0 ? ((entradas - saidas) / entradas) * 100 : 0;
    return { saldoAtual: saldoBase, entradas, saidas, savingsRate };
  }, [txs, accounts, accountId, allTxs]);

  const monthlySeries = useMemo(() => {
    const now = new Date();
    const n = monthsForPeriod(period, range);
    const months: { month: string; entradas: number; saidas: number; saldo: number; key: string }[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ month: MONTHS[d.getMonth()], key: `${d.getFullYear()}-${d.getMonth()}`, entradas: 0, saidas: 0, saldo: 0 });
    }
    txs.forEach((t) => {
      const d = new Date(t.date);
      const k = `${d.getFullYear()}-${d.getMonth()}`;
      const m = months.find((x) => x.key === k);
      if (m) {
        if (t.type === "income") m.entradas += Number(t.amount);
        else if (t.type === "expense") m.saidas += Number(t.amount);
      }
    });
    let acc = 0;
    months.forEach((m) => { acc += m.entradas - m.saidas; m.saldo = acc; });
    return months;
  }, [txs, period]);

  const heatmapData = useMemo(() => {
    return txs.filter(t => t.type === "expense").map(t => ({ date: t.date.slice(0, 10), amount: Number(t.amount) }));
  }, [txs]);

  const buildTopCategories = (type: "income" | "expense") => {
    const map: Record<string, { name: string; value: number; color: string; count: number; icon?: string | null }> = {};
    txs.filter(t => t.type === type).forEach((t) => {
      const cat = categories.find(c => c.id === t.category_id);
      if (!cat) return;
      if (!map[cat.id]) map[cat.id] = { name: cat.name, value: 0, color: cat.color, count: 0, icon: cat.icon };
      map[cat.id].value += Number(t.amount);
      map[cat.id].count += 1;
    });
    const arr = Object.values(map).sort((a, b) => b.value - a.value).slice(0, 6);
    const total = arr.reduce((s, x) => s + x.value, 0) || 1;
    return arr.map(c => ({ ...c, pct: (c.value / total) * 100 }));
  };

  const topIncomeCategories = useMemo(() => buildTopCategories("income"), [txs, categories]);
  const topExpenseCategories = useMemo(() => buildTopCategories("expense"), [txs, categories]);

  const recent = txs.slice(0, 6);
  const accMap = Object.fromEntries(accounts.map(a => [a.id, a.name]));
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]));

  return (
    <AppLayout
      title={`Bem-vindo de volta, ${firstName}`}
      subtitle="Aqui está o resumo das suas finanças"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="h-9 w-[160px] border-border bg-card"><SelectValue placeholder="Conta" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <PeriodFilter value={period} onChange={setPeriod} range={range} onRangeChange={setRange} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Saldo Total" value={formatBRL(totals.saldoAtual)} icon={DollarSign} accent="primary" hint="Soma das contas" />
        <StatCard label="Receitas" value={formatBRL(totals.entradas)} icon={TrendingUp} accent="success" hint="No período" />
        <StatCard label="Despesas" value={formatBRL(totals.saidas)} icon={TrendingDown} accent="destructive" hint="No período" />
        <StatCard label="Taxa de Poupança" value={`${totals.savingsRate.toFixed(1)}%`} icon={PiggyBank} accent="info" hint="Receita - Despesa" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold">Mapa de Gastos</h3>
            <p className="text-xs text-muted-foreground">Intensidade diária nas últimas 14 semanas</p>
          </div>
          <SpendingHeatmap data={heatmapData} weeks={14} />
        </div>

        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">Evolução Financeira</h3>
              <p className="text-xs text-muted-foreground">Receitas, despesas e saldo acumulado</p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" /> Receitas</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-destructive" /> Despesas</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-info" /> Saldo</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthlySeries}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} formatter={(v: number) => formatBRL(v)} />
              <Line type="monotone" dataKey="entradas" name="Receitas" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="saidas" name="Despesas" stroke="hsl(var(--destructive))" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="saldo" name="Saldo" stroke="hsl(var(--info))" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {([
          { title: "Top Categorias de Entrada", items: topIncomeCategories, tone: "success" as const, empty: "Sem receitas no período." },
          { title: "Top Categorias de Saída", items: topExpenseCategories, tone: "destructive" as const, empty: "Sem despesas no período." },
        ]).map((block) => (
          <div key={block.title} className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
            <div className="mb-4 flex items-baseline justify-between">
              <h3 className={`text-base font-bold ${block.tone === "success" ? "text-success" : "text-destructive"}`}>{block.title}</h3>
              <span className="font-mono-num text-xs text-muted-foreground">
                {formatBRL(block.items.reduce((s, c) => s + c.value, 0))}
              </span>
            </div>
            {block.items.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">{block.empty}</p>
            ) : (
              <div className="space-y-2">
                {block.items.map((c) => (
                  <div key={c.name} className="rounded-xl px-2 py-2 transition-colors hover:bg-muted/30">
                    <div className="flex items-center gap-3">
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border/60"
                        style={{ background: `${c.color}1A` }}
                      >
                        <CategoryIcon icon={c.icon} color={c.color} size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium">{c.name}</p>
                          <span className={`font-mono-num text-sm font-semibold ${block.tone === "success" ? "text-success" : "text-destructive"}`}>
                            {formatBRL(c.value)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted/40">
                            <div className="h-full rounded-full transition-all" style={{ width: `${c.pct}%`, background: c.color }} />
                          </div>
                          <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{c.pct.toFixed(0)}%</span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {c.count} {c.count === 1 ? "transação" : "transações"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}


        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <h3 className="mb-4 text-base font-bold">Transações Recentes</h3>
          {recent.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Nenhuma transação ainda.</p>
          ) : (
            <div className="divide-y divide-border">
              {recent.map((t) => {
                const cat = t.category_id ? catMap[t.category_id] : null;
                return (
                  <div key={t.id} className="flex items-center gap-3 py-3">
                    <div className={`grid h-10 w-10 place-items-center rounded-xl ${t.type === "income" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                      {t.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.description}</p>
                      <p className="text-xs text-muted-foreground">{cat?.name ?? "—"} · {t.account_id ? accMap[t.account_id] ?? "—" : "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono-num text-sm font-semibold ${t.type === "income" ? "text-success" : "text-foreground"}`}>
                        {t.type === "income" ? "+" : "−"} {formatBRL(Number(t.amount))}
                      </p>
                      <Badge variant="outline" className="mt-0.5 border-border text-[10px] capitalize">{t.status === "completed" ? "concluída" : t.status}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {goals.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <h3 className="text-base font-bold">Metas em Andamento</h3>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {goals.slice(0, 6).map((g) => {
              const pct = g.target > 0 ? (Number(g.current) / Number(g.target)) * 100 : 0;
              return (
                <div key={g.id} className="rounded-xl border border-border/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{g.name}</p>
                    <span className="text-xs font-semibold text-primary">{pct.toFixed(0)}%</span>
                  </div>
                  <Progress value={pct} className="mt-2 h-1.5 [&>div]:bg-gradient-primary" />
                  <p className="mt-1 text-xs text-muted-foreground font-mono-num">{formatBRL(Number(g.current))} / {formatBRL(Number(g.target))}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default Dashboard;
