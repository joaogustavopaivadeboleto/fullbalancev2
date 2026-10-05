import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, PieChart, Tags, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { TransactionDialog } from "@/components/TransactionDialog";
import { useMutate } from "@/hooks/useFinance";
import { toast } from "sonner";

const left = [
  { to: "/", label: "Início", icon: LayoutDashboard, end: true },
  { to: "/transacoes", label: "Transações", icon: ArrowLeftRight },
];
const right = [
  { to: "/relatorios", label: "Relatórios", icon: PieChart },
  { to: "/categorias", label: "Categorias", icon: Tags },
];

function Tab({ to, label, icon: Icon, end }: { to: string; label: string; icon: any; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition-smooth",
          isActive ? "text-primary" : "text-muted-foreground",
        )
      }
    >
      <Icon className="h-5 w-5" />
      <span className="truncate leading-none">{label}</span>
    </NavLink>
  );
}

export function MobileTabBar() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const { upsert } = useMutate("transactions");
  const { upsert: upsertRec } = useMutate("recurring_transactions");

  const handleSave = async (tx: any) => {
    try { await upsert.mutateAsync(tx); toast.success("Transação criada"); }
    catch (e: any) { toast.error(e.message); }
  };
  const handleSaveRecurring = async (series: any) => {
    try { await upsertRec.mutateAsync(series); toast.success("Série recorrente criada"); }
    catch (e: any) { toast.error(e.message); }
  };

  return (
    <>
      <nav
        aria-label="Atalhos rápidos"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative mx-auto flex max-w-lg items-stretch gap-1 px-2 py-1.5">
          {left.map((i) => <Tab key={i.to} {...i} />)}
          <div className="flex w-16 shrink-0 items-start justify-center">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Nova transação"
              className="-mt-7 grid h-14 w-14 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow ring-4 ring-background transition-smooth active:scale-95"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>
          {right.map((i) => <Tab key={i.to} {...i} />)}
        </div>
        <span className="sr-only">{location.pathname}</span>
      </nav>

      <TransactionDialog open={open} onOpenChange={setOpen} onSave={handleSave} onSaveRecurring={handleSaveRecurring} />
    </>
  );
}
