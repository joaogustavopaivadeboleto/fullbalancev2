import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { CreditCard, Eye, Plus, Wallet, PiggyBank, TrendingUp, Banknote, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { AccountDialog } from "@/components/AccountDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useAccounts, useMutate, useTransactions, useCategories, formatBRL, computeAccountBalance, type DBAccount } from "@/hooks/useFinance";

const typeIcon: Record<string, any> = { checking: Wallet, savings: PiggyBank, credit: CreditCard, investment: TrendingUp, cash: Banknote };
const typeLabel: Record<string, string> = { checking: "Conta Corrente", savings: "Poupança", credit: "Cartão de Crédito", investment: "Investimento", cash: "Dinheiro" };

const Contas = () => {
  const { data: list = [], isLoading } = useAccounts();
  const { data: allTxs = [] } = useTransactions();
  const { data: cats = [] } = useCategories();
  const { upsert, remove } = useMutate("accounts");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DBAccount | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DBAccount | null>(null);
  const [details, setDetails] = useState<DBAccount | null>(null);

  const total = list.reduce((s, a) => s + computeAccountBalance(a, allTxs), 0);

  const handleNew = () => { setEditing(null); setDialogOpen(true); };
  const handleEdit = (a: DBAccount) => { setEditing(a); setDialogOpen(true); };
  const handleSave = async (acc: any) => {
    try { await upsert.mutateAsync(acc); toast.success(acc.id ? "Conta atualizada" : "Conta criada"); }
    catch (e: any) { toast.error(e.message); }
  };
  const handleDelete = async () => {
    if (!confirmDelete) return;
    try { await remove.mutateAsync(confirmDelete.id); toast.success("Conta removida"); }
    catch (e: any) { toast.error(e.message); }
    setConfirmDelete(null);
  };

  return (
    <AppLayout
      title="Contas e Carteiras"
      subtitle="Cadastre manualmente suas contas, cartões e carteiras"
      action={<Button onClick={handleNew} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90"><Plus className="mr-1.5 h-4 w-4" /> Nova conta</Button>}
    >
      <div className="rounded-2xl border border-primary/30 bg-gradient-card p-6 shadow-card">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Patrimônio Total</p>
        <p className="mt-2 font-mono-num text-4xl font-extrabold tracking-tight md:text-5xl">{formatBRL(total)}</p>
        <p className="mt-1 text-xs text-muted-foreground">{list.length} {list.length === 1 ? "conta cadastrada" : "contas cadastradas"}</p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => {
          const Icon = typeIcon[a.type] ?? Wallet;
          const currentBalance = computeAccountBalance(a, allTxs);
          return (
            <div key={a.id} className="group overflow-hidden rounded-2xl border border-border bg-gradient-card shadow-card transition-smooth hover:border-primary/40 hover:shadow-glow">
              <div className={`relative h-32 bg-gradient-to-br ${a.color} p-4 text-white`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider opacity-80">{typeLabel[a.type] ?? a.type}</p>
                    <p className="mt-1 font-semibold">{a.name}</p>
                  </div>
                  <Icon className="h-6 w-6 opacity-80" />
                </div>
                <p className="absolute bottom-4 left-4 text-xs opacity-90">{a.description}</p>
              </div>
              <div className="p-4">
                <p className="text-xs text-muted-foreground">Saldo atual</p>
                <p className={`mt-1 font-mono-num text-2xl font-bold ${currentBalance < 0 ? "text-destructive" : "text-foreground"}`}>{formatBRL(currentBalance)}</p>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1 border-border" onClick={() => setDetails(a)}><Eye className="mr-1 h-3.5 w-3.5" /> Detalhes</Button>
                  <Button size="sm" variant="outline" className="border-border" onClick={() => handleEdit(a)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant="outline" className="border-border text-destructive hover:text-destructive" onClick={() => setConfirmDelete(a)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          );
        })}

        <button onClick={handleNew} className="grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed border-border bg-card/30 p-6 text-muted-foreground transition-smooth hover:border-primary/50 hover:text-primary">
          <div className="text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-dashed border-current"><Plus className="h-5 w-5" /></div>
            <p className="mt-3 text-sm font-medium">Adicionar conta</p>
            <p className="mt-1 text-xs">Cadastro manual e simples</p>
          </div>
        </button>
      </div>

      {!isLoading && list.length === 0 && (
        <p className="mt-6 text-center text-sm text-muted-foreground">Cadastre sua primeira conta para começar.</p>
      )}

      <AccountDialog open={dialogOpen} onOpenChange={setDialogOpen} initial={editing} onSave={handleSave} />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
            <AlertDialogDescription>
              A conta <span className="font-medium text-foreground">{confirmDelete?.name}</span> será removida.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!details} onOpenChange={(o) => !o && setDetails(null)}>
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader>
            <DialogTitle>{details?.name}</DialogTitle>
            <DialogDescription>{details && (typeLabel[details.type] ?? details.type)}</DialogDescription>
          </DialogHeader>
          {details && (() => {
            const accountTxs = allTxs.filter((t) => t.account_id === details.id).slice(0, 30);
            const incomes = accountTxs.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
            const expenses = accountTxs.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-border bg-card-elevated/40 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Saldo</p>
                    <p className="font-mono-num text-sm font-bold">{formatBRL(computeAccountBalance(details, allTxs))}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card-elevated/40 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Entradas</p>
                    <p className="font-mono-num text-sm font-bold text-success">{formatBRL(incomes)}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card-elevated/40 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Saídas</p>
                    <p className="font-mono-num text-sm font-bold text-destructive">{formatBRL(expenses)}</p>
                  </div>
                </div>
                {details.description && <p className="text-sm text-muted-foreground">{details.description}</p>}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Últimas transações</p>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {accountTxs.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma transação para esta conta.</p>}
                    {accountTxs.map((t) => {
                      const cat = cats.find((c) => c.id === t.category_id);
                      return (
                        <div key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-card-elevated/30 px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{t.description}</p>
                            <p className="text-xs text-muted-foreground">{new Date(t.date).toLocaleDateString("pt-BR")} {cat ? `• ${cat.name}` : ""}</p>
                          </div>
                          <p className={`font-mono-num text-sm font-semibold ${t.type === "income" ? "text-success" : t.type === "expense" ? "text-destructive" : "text-foreground"}`}>
                            {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}{formatBRL(Number(t.amount))}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Contas;
