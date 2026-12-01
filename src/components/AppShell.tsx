import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Package, Calendar, Users, Wallet, LogOut, User, CheckSquare, Truck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { usePedidos } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { gerarTarefas, diffDias, todayISO } from "@/lib/todo";
import type { ReactNode } from "react";

const nav = [
  { to: "/dashboard", label: "Resumo", icon: LayoutDashboard },
  { to: "/pedidos", label: "Pedidos", icon: Package },
  { to: "/calendario", label: "Calendário", icon: Calendar },
  { to: "/entregas", label: "Entregas", icon: Truck },
  { to: "/todo", label: "To Do", icon: CheckSquare },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/financas", label: "Finanças", icon: Wallet },
] as const;

function useTodoBadge() {
  const { user } = useAuth();
  const { data: pedidos = [] } = usePedidos();
  const { data: status = [] } = useQuery({
    queryKey: ["pedido_tarefas_status", "badge", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const pageSize = 1000;
      const todas: { tarefa_id: string; feito: boolean }[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("pedido_tarefas_status")
          .select("tarefa_id, feito")
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        const lote = data ?? [];
        todas.push(...lote);
        if (lote.length < pageSize) break;
      }
      return todas;
    },
  });
  const { data: manuais = [] } = useQuery({
    queryKey: ["tarefas_manuais", "badge", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tarefas_manuais")
        .select("id, data, feito");
      if (error) throw error;
      return data ?? [];
    },
  });
  const tarefas = gerarTarefas(pedidos);
  const feitos = new Set(status.filter((s: any) => s.feito).map((s: any) => s.tarefa_id));
  const autoCount = tarefas.filter((t) => {
    const d = diffDias(t.data);
    return (d < 0 || d === 0) && !feitos.has(t.id);
  }).length;
  const manCount = (manuais as any[]).filter((m) => {
    const d = diffDias(m.data);
    return (d < 0 || d === 0) && !m.feito;
  }).length;
  return autoCount + manCount;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const todoBadge = useTodoBadge();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar">
        <div className="px-6 py-8">
          <p className="label-mono">Patisserie</p>
          <h1 className="font-display text-3xl tracking-tight mt-1">Lounitta</h1>
          <div className="mt-2 h-px w-12 bg-accent" />
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + "/");
            const showBadge = to === "/todo" && todoBadge > 0;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                  "font-serif text-base",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                <span className="flex-1">{label}</span>
                {showBadge && (
                  <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[0.65rem] font-mono">
                    {todoBadge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-0.5">
          <Link
            to="/perfil"
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors font-serif text-base",
              location.pathname === "/perfil"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
            )}
          >
            <User className="h-4 w-4" strokeWidth={1.5} />
            <span>Perfil</span>
          </Link>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors font-serif text-base"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="label-mono text-[0.6rem]">Patisserie</p>
            <h1 className="font-display text-xl leading-none">Lounitta</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/perfil" aria-label="Perfil" className="text-muted-foreground">
              <User className="h-5 w-5" strokeWidth={1.5} />
            </Link>
            <button onClick={handleSignOut} aria-label="Sair" className="text-muted-foreground">
              <LogOut className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Main */}
      <main className="flex-1 md:ml-0 pt-16 md:pt-0 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-6 md:px-10 py-8 md:py-12">
          {children}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="grid grid-cols-7">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + "/");
            const showBadge = to === "/todo" && todoBadge > 0;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2.5 text-[0.65rem] font-mono uppercase tracking-wider",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                <span>{label}</span>
                {showBadge && (
                  <span className="absolute top-1 right-3 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[0.55rem]">
                    {todoBadge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
