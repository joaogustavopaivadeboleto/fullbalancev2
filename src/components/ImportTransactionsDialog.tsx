import { useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAccounts, useCategories } from "@/hooks/useFinance";
import { useQueryClient } from "@tanstack/react-query";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

const TEMPLATE = `date,description,amount,type,account,category
2026-07-18,Mercado do mês,432.10,expense,Nubank,Mercado
2026-07-05,Salário,5000,income,Nubank,Salário`;

type ParsedRow = {
  line: number;
  raw: Record<string, string>;
  data?: {
    date: string; description: string; amount: number;
    type: "income" | "expense"; account_id: string | null;
    category_id: string | null; status: string;
  };
  warnings: string[];
  errors: string[];
};

const REQUIRED = ["date", "description", "amount", "type"];

const detectSep = (line: string) => (line.split(";").length > line.split(",").length ? ";" : ",");

const splitCsv = (line: string, sep: string) => {
  const out: string[] = []; let cur = ""; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
    else if (c === sep && !inQ) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
};

const parseDate = (s: string): string | null => {
  const v = s.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
};

const parseAmount = (s: string): number | null => {
  let v = s.replace(/\s/g, "").replace(/[R$]/gi, "");
  if (v.includes(",") && v.includes(".")) v = v.replace(/\./g, "").replace(",", ".");
  else if (v.includes(",")) v = v.replace(",", ".");
  const n = Number(v);
  if (!isFinite(n)) return null;
  return Math.abs(n);
};

const parseType = (s: string): "income" | "expense" | null => {
  const v = s.toLowerCase().trim();
  if (["income", "receita", "entrada", "credit"].includes(v)) return "income";
  if (["expense", "despesa", "saida", "saída", "debit"].includes(v)) return "expense";
  return null;
};

export const ImportTransactionsDialog = ({ open, onOpenChange }: Props) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const accByName = useMemo(() => {
    const m = new Map<string, string>();
    accounts.forEach((a) => m.set(a.name.toLowerCase().trim(), a.id));
    return m;
  }, [accounts]);
  const catByName = useMemo(() => {
    const m = new Map<string, { id: string; type: string }>();
    categories.forEach((c) => m.set(c.name.toLowerCase().trim(), { id: c.id, type: c.type }));
    return m;
  }, [categories]);

  const parsed: ParsedRow[] = useMemo(() => {
    if (!text.trim()) return [];
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];
    const sep = detectSep(lines[0]);
    const header = splitCsv(lines[0], sep).map((h) => h.toLowerCase());
    const missing = REQUIRED.filter((r) => !header.includes(r));
    if (missing.length) {
      return [{ line: 1, raw: {}, warnings: [], errors: [`Cabeçalho faltando: ${missing.join(", ")}`] }];
    }
    const rows: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsv(lines[i], sep);
      const raw: Record<string, string> = {};
      header.forEach((h, idx) => { raw[h] = cols[idx] ?? ""; });
      const errors: string[] = []; const warnings: string[] = [];

      const date = parseDate(raw.date || "");
      if (!date) errors.push("Data inválida");
      const description = (raw.description || "").trim();
      if (!description) errors.push("Descrição vazia");
      const amount = parseAmount(raw.amount || "");
      if (amount === null || amount <= 0) errors.push("Valor inválido");
      const type = parseType(raw.type || "");
      if (!type) errors.push("Tipo inválido (income/expense)");

      let account_id: string | null = null;
      const accName = (raw.account || "").trim();
      if (accName) {
        const id = accByName.get(accName.toLowerCase());
        if (id) account_id = id;
        else warnings.push(`Conta "${accName}" não encontrada`);
      }
      if (!account_id) {
        if (accounts.length === 1) account_id = accounts[0].id;
        else if (accounts.length > 1) errors.push("Informe a conta (coluna account)");
        else errors.push("Nenhuma conta cadastrada");
      }

      let category_id: string | null = null;
      const catName = (raw.category || "").trim();
      if (catName) {
        const c = catByName.get(catName.toLowerCase());
        if (c) category_id = c.id;
        else warnings.push(`Categoria "${catName}" não encontrada`);
      }

      const status = ["scheduled", "pending", "completed"].includes((raw.status || "").toLowerCase())
        ? raw.status.toLowerCase() : "completed";

      rows.push({
        line: i + 1, raw, warnings, errors,
        data: errors.length ? undefined : {
          date: `${date}T12:00:00`, description, amount: amount!, type: type!,
          account_id, category_id, status,
        },
      });
    }
    return rows;
  }, [text, accByName, catByName, accounts]);

  const valid = parsed.filter((r) => r.data);
  const withWarn = parsed.filter((r) => r.data && r.warnings.length);
  const invalid = parsed.filter((r) => r.errors.length);

  const handleFile = (f: File) => {
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ""));
    reader.readAsText(f);
  };

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "modelo-importacao.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const submit = async () => {
    if (!user || valid.length === 0) return;
    setSubmitting(true);
    try {
      const payload = valid.map((r) => ({ ...r.data!, user_id: user.id }));
      const BATCH_SIZE = 500;
      let inserted = 0;
      for (let i = 0; i < payload.length; i += BATCH_SIZE) {
        const batch = payload.slice(i, i + BATCH_SIZE);
        const { error } = await supabase.from("transactions").insert(batch as any);
        if (error) throw error;
        inserted += batch.length;
      }
      toast.success(`${inserted} transações importadas`);
      qc.invalidateQueries({ queryKey: ["transactions", user.id] });
      setText("");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Falha ao importar");
    } finally { setSubmitting(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl border-border bg-card">
        <DialogHeader>
          <DialogTitle>Importar transações</DialogTitle>
          <DialogDescription>
            Carregue um arquivo <b>.csv</b> ou cole o conteúdo abaixo. Colunas: <code>date, description, amount, type, account, category, status</code>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
          <Button variant="outline" className="border-border" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-1.5 h-4 w-4" /> Selecionar arquivo
          </Button>
          <Button variant="ghost" onClick={downloadTemplate}>
            <Download className="mr-1.5 h-4 w-4" /> Baixar modelo
          </Button>
        </div>

        {accounts.length === 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Nenhuma conta cadastrada</AlertTitle>
            <AlertDescription>Crie ao menos uma conta antes de importar.</AlertDescription>
          </Alert>
        )}

        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={TEMPLATE}
          className="h-40 border-border bg-background font-mono text-xs"
        />

        {parsed.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge className="bg-success/15 text-success border-success/30">{valid.length} válidas</Badge>
              {withWarn.length > 0 && <Badge className="bg-warning/15 text-warning border-warning/30">{withWarn.length} com aviso</Badge>}
              {invalid.length > 0 && <Badge variant="destructive">{invalid.length} inválidas</Badge>}
            </div>
            <div className="max-h-56 overflow-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead className="bg-card-elevated/50 text-muted-foreground">
                  <tr>
                    <th className="px-2 py-1.5 text-left">Linha</th>
                    <th className="px-2 py-1.5 text-left">Data</th>
                    <th className="px-2 py-1.5 text-left">Descrição</th>
                    <th className="px-2 py-1.5 text-right">Valor</th>
                    <th className="px-2 py-1.5 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {parsed.map((r) => (
                    <tr key={r.line} className={r.errors.length ? "bg-destructive/5" : r.warnings.length ? "bg-warning/5" : ""}>
                      <td className="px-2 py-1.5 text-muted-foreground">{r.line}</td>
                      <td className="px-2 py-1.5">{r.raw.date}</td>
                      <td className="px-2 py-1.5">{r.raw.description}</td>
                      <td className="px-2 py-1.5 text-right font-mono-num">{r.raw.amount}</td>
                      <td className="px-2 py-1.5">
                        {r.errors.length ? <span className="text-destructive">{r.errors.join("; ")}</span>
                          : r.warnings.length ? <span className="text-warning">{r.warnings.join("; ")}</span>
                          : <span className="text-success">Pronta</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={submit}
            disabled={submitting || valid.length === 0 || accounts.length === 0}
            className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90"
          >
            <Upload className="mr-1.5 h-4 w-4" />
            Importar {valid.length > 0 ? `${valid.length} transações` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
