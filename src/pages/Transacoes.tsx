import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Download, Pencil, Plus, Repeat, Search, SkipForward, Trash2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TransactionDialog } from "@/components/TransactionDialog";
import { ImportTransactionsDialog } from "@/components/ImportTransactionsDialog";
import { PeriodFilter, isInPeriod, type PeriodKey, type DateRange } from "@/components/PeriodFilter";
import { toast } from "sonner";
import { useAccounts, useCategories, useTransactions, useRecurring, useMutate, formatBRL, type DBTransaction } from "@/hooks/useFinance";
import { expandRecurrences, type DBRecurring, type VirtualOccurrence } from "@/lib/recurrence";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { CategoryIcon } from "@/components/CategoryIcon";
import { exportSheets, formatDateBR } from "@/lib/exportExcel";

type RowItem = (DBTransaction & { isVirtual?: false }) | VirtualOccurrence;

const Transacoes = () => {
  const { data: list = [] } = useTransactions();
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const { data: recurringList = [] } = useRecurring() as { data: DBRecurring[] };
  const { upsert, remove } = useMutate("transactions");
  const { upsert: upsertRec, remove: removeRec } = useMutate("recurring_transactions");
  const qc = useQueryClient();
  const { user } = useAuth();

  const [type, setType] = useState("all");
  const [accountId, setAccountId] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState<PeriodKey>("all");
  const [range, setRange] = useState<DateRange>({});
  const [recurringOnly, setRecurringOnly] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<DBTransaction | null>(null);
  const [editingRec, setEditingRec] = useState<DBRecurring | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DBTransaction | null>(null);
  const [confirmDeleteSeries, setConfirmDeleteSeries] = useState<DBRecurring | null>(null);

  const accMap = useMemo(() => Object.fromEntries(accounts.map((a) => [a.id, a.name])), [accounts]);
  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);
  const recMap = useMemo(() => Object.fromEntries(recurringList.map((r) => [r.id, r])), [recurringList]);

  const horizon = useMemo(() => {
    const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d;
  }, []);
  const virtuals = useMemo(
    () => expandRecurrences(recurringList, list, horizon),
    [recurringList, list, horizon],
  );

  const merged: RowItem[] = useMemo(() => {
    const all: RowItem[] = [...list, ...virtuals];
    return all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [list, virtuals]);

  const filtered = useMemo(() => {
    return merged
      .filter((t) => (type === "all" ? true : t.type === type))
      .filter((t) => (accountId === "all" ? true : t.account_id === accountId))
      .filter((t) => (categoryId === "all" ? true : t.category_id === categoryId))
      .filter((t) => (status === "all" ? true : t.status === status))
      .filter((t) => (recurringOnly ? !!(t as any).recurring_id : true))
      .filter((t) => isInPeriod(t.date, period, range))
      .filter((t) => {
        if (!q) return true;
        const cat = t.category_id ? catMap[t.category_id]?.name ?? "" : "";
        return t.description.toLowerCase().includes(q.toLowerCase()) || cat.toLowerCase().includes(q.toLowerCase());
      });
  }, [type, accountId, categoryId, status, period, range, recurringOnly, q, merged, catMap]);

  // reset page when filters/search change
  useEffect(() => { setPage(1); }, [type, accountId, categoryId, status, period, range, recurringOnly, q, pageSize]);

  const hasFilters = type !== "all" || accountId !== "all" || categoryId !== "all" || status !== "all" || period !== "all" || q !== "" || recurringOnly;
  const clearFilters = () => { setType("all"); setAccountId("all"); setCategoryId("all"); setStatus("all"); setPeriod("all"); setRange({}); setQ(""); setRecurringOnly(false); };

  const totalIn = filtered.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const totalOut = filtered.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleNew = () => { setEditing(null); setEditingRec(null); setDialogOpen(true); };
  const handleEdit = (t: DBTransaction) => {
    if (t.recurring_id && recMap[t.recurring_id]) {
      setEditing(null); setEditingRec(recMap[t.recurring_id]); setDialogOpen(true);
    } else {
      setEditing(t); setEditingRec(null); setDialogOpen(true);
    }
  };
  const handleEditSeriesFromVirtual = (v: VirtualOccurrence) => {
    const s = recMap[v.recurring_id]; if (!s) return;
    setEditing(null); setEditingRec(s); setDialogOpen(true);
  };
  const handleSave = async (tx: any) => {
    try { await upsert.mutateAsync(tx); toast.success(tx.id ? "Transação atualizada" : "Transação criada"); }
    catch (e: any) { toast.error(e.message); }
  };
  const handleSaveRecurring = async (series: any) => {
    try {
      await upsertRec.mutateAsync(series);
      toast.success(series.id ? "Série atualizada" : "Série recorrente criada");
    } catch (e: any) { toast.error(e.message); }
  };
  const handleDelete = async () => {
    if (!confirmDelete) return;
    try { await remove.mutateAsync(confirmDelete.id); toast.success("Transação excluída"); }
    catch (e: any) { toast.error(e.message); }
    setConfirmDelete(null);
  };
  const handleDeleteSeries = async () => {
    if (!confirmDeleteSeries) return;
    try {
      await removeRec.mutateAsync(confirmDeleteSeries.id);
      qc.invalidateQueries({ queryKey: ["transactions", user?.id] });
      toast.success("Série excluída");
    } catch (e: any) { toast.error(e.message); }
    setConfirmDeleteSeries(null);
  };

  const confirmOccurrence = async (v: VirtualOccurrence) => {
    try {
      const { error } = await supabase.from("transactions").insert({
        user_id: user!.id,
        account_id: v.account_id,
        category_id: v.category_id,
        date: v.date,
        description: v.description,
        amount: v.amount,
        type: v.type,
        status: "completed",
        recurring_id: v.recurring_id,
        occurrence_index: v.occurrence_index,
      } as any);
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["transactions", user?.id] });
      toast.success("Ocorrência confirmada");
    } catch (e: any) { toast.error(e.message); }
  };

  const skipOccurrence = async (v: VirtualOccurrence) => {
    const s = recMap[v.recurring_id]; if (!s) return;
    const next = Array.from(new Set([...(s.skipped_occurrences || []), v.occurrence_index]));
    try {
      await upsertRec.mutateAsync({ id: s.id, skipped_occurrences: next });
      toast.success("Ocorrência pulada");
    } catch (e: any) { toast.error(e.message); }
  };

  const markPendingCompleted = async (t: DBTransaction) => {
    try {
      await upsert.mutateAsync({ id: t.id, status: "completed" });
      toast.success("Pendência concluída");
    } catch (e: any) { toast.error(e.message); }
  };
  const skipPending = async (t: DBTransaction) => {
    try {
      await remove.mutateAsync(t.id);
      toast.success("Pendência pulada");
    } catch (e: any) { toast.error(e.message); }
  };

  // Overdue pending: date passed and still pending
  const startOfToday = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const isOverduePending = (t: RowItem) =>
    t.status === "pending" && !(t as VirtualOccurrence).isVirtual && new Date(t.date) < startOfToday;
  const overdueCount = useMemo(() => list.filter((t) => t.status === "pending" && new Date(t.date) < startOfToday).length, [list, startOfToday]);

  const statusLabel = (s: string) => (s === "completed" ? "Concluída" : s === "pending" ? "Pendente" : s);
  const handleExport = async () => {
    if (!filtered.length) { toast.error("Nenhuma transação para exportar"); return; }
    const rows = filtered.map((t) => ({
      Data: formatDateBR(t.date),
      Descrição: t.description,
      Tipo: t.type === "income" ? "Entrada" : t.type === "expense" ? "Saída" : "Transferência",
      Categoria: t.category_id ? catMap[t.category_id]?.name ?? "—" : "—",
      Conta: t.account_id ? accMap[t.account_id] ?? "—" : "—",
      Status: statusLabel(t.status),
      Recorrente: (t as any).recurring_id ? "Sim" : "Não",
      Valor: Number(t.amount) * (t.type === "expense" ? -1 : 1),
    }));
    const resumo = [
      { Indicador: "Total de transações", Valor: filtered.length },
      { Indicador: "Total de entradas", Valor: totalIn },
      { Indicador: "Total de saídas", Valor: totalOut },
      { Indicador: "Saldo do período", Valor: totalIn - totalOut },
    ];
    try {
      await exportSheets("transacoes", [{ name: "Transações", rows }, { name: "Resumo", rows: resumo }]);
      toast.success(`${rows.length} transações exportadas`);
    } catch {
      toast.error("Não foi possível exportar as transações");
    }
  };

  return (
    <AppLayout
      title="Transações"
      subtitle={`${filtered.length} movimentações encontradas`}
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="border-border sm:h-10" onClick={() => setImportOpen(true)}><Upload className="mr-1.5 h-4 w-4" /> Importar</Button>
          <Button variant="outline" size="sm" className="border-border sm:h-10" onClick={handleExport}><Download className="mr-1.5 h-4 w-4" /> Exportar</Button>
          <Button size="sm" onClick={handleNew} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90 sm:h-10"><Plus className="mr-1.5 h-4 w-4" /> Nova</Button>
        </div>
      }
    >
      <div className="rounded-2xl border border-border bg-gradient-card p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por descrição ou categoria…" className="h-10 border-border bg-background pl-9" />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="h-10 md:col-span-2 border-border bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="income">Entradas</SelectItem>
              <SelectItem value="expense">Saídas</SelectItem>
            </SelectContent>
          </Select>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="h-10 md:col-span-2 border-border bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="h-10 md:col-span-2 border-border bg-background"><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas categorias</SelectItem>
              {categories.map((c) => <SelectItem key={c.id} value={c.id}><span className="mr-2 inline-flex items-center align-middle"><CategoryIcon icon={c.icon} color={c.color} size={14} /></span>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-10 md:col-span-2 border-border bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos status</SelectItem>
              <SelectItem value="completed">Concluída</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="scheduled">Agendada</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PeriodFilter value={period} onChange={setPeriod} range={range} onRangeChange={setRange} />
          <Button
            variant={recurringOnly ? "default" : "outline"}
            size="sm"
            onClick={() => setRecurringOnly((v) => !v)}
            className={recurringOnly ? "bg-primary text-primary-foreground" : "border-border"}
          >
            <Repeat className="mr-1 h-3.5 w-3.5" /> Somente recorrentes
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground hover:text-foreground">
              <X className="mr-1 h-3.5 w-3.5" /> Limpar filtros
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-gradient-card p-4">
          <p className="text-xs text-muted-foreground">Entradas no filtro</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-success">+ {formatBRL(totalIn)}</p>
        </div>
        <div className="rounded-xl border border-border bg-gradient-card p-4">
          <p className="text-xs text-muted-foreground">Saídas no filtro</p>
          <p className="mt-1 font-mono-num text-xl font-bold text-destructive">− {formatBRL(totalOut)}</p>
        </div>
        <div className="rounded-xl border border-border bg-gradient-card p-4">
          <p className="text-xs text-muted-foreground">Saldo no filtro</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{formatBRL(totalIn - totalOut)}</p>
        </div>
      </div>

      {overdueCount > 0 && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive shadow-card">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">
              {overdueCount === 1 ? "1 pendência vencida" : `${overdueCount} pendências vencidas`}
            </p>
            <p className="text-xs text-destructive/80">
              A data de lembrete foi ultrapassada. Marque como concluída (✓) ou pule para resolver.
            </p>
          </div>
        </div>
      )}

      {/* Mobile: lista em cards */}
      <div className="mt-4 space-y-2 md:hidden">
        {paginated.map((t) => {
          const cat = t.category_id ? catMap[t.category_id] : null;
          const isVirtual = (t as VirtualOccurrence).isVirtual;
          const recurring = (t as any).recurring_id;
          const overdue = isOverduePending(t);
          return (
            <div key={t.id} className={`rounded-2xl border p-3 shadow-card ${overdue ? "border-destructive/50 bg-destructive/5" : "border-border bg-gradient-card"}`}>
              <div className="flex items-start gap-3">
                <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${t.type === "income" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                  {t.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`truncate text-sm font-medium ${overdue ? "text-destructive" : ""}`}>{t.description}</p>
                    <p className={`shrink-0 font-mono-num text-sm font-semibold ${t.type === "income" ? "text-success" : overdue ? "text-destructive" : "text-foreground"}`}>
                      {t.type === "income" ? "+" : "−"} {formatBRL(Number(t.amount))}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                    {cat && <span className="inline-flex items-center gap-1"><CategoryIcon icon={cat.icon} color={cat.color} size={12} />{cat.name}</span>}
                    {t.account_id && <span className="truncate">{accMap[t.account_id] ?? "—"}</span>}
                    <span className="font-mono-num">{new Date(t.date).toLocaleDateString("pt-BR")}</span>
                    {recurring && <Repeat className="h-3 w-3 text-primary" />}
                    {overdue && <AlertTriangle className="h-3 w-3 text-destructive" />}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Badge variant="outline" className={`border-border text-[10px] capitalize ${overdue ? "border-destructive/50 text-destructive" : t.status === "pending" ? "text-warning" : t.status === "scheduled" ? "text-primary" : "text-muted-foreground"}`}>
                      {t.status === "completed" ? "concluída" : t.status === "pending" ? "pendente" : "agendada"}
                    </Badge>
                    <div className="flex items-center gap-1">
                      {isVirtual ? (
                        <>
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Confirmar" onClick={() => confirmOccurrence(t as VirtualOccurrence)}><Check className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Pular" onClick={() => skipOccurrence(t as VirtualOccurrence)}><SkipForward className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Editar série" onClick={() => handleEditSeriesFromVirtual(t as VirtualOccurrence)}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Excluir série" onClick={() => setConfirmDeleteSeries(recMap[(t as VirtualOccurrence).recurring_id])}><Trash2 className="h-4 w-4" /></Button>
                        </>
                      ) : (
                        <>
                          {t.status === "pending" && (
                            <>
                              <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Concluir" onClick={() => markPendingCompleted(t as DBTransaction)}><Check className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Pular" onClick={() => skipPending(t as DBTransaction)}><SkipForward className="h-4 w-4" /></Button>
                            </>
                          )}
                          <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Editar" onClick={() => handleEdit(t as DBTransaction)}><Pencil className="h-4 w-4" /></Button>
                          {recurring ? (
                            <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Excluir série" onClick={() => setConfirmDeleteSeries(recMap[recurring])}><Trash2 className="h-4 w-4" /></Button>
                          ) : (
                            <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" title="Excluir" onClick={() => setConfirmDelete(t as DBTransaction)}><Trash2 className="h-4 w-4" /></Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-border bg-gradient-card p-8 text-center text-sm text-muted-foreground">Nenhuma transação. Toque em "+" para começar.</div>
        )}
      </div>

      <div className="mt-4 hidden overflow-hidden rounded-2xl border border-border bg-gradient-card shadow-card md:block">

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-card-elevated/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Descrição</th>
                <th className="px-4 py-3 text-left font-medium">Categoria</th>
                <th className="px-4 py-3 text-left font-medium">Conta</th>
                <th className="px-4 py-3 text-left font-medium">Data</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Valor</th>
                <th className="px-4 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.map((t) => {
                const cat = t.category_id ? catMap[t.category_id] : null;
                const isVirtual = (t as VirtualOccurrence).isVirtual;
                const recurring = (t as any).recurring_id;
                const overdue = isOverduePending(t);
                return (
                  <tr key={t.id} className={`transition-colors hover:bg-card-elevated/40 ${overdue ? "bg-destructive/5" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`grid h-8 w-8 place-items-center rounded-lg ${t.type === "income" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                          {t.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </div>
                        <span className={`font-medium ${overdue ? "text-destructive" : ""}`}>{t.description}</span>
                        {recurring && <Repeat className="h-3.5 w-3.5 text-primary" aria-label="Recorrente" />}
                        {overdue && <AlertTriangle className="h-3.5 w-3.5 text-destructive" aria-label="Lembrete vencido" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{cat ? <span className="inline-flex items-center gap-1.5"><CategoryIcon icon={cat.icon} color={cat.color} size={14} />{cat.name}</span> : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.account_id ? accMap[t.account_id] ?? "—" : "—"}</td>
                    <td className={`px-4 py-3 font-mono-num ${overdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {new Date(t.date).toLocaleDateString("pt-BR")}
                      {overdue && <span className="ml-1 text-[10px] uppercase tracking-wide">vencido</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`border-border text-[10px] capitalize ${overdue ? "border-destructive/50 text-destructive" : t.status === "pending" ? "text-warning" : t.status === "scheduled" ? "text-primary" : "text-muted-foreground"}`}>
                        {t.status === "completed" ? "concluída" : t.status === "pending" ? "pendente" : "agendada"}
                      </Badge>
                    </td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${t.type === "income" ? "text-success" : overdue ? "text-destructive" : "text-foreground"}`}>
                      {t.type === "income" ? "+" : "−"} {formatBRL(Number(t.amount))}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {isVirtual ? (
                          <>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-success" title="Confirmar" onClick={() => confirmOccurrence(t as VirtualOccurrence)}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-warning" title="Pular" onClick={() => skipOccurrence(t as VirtualOccurrence)}>
                              <SkipForward className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" title="Editar série" onClick={() => handleEditSeriesFromVirtual(t as VirtualOccurrence)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" title="Excluir série" onClick={() => setConfirmDeleteSeries(recMap[(t as VirtualOccurrence).recurring_id])}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <>
                            {t.status === "pending" && (
                              <>
                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-success" title="Marcar como concluída" onClick={() => markPendingCompleted(t as DBTransaction)}>
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-warning" title="Pular pendência" onClick={() => skipPending(t as DBTransaction)}>
                                  <SkipForward className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleEdit(t as DBTransaction)}><Pencil className="h-4 w-4" /></Button>
                            {recurring ? (
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" title="Excluir série" onClick={() => setConfirmDeleteSeries(recMap[recurring])}><Trash2 className="h-4 w-4" /></Button>
                            ) : (
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setConfirmDelete(t as DBTransaction)}><Trash2 className="h-4 w-4" /></Button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhuma transação. Clique em "Nova" para começar.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length > 0 && (
        <div className="mt-3 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-gradient-card p-3 shadow-card sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Mostrando <span className="font-medium text-foreground">{paginated.length}</span> de <span className="font-medium text-foreground">{filtered.length}</span> movimentações
          </p>
          <div className="flex items-center gap-2">
            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
              <SelectTrigger className="h-8 w-[100px] border-border bg-background text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 / pág.</SelectItem>
                <SelectItem value="25">25 / pág.</SelectItem>
                <SelectItem value="50">50 / pág.</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center rounded-lg border border-border bg-background p-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[3rem] px-2 text-center text-xs text-muted-foreground">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <TransactionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        initialRecurring={editingRec}
        onSave={handleSave}
        onSaveRecurring={handleSaveRecurring}
      />

      <ImportTransactionsDialog open={importOpen} onOpenChange={setImportOpen} />


      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir transação?</AlertDialogTitle>
            <AlertDialogDescription>
              A transação <span className="font-medium text-foreground">{confirmDelete?.description}</span> será removida.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmDeleteSeries} onOpenChange={(o) => !o && setConfirmDeleteSeries(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir série recorrente?</AlertDialogTitle>
            <AlertDialogDescription>
              A série <span className="font-medium text-foreground">{confirmDeleteSeries?.description}</span> e todas as suas ocorrências geradas serão removidas. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSeries} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir série</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default Transacoes;
