import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Repeat } from "lucide-react";
import { Link } from "react-router-dom";
import { useAccounts, useCategories } from "@/hooks/useFinance";
import { CategoryIcon } from "@/components/CategoryIcon";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: any;
  initialRecurring?: any;
  onSave: (tx: any) => Promise<void> | void;
  onSaveRecurring?: (series: any) => Promise<void> | void;
}

export const TransactionDialog = ({ open, onOpenChange, initial, initialRecurring, onSave, onSaveRecurring }: Props) => {
  const isEdit = !!initial || !!initialRecurring;
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const [type, setType] = useState<"income" | "expense">("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState("completed");
  const [saving, setSaving] = useState(false);

  // recurring
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly" | "yearly">("monthly");
  const [interval, setInterval] = useState("1");
  const [endMode, setEndMode] = useState<"never" | "count" | "until">("count");
  const [occurrencesCount, setOccurrencesCount] = useState("12");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    if (open) {
      if (initialRecurring) {
        const r = initialRecurring;
        setType(r.type);
        setDescription(r.description);
        setAmount(String(r.amount));
        setCategoryId(r.category_id || "");
        setAccountId(r.account_id || "");
        setDate(r.start_date);
        setStatus("completed");
        setIsRecurring(true);
        setFrequency(r.frequency);
        setInterval(String(r.interval));
        setEndMode(r.end_mode);
        setOccurrencesCount(String(r.occurrences_count ?? 12));
        setEndDate(r.end_date ?? "");
      } else if (initial) {
        setType(initial.type === "transfer" ? "expense" : initial.type);
        setDescription(initial.description);
        setAmount(String(initial.amount));
        setCategoryId(initial.category_id || "");
        setAccountId(initial.account_id || "");
        setDate(initial.date.slice(0, 10));
        setStatus(initial.status);
        setIsRecurring(false);
      } else {
        setType("expense"); setDescription(""); setAmount(""); setCategoryId("");
        setAccountId(accounts[0]?.id ?? "");
        setDate(new Date().toISOString().slice(0, 10));
        setStatus("completed");
        setIsRecurring(false);
        setFrequency("monthly"); setInterval("1"); setEndMode("count");
        setOccurrencesCount("12"); setEndDate("");
      }
    }
  }, [open, initial, initialRecurring, accounts]);

  const filteredCats = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    if (!description || !amount) return;
    setSaving(true);
    try {
      if (isRecurring) {
        const series: any = {
          description,
          amount: Number(amount),
          type,
          account_id: accountId || null,
          category_id: categoryId || null,
          frequency,
          interval: Math.max(1, Number(interval) || 1),
          start_date: date,
          end_mode: endMode,
          occurrences_count: endMode === "count" ? Math.max(1, Number(occurrencesCount) || 1) : null,
          end_date: endMode === "until" ? endDate || null : null,
          status: "active",
        };
        if (initialRecurring) series.id = initialRecurring.id;
        await onSaveRecurring?.(series);
      } else {
        const payload: any = {
          date: new Date(`${date}T12:00:00`).toISOString(),
          description,
          category_id: categoryId || null,
          account_id: accountId || null,
          amount: Number(amount),
          type,
          status,
        };
        if (initial) payload.id = initial.id;
        await onSave(payload);
      }
      onOpenChange(false);
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] border-border bg-card max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? (initialRecurring ? "Editar série recorrente" : "Editar transação") : "Nova transação"}</DialogTitle>
          <DialogDescription>Lançamento manual no seu controle financeiro.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {accounts.length === 0 && (
            <Alert variant="destructive" className="border-warning/40 bg-warning/10 text-warning [&>svg]:text-warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Nenhuma conta cadastrada</AlertTitle>
              <AlertDescription className="text-warning/90">
                Você precisa cadastrar pelo menos uma conta antes de criar transações.{" "}
                <Link to="/contas" onClick={() => onOpenChange(false)} className="font-medium underline underline-offset-2">
                  Cadastrar conta
                </Link>
              </AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-1">
            <button type="button" onClick={() => setType("expense")}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${type === "expense" ? "bg-destructive/15 text-destructive" : "text-muted-foreground hover:text-foreground"}`}>
              <ArrowDownRight className="h-4 w-4" /> Despesa
            </button>
            <button type="button" onClick={() => setType("income")}
              className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${type === "income" ? "bg-success/15 text-success" : "text-muted-foreground hover:text-foreground"}`}>
              <ArrowUpRight className="h-4 w-4" /> Receita
            </button>
          </div>

          <div className="grid gap-2">
            <Label>Descrição</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Mercado da semana" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Valor (R$)</Label>
              <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" className="font-mono-num" />
            </div>
            <div className="grid gap-2">
              <Label>{isRecurring ? "Início" : status === "pending" ? "Data do lembrete" : "Data"}</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Categoria</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {filteredCats.map((c) => (
                    <SelectItem key={c.id} value={c.id}><span className="mr-2 inline-flex items-center align-middle"><CategoryIcon icon={c.icon} color={c.color} size={14} /></span>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Conta</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!isRecurring && (
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="completed">Concluída</SelectItem>
                  <SelectItem value="pending">Pendente</SelectItem>
                  
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="rounded-lg border border-border bg-background/40 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-primary" />
                <Label className="cursor-pointer" htmlFor="recurring-switch">Transação recorrente</Label>
              </div>
              <Switch id="recurring-switch" checked={isRecurring} onCheckedChange={setIsRecurring} disabled={!!initial && !initialRecurring} />
            </div>

            {isRecurring && (
              <div className="mt-3 grid gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label className="text-xs">Frequência</Label>
                    <Select value={frequency} onValueChange={(v) => setFrequency(v as any)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Diária</SelectItem>
                        <SelectItem value="weekly">Semanal</SelectItem>
                        <SelectItem value="monthly">Mensal</SelectItem>
                        <SelectItem value="yearly">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-xs">A cada</Label>
                    <Input type="number" min={1} value={interval} onChange={(e) => setInterval(e.target.value)} className="font-mono-num" />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label className="text-xs">Término</Label>
                  <RadioGroup value={endMode} onValueChange={(v) => setEndMode(v as any)} className="grid gap-2">
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="end-never" value="never" />
                      <Label htmlFor="end-never" className="cursor-pointer text-sm font-normal">Nunca</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="end-count" value="count" />
                      <Label htmlFor="end-count" className="cursor-pointer text-sm font-normal">Após</Label>
                      <Input type="number" min={1} value={occurrencesCount} onChange={(e) => setOccurrencesCount(e.target.value)}
                        disabled={endMode !== "count"} className="h-8 w-20 font-mono-num" />
                      <span className="text-sm text-muted-foreground">ocorrências</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem id="end-until" value="until" />
                      <Label htmlFor="end-until" className="cursor-pointer text-sm font-normal">Até</Label>
                      <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                        disabled={endMode !== "until"} className="h-8 w-auto" />
                    </div>
                  </RadioGroup>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving || accounts.length === 0} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
            {isEdit ? "Salvar alterações" : isRecurring ? "Criar série" : "Criar transação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
