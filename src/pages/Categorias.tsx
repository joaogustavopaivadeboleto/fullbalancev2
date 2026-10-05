import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useCategories, useTransactions, useMutate, formatBRL, type DBCategory } from "@/hooks/useFinance";
import { toast } from "sonner";
import { CATEGORY_ICONS } from "@/lib/categoryIcons";
import { CategoryIcon } from "@/components/CategoryIcon";

const PRESET_COLORS = [
  "hsl(152 84% 52%)", "hsl(170 80% 55%)", "hsl(200 90% 60%)", "hsl(220 80% 65%)",
  "hsl(280 80% 65%)", "hsl(310 70% 60%)", "hsl(0 75% 60%)", "hsl(20 85% 60%)",
  "hsl(38 95% 60%)", "hsl(48 95% 60%)",
];

const Categorias = () => {
  const { data: items = [] } = useCategories();
  const { data: txs = [] } = useTransactions();
  const { upsert, remove } = useMutate("categories");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DBCategory | null>(null);
  const [form, setForm] = useState({ name: "", type: "expense" as "expense" | "income", color: PRESET_COLORS[0], icon: "tag" });

  const usage = useMemo(() => {
    const map: Record<string, number> = {};
    txs.forEach((t) => { if (t.category_id) map[t.category_id] = (map[t.category_id] ?? 0) + Number(t.amount); });
    return map;
  }, [txs]);

  const openNew = () => { setEditing(null); setForm({ name: "", type: "expense", color: PRESET_COLORS[0], icon: "tag" }); setOpen(true); };
  const openEdit = (c: DBCategory) => { setEditing(c); setForm({ name: c.name, type: c.type, color: c.color, icon: c.icon }); setOpen(true); };
  const save = async () => {
    if (!form.name.trim()) return;
    try {
      await upsert.mutateAsync(editing ? { id: editing.id, ...form } : form);
      toast.success(editing ? "Categoria atualizada" : "Categoria criada");
      setOpen(false);
    } catch (e: any) { toast.error(e.message); }
  };
  const handleRemove = async (id: string) => {
    try { await remove.mutateAsync(id); toast.success("Categoria removida"); }
    catch (e: any) { toast.error(e.message); }
  };

  const expense = items.filter((c) => c.type === "expense");
  const income = items.filter((c) => c.type === "income");

  const renderList = (list: DBCategory[]) => (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((c) => (
        <div key={c.id} className="group flex items-center gap-3 rounded-2xl border border-border bg-gradient-card p-4 shadow-card transition-smooth hover:border-primary/40">
          <div className="grid h-12 w-12 place-items-center rounded-xl" style={{ background: c.color.replace(")", " / 0.15)"), color: c.color }}><CategoryIcon icon={c.icon} size={20} /></div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{c.name}</p>
            <p className="text-xs text-muted-foreground font-mono-num">{usage[c.id] ? formatBRL(usage[c.id]) : "Sem movimentações"}</p>
          </div>
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleRemove(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        </div>
      ))}
      <button onClick={openNew} className="grid min-h-[80px] place-items-center rounded-2xl border-2 border-dashed border-border bg-card/30 p-4 text-muted-foreground transition-smooth hover:border-primary/50 hover:text-primary">
        <div className="flex items-center gap-2 text-sm font-medium"><Plus className="h-4 w-4" /> Nova categoria</div>
      </button>
    </div>
  );

  return (
    <AppLayout
      title="Categorias"
      subtitle="Organize suas receitas e despesas como preferir"
      action={<Button onClick={openNew} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90"><Plus className="mr-1.5 h-4 w-4" /> Nova categoria</Button>}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <div className="flex items-center gap-2 text-muted-foreground"><Tags className="h-4 w-4" /><p className="text-xs uppercase tracking-wider">Total de categorias</p></div>
          <p className="mt-2 font-mono-num text-3xl font-extrabold">{items.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Despesa</p>
          <p className="mt-2 font-mono-num text-3xl font-extrabold text-destructive">{expense.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-gradient-card p-5 shadow-card">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Receita</p>
          <p className="mt-2 font-mono-num text-3xl font-extrabold text-success">{income.length}</p>
        </div>
      </div>

      <Tabs defaultValue="expense" className="mt-6">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="expense">Despesas <Badge variant="outline" className="ml-2 border-border">{expense.length}</Badge></TabsTrigger>
          <TabsTrigger value="income">Receitas <Badge variant="outline" className="ml-2 border-border">{income.length}</Badge></TabsTrigger>
        </TabsList>
        <TabsContent value="expense" className="mt-4">{renderList(expense)}</TabsContent>
        <TabsContent value="income" className="mt-4">{renderList(income)}</TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Pet, Viagem, Bônus…" />
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <RadioGroup value={form.type} onValueChange={(v) => setForm({ ...form, type: v as "income" | "expense" })} className="flex gap-4">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="expense" /> Despesa</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="income" /> Receita</label>
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label>Ícone</Label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_ICONS.map(({ name, icon: Icon }) => (
                  <button key={name} type="button" onClick={() => setForm({ ...form, icon: name })} className={`grid h-9 w-9 place-items-center rounded-lg border transition-smooth ${form.icon === name ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}><Icon className="h-4 w-4" /></button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setForm({ ...form, color: c })} className={`h-8 w-8 rounded-full border-2 transition-smooth ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ background: c }} />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={upsert.isPending} className="bg-gradient-primary text-primary-foreground hover:opacity-90">{editing ? "Salvar" : "Criar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default Categorias;
