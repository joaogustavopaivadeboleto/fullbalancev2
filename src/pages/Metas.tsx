import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GoalDialog } from "@/components/GoalDialog";
import { formatBRL, useGoals, useMutate, type DBGoal } from "@/hooks/useFinance";
import { Pencil, Plus, Target, Trash2, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const Metas = () => {
  const { data: goals = [] } = useGoals();
  const { upsert, remove } = useMutate("goals");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DBGoal | null>(null);
  const [contrib, setContrib] = useState<{ goal: DBGoal | null; value: string }>({ goal: null, value: "" });

  const openNew = () => { setEditing(null); setOpen(true); };
  const openEdit = (g: DBGoal) => { setEditing(g); setOpen(true); };
  const handleRemove = async (id: string) => {
    try { await remove.mutateAsync(id); toast.success("Meta removida"); }
    catch (e: any) { toast.error(e.message); }
  };
  const addContribution = async () => {
    if (!contrib.goal || !contrib.value) return;
    const newCurrent = Number(contrib.goal.current) + Number(contrib.value);
    try {
      await upsert.mutateAsync({ id: contrib.goal.id, current: newCurrent });
      toast.success("Aporte registrado");
      setContrib({ goal: null, value: "" });
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <AppLayout
      title="Metas"
      subtitle="Transforme objetivos em conquistas"
      action={<Button onClick={openNew} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90"><Plus className="mr-1.5 h-4 w-4" /> Nova meta</Button>}
    >
      {goals.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Target className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Nenhuma meta criada ainda</p>
          <p className="text-sm text-muted-foreground">Crie sua primeira meta para começar a planejar.</p>
          <Button onClick={openNew} className="mt-4 bg-gradient-primary text-primary-foreground hover:opacity-90"><Plus className="mr-1.5 h-4 w-4" /> Criar meta</Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {goals.map((g) => {
          const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
          const remaining = Math.max(0, g.target - g.current);
          const monthsLeft = g.deadline ? Math.max(1, Math.ceil((+new Date(g.deadline) - Date.now()) / (1000 * 60 * 60 * 24 * 30))) : 1;
          const perMonth = remaining / monthsLeft;
          return (
            <div key={g.id} className="group rounded-2xl border border-border bg-gradient-card p-5 shadow-card transition-smooth hover:border-primary/40 hover:shadow-glow">
              <div className="flex items-start justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Target className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1">
                  <span className="rounded-full bg-card-elevated px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">{g.category || "Geral"}</span>
                  <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => openEdit(g)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100" onClick={() => handleRemove(g.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
              <h3 className="mt-4 text-lg font-bold">{g.name}</h3>
              <p className="text-xs text-muted-foreground">Prazo: {g.deadline ? new Date(`${g.deadline}T12:00:00`).toLocaleDateString("pt-BR") : "Sem prazo"}</p>

              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Atual</p>
                  <p className="font-mono-num text-xl font-bold text-primary">{formatBRL(g.current)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Meta</p>
                  <p className="font-mono-num text-sm font-semibold">{formatBRL(g.target)}</p>
                </div>
              </div>

              <Progress value={Math.min(100, pct)} className="mt-3 h-2 [&>div]:bg-gradient-primary" />
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-primary font-semibold">{pct.toFixed(0)}% concluído</span>
                <span className="text-muted-foreground">Faltam {formatBRL(remaining)}</span>
              </div>

              <div className="mt-4 rounded-xl border border-border bg-card-elevated/50 p-3">
                <div className="flex items-center gap-2 text-xs">
                  <Trophy className="h-3.5 w-3.5 text-warning" />
                  <span className="text-muted-foreground">Aporte sugerido:</span>
                  <span className="ml-auto font-mono-num font-semibold">{formatBRL(perMonth)}/mês</span>
                </div>
              </div>

              <Button variant="outline" className="mt-4 w-full border-border" onClick={() => setContrib({ goal: g, value: "" })}>Adicionar aporte</Button>
            </div>
          );
        })}
      </div>

      <GoalDialog open={open} onOpenChange={setOpen} goal={editing} />

      <Dialog open={!!contrib.goal} onOpenChange={(v) => !v && setContrib({ goal: null, value: "" })}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>Aporte em "{contrib.goal?.name}"</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            <label className="text-sm">Valor do aporte</label>
            <Input type="number" step="0.01" value={contrib.value} onChange={(e) => setContrib({ ...contrib, value: e.target.value })} placeholder="0,00" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setContrib({ goal: null, value: "" })}>Cancelar</Button>
            <Button onClick={addContribution} className="bg-gradient-primary text-primary-foreground hover:opacity-90">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Metas;
