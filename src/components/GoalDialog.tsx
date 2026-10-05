import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories, useMutate, type DBGoal } from "@/hooks/useFinance";
import { CategoryIcon } from "@/components/CategoryIcon";
import { toast } from "sonner";

interface Props { open: boolean; onOpenChange: (v: boolean) => void; goal: DBGoal | null }

export const GoalDialog = ({ open, onOpenChange, goal }: Props) => {
  const { upsert } = useMutate("goals");
  const { data: categories = [] } = useCategories();
  const [form, setForm] = useState({ name: "", target: "", current: "", deadline: "", category: "" });

  useEffect(() => {
    if (goal) setForm({ name: goal.name, target: String(goal.target), current: String(goal.current), deadline: goal.deadline ?? "", category: goal.category ?? "" });
    else setForm({ name: "", target: "", current: "0", deadline: "", category: "" });
  }, [goal, open]);

  const save = async () => {
    if (!form.name.trim() || !form.target) return;
    try {
      await upsert.mutateAsync({
        ...(goal ? { id: goal.id } : {}),
        name: form.name,
        target: Number(form.target),
        current: Number(form.current || 0),
        deadline: form.deadline || null,
        category: form.category,
      });
      toast.success(goal ? "Meta atualizada" : "Meta criada");
      onOpenChange(false);
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card">
        <DialogHeader><DialogTitle>{goal ? "Editar meta" : "Nova meta"}</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-2"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Viagem, Reserva…" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Valor da meta</Label><Input type="number" step="0.01" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></div>
            <div className="space-y-2"><Label>Já guardado</Label><Input type="number" step="0.01" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Prazo</Label><Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
            <div className="space-y-2"><Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.name}><span className="mr-2 inline-flex items-center align-middle"><CategoryIcon icon={c.icon} color={c.color} size={14} /></span>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={upsert.isPending} className="bg-gradient-primary text-primary-foreground hover:opacity-90">{goal ? "Salvar" : "Criar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
