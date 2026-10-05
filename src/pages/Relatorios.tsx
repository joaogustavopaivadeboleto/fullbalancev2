import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PeriodFilter, isInPeriod, monthsForPeriod, type PeriodKey, type DateRange } from "@/components/PeriodFilter";
import { formatBRL, useTransactions, useCategories, useAccounts, computeAccountBalance } from "@/hooks/useFinance";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";
import { exportSheets, formatDateBR } from "@/lib/exportExcel";
import { toast } from "sonner";

const tooltipStyle = { background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12, color: "hsl(var(--foreground))" };
const tooltipItemStyle = { color: "hsl(var(--foreground))" };
const tooltipLabelStyle = { color: "hsl(var(--muted-foreground))" };

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const Relatorios = () => {
  const { data: allTxs = [] } = useTransactions();
  const { data: cats = [] } = useCategories();
  const { data: accs = [] } = useAccounts();

  const [period, setPeriod] = useState<PeriodKey>("12m");
  const [range, setRange] = useState<DateRange>({});
  const [accountId, setAccountId] = useState<string>("all");
  const [type, setType] = useState<"all" | "income" | "expense">("all");

  const txs = useMemo(() => {
    return allTxs.filter((t) => {
      if (accountId !== "all" && t.account_id !== accountId) return false;
      if (type !== "all" && t.type !== type) return false;
      if (!isInPeriod(t.date, period, range)) return false;
      return true;
    });
  }, [allTxs, period, range, accountId, type]);

  const monthlySeries = useMemo(() => {
    const now = new Date();
    const n = monthsForPeriod(period, range);
    const buckets: { key: string; month: string; entradas: number; saidas: number }[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: MONTHS[d.getMonth()], entradas: 0, saidas: 0 });
    }
    txs.forEach((t) => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const b = buckets.find((x) => x.key === key);
      if (!b) return;
      if (t.type === "income") b.entradas += Number(t.amount);
      else if (t.type === "expense") b.saidas += Number(t.amount);
    });
    return buckets;
  }, [txs, period]);

  const totalSaldo = accs.reduce((s, a) => s + computeAccountBalance(a, allTxs), 0);
  const evolution = useMemo(() => {
    let running = totalSaldo - monthlySeries.reduce((s, m) => s + m.entradas - m.saidas, 0);
    return monthlySeries.map((m) => { running += m.entradas - m.saidas; return { month: m.month, saldo: running }; });
  }, [monthlySeries, totalSaldo]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    const colorMap: Record<string, string> = {};
    txs.filter((t) => t.type === "expense").forEach((t) => {
      const cat = cats.find((c) => c.id === t.category_id);
      const name = cat?.name ?? "Outros";
      map[name] = (map[name] ?? 0) + Number(t.amount);
      colorMap[name] = cat?.color ?? "hsl(217 12% 50%)";
    });
    return Object.entries(map).map(([name, value]) => ({ name, value, color: colorMap[name] })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [txs, cats]);

  const totalEntradas = monthlySeries.reduce((s, m) => s + m.entradas, 0);
  const totalSaidas = monthlySeries.reduce((s, m) => s + m.saidas, 0);
  const taxaPoupanca = totalEntradas > 0 ? ((totalEntradas - totalSaidas) / totalEntradas) * 100 : 0;
  const maiorCat = categoryBreakdown[0];
  const score = Math.max(300, Math.min(900, 500 + Math.round(taxaPoupanca * 5)));

  const empty = txs.length === 0;

  const handleExportExcel = async () => {
    if (empty) { toast.error("Nenhum dado para exportar"); return; }
    const accMap = Object.fromEntries(accs.map((a) => [a.id, a.name]));
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c.name]));
    const resumo = [
      { Indicador: "Total de entradas", Valor: totalEntradas },
      { Indicador: "Total de saídas", Valor: totalSaidas },
      { Indicador: "Resultado do período", Valor: totalEntradas - totalSaidas },
      { Indicador: "Taxa de poupança (%)", Valor: Number(taxaPoupanca.toFixed(1)) },
      { Indicador: "Maior categoria", Valor: maiorCat?.name ?? "—" },
      { Indicador: "Valor maior categoria", Valor: maiorCat?.value ?? 0 },
      { Indicador: "Total movimentado", Valor: totalEntradas + totalSaidas },
      { Indicador: "Transações no período", Valor: txs.length },
      { Indicador: "Score financeiro", Valor: `${score} / 900` },
      { Indicador: "Saldo total das contas", Valor: totalSaldo },
    ];
    try {
      await exportSheets("relatorio", [
      { name: "Resumo Executivo", rows: resumo },
      { name: "Entradas vs Saídas", rows: monthlySeries.map((m) => ({ Mês: m.month, Entradas: m.entradas, Saídas: m.saidas, Resultado: m.entradas - m.saidas })) },
      { name: "Evolução Patrimônio", rows: evolution.map((e) => ({ Mês: e.month, Saldo: e.saldo })) },
      { name: "Gastos por Categoria", rows: categoryBreakdown.map((c) => ({ Categoria: c.name, Valor: c.value, "Participação (%)": totalSaidas > 0 ? Number(((c.value / totalSaidas) * 100).toFixed(1)) : 0 })) },
      {
        name: "Transações",
        rows: txs.map((t) => ({
          Data: formatDateBR(t.date),
          Descrição: t.description,
          Tipo: t.type === "income" ? "Entrada" : t.type === "expense" ? "Saída" : "Transferência",
          Categoria: t.category_id ? catMap[t.category_id] ?? "—" : "—",
          Conta: t.account_id ? accMap[t.account_id] ?? "—" : "—",
          Status: t.status === "completed" ? "Concluída" : t.status === "pending" ? "Pendente" : t.status,
          Valor: Number(t.amount) * (t.type === "expense" ? -1 : 1),
        })),
      },
      ]);
      toast.success("Relatório exportado em Excel");
    } catch {
      toast.error("Não foi possível exportar o relatório");
    }
  };

  return (
    <AppLayout
      title="Relatórios"
      subtitle="Análises profundas sobre seus hábitos financeiros"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="h-9 w-[150px] border-border bg-card"><SelectValue placeholder="Conta" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accs.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={(v) => setType(v as any)}>
            <SelectTrigger className="h-9 w-[130px] border-border bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="income">Entradas</SelectItem>
              <SelectItem value="expense">Saídas</SelectItem>
            </SelectContent>
          </Select>
          <PeriodFilter value={period} onChange={setPeriod} range={range} onRangeChange={setRange} />
          <Button variant="outline" className="border-border" onClick={handleExportExcel}><FileSpreadsheet className="mr-1.5 h-4 w-4" /> Excel</Button>
          <Button variant="outline" className="border-border" onClick={() => window.print()}><Download className="mr-1.5 h-4 w-4" /> PDF</Button>
        </div>
      }
    >
      {empty && (
        <div className="mb-4 rounded-xl border border-dashed border-border bg-card/30 p-6 text-center text-sm text-muted-foreground">
          Cadastre transações para ver seus relatórios.
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <h3 className="text-base font-bold">Evolução do Patrimônio</h3>
          <p className="mb-4 text-xs text-muted-foreground">Saldo no período</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={evolution}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} formatter={(v: number) => formatBRL(v)} />
              <Line type="monotone" dataKey="saldo" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ fill: "hsl(var(--primary))", r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <h3 className="text-base font-bold">Entradas vs Saídas</h3>
          <p className="mb-4 text-xs text-muted-foreground">Comparativo mensal</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlySeries} barCategoryGap="20%">
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} formatter={(v: number) => formatBRL(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="entradas" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              <Bar dataKey="saidas" fill="hsl(var(--destructive))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <h3 className="text-base font-bold">Distribuição de Gastos</h3>
          <p className="mb-4 text-xs text-muted-foreground">Categorias do período</p>
          {categoryBreakdown.length === 0 ? (
            <div className="grid h-[280px] place-items-center text-sm text-muted-foreground">Sem despesas registradas</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryBreakdown} dataKey="value" nameKey="name" outerRadius={100} label={(e: any) => e.name} labelLine={false}>
                  {categoryBreakdown.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} formatter={(v: number) => formatBRL(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <h3 className="text-base font-bold">Resumo Executivo</h3>
          <p className="mb-4 text-xs text-muted-foreground">Indicadores-chave</p>
          <div className="space-y-3">
            {[
              { label: "Taxa de Poupança", value: `${taxaPoupanca.toFixed(0)}%`, hint: taxaPoupanca >= 20 ? "Acima da média" : "Abaixo da média (20%)", tone: taxaPoupanca >= 20 ? "text-success" : "text-warning" },
              { label: "Maior Categoria", value: maiorCat?.name ?? "—", hint: maiorCat ? `${formatBRL(maiorCat.value)} no período` : "Sem dados", tone: "text-foreground" },
              { label: "Total movimentado", value: formatBRL(totalEntradas + totalSaidas), hint: `${txs.length} transações`, tone: "text-foreground" },
              { label: "Score Financeiro", value: `${score} / 900`, hint: score >= 700 ? "Excelente" : score >= 500 ? "Bom" : "Atenção", tone: "text-primary" },
            ].map((kpi) => (
              <div key={kpi.label} className="flex items-center justify-between rounded-xl border border-border bg-card-elevated/40 p-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">{kpi.label}</p>
                  <p className={`mt-0.5 text-lg font-bold ${kpi.tone}`}>{kpi.value}</p>
                </div>
                <p className="text-xs text-muted-foreground">{kpi.hint}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Relatorios;
