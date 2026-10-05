import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Bell, Lock, Palette, User, Shield, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const sections = [
  { icon: User, title: "Perfil", desc: "Suas informações pessoais" },
  { icon: Bell, title: "Notificações", desc: "Alertas e lembretes" },
  { icon: Lock, title: "Segurança", desc: "Senha e sessões" },
  { icon: Palette, title: "Aparência", desc: "Tema e idioma" },
  { icon: Shield, title: "Privacidade", desc: "Dados e LGPD" },
];

const PREFS_KEY = "fb_prefs";
const defaultPrefs = {
  alertsBudget: true,
  weeklyEmail: true,
  aiInsights: true,
  discreetMode: false,
  theme: "dark" as "dark" | "light",
};

const applyPrefs = (prefs: typeof defaultPrefs) => {
  document.documentElement.classList.toggle("light", prefs.theme === "light");
  document.documentElement.classList.toggle("discreet", !!prefs.discreetMode);
};

const Configuracoes = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [profile, setProfile] = useState({ display_name: "", avatar_url: "" });
  const [loading, setLoading] = useState(false);
  const [pwd, setPwd] = useState({ next: "", confirm: "" });
  const [prefs, setPrefs] = useState(defaultPrefs);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name, avatar_url").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile({ display_name: data.display_name ?? "", avatar_url: data.avatar_url ?? "" });
    });
    const saved = localStorage.getItem(PREFS_KEY);
    const merged = saved ? { ...defaultPrefs, ...JSON.parse(saved) } : defaultPrefs;
    setPrefs(merged);
    applyPrefs(merged);
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("profiles").update({ display_name: profile.display_name, avatar_url: profile.avatar_url }).eq("user_id", user.id);
    setLoading(false);
    if (error) toast.error(error.message); else toast.success("Perfil atualizado");
  };

  const savePassword = async () => {
    if (!pwd.next || pwd.next !== pwd.confirm) { toast.error("Senhas não coincidem"); return; }
    const { error } = await supabase.auth.updateUser({ password: pwd.next });
    if (error) toast.error(error.message); else { toast.success("Senha atualizada"); setPwd({ next: "", confirm: "" }); }
  };

  const updatePref = <K extends keyof typeof prefs>(key: K, value: typeof prefs[K]) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    applyPrefs(next);
    toast.success("Preferência salva");
  };

  const handleSignOut = async () => { await signOut(); navigate("/auth"); };

  const initials = (profile.display_name || user?.email || "U").slice(0, 2).toUpperCase();

  return (
    <AppLayout title="Configurações" subtitle="Personalize sua experiência no FullBalance">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav className="space-y-1">
          {sections.map((s, i) => (
            <button
              key={s.title}
              onClick={() => setActive(i)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-smooth ${i === active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-card-elevated"}`}
            >
              <s.icon className="h-4 w-4" />
              <div>
                <p className="font-medium">{s.title}</p>
                <p className="text-[10px] opacity-70">{s.desc}</p>
              </div>
            </button>
          ))}
          <Button variant="ghost" className="mt-4 w-full justify-start text-destructive hover:text-destructive" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" /> Sair da conta
          </Button>
        </nav>

        <div className="space-y-6">
          {active === 0 && (
            <div className="rounded-2xl border border-border bg-gradient-card p-6 shadow-card">
              <h3 className="text-lg font-bold">Perfil</h3>
              <p className="text-sm text-muted-foreground">Atualize seus dados pessoais</p>
              <div className="mt-6 flex items-center gap-4">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-gradient-primary text-2xl font-extrabold text-primary-foreground shadow-glow">
                  {profile.avatar_url ? <img src={profile.avatar_url} alt="avatar" className="h-full w-full object-cover" /> : initials}
                </div>
                <div className="flex-1">
                  <Label className="text-xs">URL do avatar</Label>
                  <Input value={profile.avatar_url} onChange={(e) => setProfile({ ...profile, avatar_url: e.target.value })} placeholder="https://..." className="mt-1.5 border-border bg-background" />
                </div>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="name" className="text-xs">Nome completo</Label>
                  <Input id="name" value={profile.display_name} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} className="mt-1.5 border-border bg-background" />
                </div>
                <div>
                  <Label htmlFor="email" className="text-xs">E-mail</Label>
                  <Input id="email" type="email" value={user?.email ?? ""} disabled className="mt-1.5 border-border bg-background opacity-70" />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <Button onClick={saveProfile} disabled={loading} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">Salvar alterações</Button>
              </div>
            </div>
          )}

          {active === 1 && (
            <div className="rounded-2xl border border-border bg-gradient-card p-6 shadow-card">
              <h3 className="text-lg font-bold">Notificações</h3>
              <p className="text-sm text-muted-foreground">Como o FullBalance fala com você</p>
              <div className="mt-6 divide-y divide-border">
                {[
                  { k: "alertsBudget" as const, title: "Alertas de gastos altos", desc: "Receba quando ultrapassar 80% do orçamento" },
                  { k: "weeklyEmail" as const, title: "Resumo semanal por e-mail", desc: "Toda segunda-feira pela manhã" },
                ].map((p) => (
                  <div key={p.k} className="flex items-center justify-between py-4">
                    <div>
                      <p className="text-sm font-medium">{p.title}</p>
                      <p className="text-xs text-muted-foreground">{p.desc}</p>
                    </div>
                    <Switch checked={prefs[p.k]} onCheckedChange={(v) => updatePref(p.k, v)} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === 2 && (
            <div className="rounded-2xl border border-border bg-gradient-card p-6 shadow-card">
              <h3 className="text-lg font-bold">Segurança</h3>
              <p className="text-sm text-muted-foreground">Alterar sua senha de acesso</p>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs">Nova senha</Label>
                  <Input type="password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} className="mt-1.5 border-border bg-background" />
                </div>
                <div>
                  <Label className="text-xs">Confirmar senha</Label>
                  <Input type="password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} className="mt-1.5 border-border bg-background" />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <Button onClick={savePassword} className="bg-gradient-primary text-primary-foreground hover:opacity-90">Atualizar senha</Button>
              </div>
            </div>
          )}

          {active === 3 && (
            <div className="rounded-2xl border border-border bg-gradient-card p-6 shadow-card">
              <h3 className="text-lg font-bold">Aparência</h3>
              <p className="text-sm text-muted-foreground">Comportamento visual da interface</p>
              <div className="mt-6 divide-y divide-border">
                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">Modo discreto</p>
                    <p className="text-xs text-muted-foreground">Oculta valores na tela inicial</p>
                  </div>
                  <Switch checked={prefs.discreetMode} onCheckedChange={(v) => updatePref("discreetMode", v)} />
                </div>
                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">Modo claro</p>
                    <p className="text-xs text-muted-foreground">Alterna entre tema escuro e claro</p>
                  </div>
                  <Switch checked={prefs.theme === "light"} onCheckedChange={(v) => updatePref("theme", v ? "light" : "dark")} />
                </div>
              </div>
            </div>
          )}

          {active === 4 && (
            <div className="rounded-2xl border border-border bg-gradient-card p-6 shadow-card">
              <h3 className="text-lg font-bold">Privacidade</h3>
              <p className="text-sm text-muted-foreground">Seus dados são seus</p>
              <p className="mt-4 text-sm text-muted-foreground">Em conformidade com a LGPD. Você pode solicitar exportação ou exclusão dos seus dados a qualquer momento.</p>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" className="border-border">Exportar dados</Button>
                <Button variant="ghost" className="text-destructive hover:text-destructive">Excluir conta</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default Configuracoes;
