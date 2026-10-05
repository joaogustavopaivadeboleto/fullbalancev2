import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { supabaseConfigured } from "@/integrations/supabase/client";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import Transacoes from "./pages/Transacoes.tsx";
import Contas from "./pages/Contas.tsx";
import Categorias from "./pages/Categorias.tsx";
import Metas from "./pages/Metas.tsx";
import Relatorios from "./pages/Relatorios.tsx";
import Configuracoes from "./pages/Configuracoes.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const P = ({ children }: { children: React.ReactNode }) => <ProtectedRoute>{children}</ProtectedRoute>;

const ConfigurationPending = () => (
  <main className="grid min-h-screen place-items-center bg-background p-6 text-foreground">
    <div className="max-w-md rounded-xl border border-border bg-card p-8 text-center">
      <h1 className="text-2xl font-bold">FullBalance V2</h1>
      <p className="mt-4 text-muted-foreground">Configuração do banco de dados pendente. O acesso será liberado após a conexão segura do novo projeto.</p>
    </div>
  </main>
);

const App = () => (
  !supabaseConfigured ? <ConfigurationPending /> :
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<P><Index /></P>} />
            <Route path="/transacoes" element={<P><Transacoes /></P>} />
            <Route path="/contas" element={<P><Contas /></P>} />
            <Route path="/categorias" element={<P><Categorias /></P>} />
            <Route path="/metas" element={<P><Metas /></P>} />
            <Route path="/relatorios" element={<P><Relatorios /></P>} />
            <Route path="/configuracoes" element={<P><Configuracoes /></P>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
