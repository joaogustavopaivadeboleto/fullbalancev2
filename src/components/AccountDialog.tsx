import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: any;
  onSave: (acc: any) => Promise<void> | void;
}

const colorOptions = [
  { label: "Violeta", value: "from-violet-500 to-fuchsia-500" },
  { label: "Laranja", value: "from-orange-500 to-amber-500" },
  { label: "Grafite", value: "from-zinc-700 to-zinc-900" },
  { label: "Esmeralda", value: "from-emerald-500 to-teal-500" },
  { label: "Lima", value: "from-lime-500 to-green-500" },
  { label: "Rosa", value: "from-pink-500 to-rose-500" },
  { label: "Azul", value: "from-sky-500 to-indigo-500" },
];

export const AccountDialog = ({ open, onOpenChange, initial, onSave }: Props) => {
  const isEdit = !!initial;
  const [name, setName] = useState("");
  const [type, setType] = useState("checking");
  const [balance, setBalance] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(colorOptions[0].value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (initial) {
        setName(initial.name); setType(initial.type); setBalance(String(initial.balance));
        setDescription(initial.description || ""); setColor(initial.color);
      } else {
        setName(""); setType("checking"); setBalance(""); setDescription(""); setColor(colorOptions[0].value);
      }
    }
  }, [open, initial]);

  const handleSave = async () => {
    if (!name || balance === "") return;
    setSaving(true);
    try {
      await onSave(initial
        ? { id: initial.id, name, type, balance: Number(balance), description, color }
        : { name, type, balance: Number(balance), description, color });
      onOpenChange(false);
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] border-border bg-card">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar conta" : "Nova conta"}</DialogTitle>
          <DialogDescription>Cadastre manualmente uma conta, cartão ou carteira.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Conta Corrente" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Tipo</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="checking">Conta Corrente</SelectItem>
                  <SelectItem value="savings">Poupança</SelectItem>
                  <SelectItem value="credit">Cartão de Crédito</SelectItem>
                  <SelectItem value="investment">Investimento</SelectItem>
                  <SelectItem value="cash">Dinheiro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Saldo inicial (R$)</Label>
              <Input type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0,00" className="font-mono-num" />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Descrição</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Movimentações do dia a dia" />
          </div>

          <div className="grid gap-2">
            <Label>Cor do cartão</Label>
            <div className="grid grid-cols-7 gap-2">
              {colorOptions.map((c) => (
                <button key={c.value} type="button" onClick={() => setColor(c.value)} title={c.label}
                  className={`h-9 rounded-md bg-gradient-to-br ${c.value} ring-offset-2 ring-offset-background transition ${color === c.value ? "ring-2 ring-primary" : ""}`} />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
            {isEdit ? "Salvar alterações" : "Criar conta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
