import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, PieChart, Wallet, Target, Settings, Bell, Search, Plus, LogOut, Tags, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useState, useMemo, useRef, useEffect } from "react";
import { useAccounts, useTransactions, useGoals, useProfile, formatBRL, computeAccountBalance } from "@/hooks/useFinance";
import { MobileTabBar } from "@/components/MobileTabBar";
import logo from "@/assets/logo.png";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/transacoes", label: "Transações", icon: ArrowLeftRight },
  { to: "/contas", label: "Contas", icon: Wallet },
  { to: "/categorias", label: "Categorias", icon: Tags },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/relatorios", label: "Relatórios", icon: PieChart },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2 py-1">
      <img src={logo} alt="FullBalance" className="h-10 w-10 object-contain" />
      <div className="leading-tight">
        <p className="font-extrabold text-foreground text-lg tracking-tight">FullBalance</p>
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Finance OS</p>
      </div>
    </div>
  );
}

function NavList({ onNavigate, currentPath }: { onNavigate?: () => void; currentPath: string }) {
  return (
    <nav className="mt-4 flex flex-col gap-1 lg:mt-8">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-smooth",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-soft"
                : "text-sidebar-foreground hover:bg-sidebar-accent/40 hover:text-foreground"
            )
          }
        >
          <item.icon className="h-4 w-4" />
          <span>{item.label}</span>
          {currentPath === item.to && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout({ children, title, subtitle, action }: { children: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const displayName = profile?.display_name ?? user?.user_metadata?.display_name ?? user?.email ?? "U";
  const initials = displayName.slice(0, 2).toUpperCase();
  const handleSignOut = async () => { await signOut(); navigate("/auth"); };

  const { data: accounts = [] } = useAccounts();
  const { data: transactions = [] } = useTransactions();
  const { data: goals = [] } = useGoals();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (searchRef.current && !searchRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return { accounts: [], transactions: [], goals: [] };
    return {
      accounts: accounts.filter((a) => a.name.toLowerCase().includes(term)).slice(0, 5),
      transactions: transactions.filter((t) => t.description.toLowerCase().includes(term)).slice(0, 5),
      goals: goals.filter((g) => g.name.toLowerCase().includes(term) || (g.category ?? "").toLowerCase().includes(term)).slice(0, 5),
    };
  }, [q, accounts, transactions, goals]);

  const totalResults = results.accounts.length + results.transactions.length + results.goals.length;
  const go = (path: string) => { setOpen(false); setQ(""); navigate(path); };
  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar - desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4 lg:flex">
        <Brand />
        <NavList currentPath={location.pathname} />
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/70 px-3 py-3 backdrop-blur-xl sm:gap-3 sm:px-4 lg:px-8">
          {/* Mobile menu */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-4">
              <Brand />
              <NavList currentPath={location.pathname} onNavigate={() => setMobileNavOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="lg:hidden flex-1 min-w-0 truncate"><span className="font-extrabold tracking-tight">FullBalance</span></div>
          <div ref={searchRef} className="relative ml-auto hidden md:block w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder="Buscar transações, contas, metas…"
              type="search"
              name="fb-global-search"
              autoComplete="off"
              className="h-10 border-border bg-card pl-9"
            />
            {open && q.trim() && (
              <div className="absolute left-0 right-0 top-12 z-50 max-h-96 overflow-y-auto rounded-xl border border-border bg-card shadow-card">
                {totalResults === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">Nenhum resultado para "{q}"</p>
                ) : (
                  <div className="py-2">
                    {results.accounts.length > 0 && (
                      <div>
                        <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">Contas</p>
                        {results.accounts.map((a) => (
                          <button key={a.id} onClick={() => go("/contas")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-card-elevated/60">
                            <Wallet className="h-4 w-4 text-muted-foreground" />
                            <span className="flex-1 truncate">{a.name}</span>
                            <span className="font-mono-num text-xs text-muted-foreground">{formatBRL(computeAccountBalance(a, transactions))}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.transactions.length > 0 && (
                      <div>
                        <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">Transações</p>
                        {results.transactions.map((t) => (
                          <button key={t.id} onClick={() => go("/transacoes")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-card-elevated/60">
                            <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
                            <span className="flex-1 truncate">{t.description}</span>
                            <span className={`font-mono-num text-xs ${t.type === "income" ? "text-success" : "text-destructive"}`}>{formatBRL(Number(t.amount))}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.goals.length > 0 && (
                      <div>
                        <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">Metas</p>
                        {results.goals.map((g) => (
                          <button key={g.id} onClick={() => go("/metas")} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-card-elevated/60">
                            <Target className="h-4 w-4 text-muted-foreground" />
                            <span className="flex-1 truncate">{g.name}</span>
                            <span className="font-mono-num text-xs text-muted-foreground">{formatBRL(Number(g.current))} / {formatBRL(Number(g.target))}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <Button variant="ghost" size="icon" className="relative md:ml-0 shrink-0">
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
          </Button>
          <div className="flex items-center gap-2 rounded-full border border-border bg-card pr-2 pl-1 shrink-0">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">{initials}</div>
            <span className="hidden text-sm font-medium sm:block max-w-[140px] truncate">{displayName}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleSignOut} aria-label="Sair"><LogOut className="h-3.5 w-3.5" /></Button>
          </div>
        </header>

        {/* Page header */}
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-6 sm:pt-8 lg:px-8">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl md:text-4xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {action ?? (
              <Button className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
                <Plus className="mr-1.5 h-4 w-4" /> Nova Transação
              </Button>
            )}
          </div>
        </div>

        <main className="flex-1 px-4 py-6 lg:px-8">
          <div className="animate-fade-up">{children}</div>
        </main>

        <footer className="border-t border-border px-4 py-4 pb-28 lg:px-8 lg:pb-4">
          <p className="text-xs text-muted-foreground">FullBalance © 2026 — feito para quem leva o dinheiro a sério.</p>
        </footer>
      </div>

      <MobileTabBar />
    </div>
  );
}
