import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Package, Calendar, Users, Wallet, LogOut, User, CheckSquare, Truck, Menu, Cookie } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { usePedidos } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { gerarTarefas, diffDias, tarefaFeita, type StatusTarefa } from "@/lib/todo";
import { useEffect, useState, type ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const nav = [
  { to: "/dashboard", label: "Resumo", icon: LayoutDashboard },
  { to: "/pedidos", label: "Pedidos", icon: Package },
  { to: "/calendario", label: "Calendário", icon: Calendar },
  { to: "/entregas", label: "Entregas", icon: Truck },
  { to: "/todo", label: "To Do", icon: CheckSquare },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/produtos", label: "Produtos", icon: Cookie },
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
      const todas: ({ tarefa_id: string } & StatusTarefa)[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("pedido_tarefas_status")
          .select("tarefa_id, feito, feito_em")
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
  const statusMap = new Map(status.map((s) => [s.tarefa_id, s]));
  const autoCount = tarefas.filter((t) => {
    const d = diffDias(t.data);
    return (d < 0 || d === 0) && !tarefaFeita(t, statusMap);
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate({ to: "/login" });
  };

  const isActive = (to: string) => location.pathname === to || location.pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden md:flex sticky top-0 h-screen self-start w-64 shrink-0 flex-col border-r border-border bg-sidebar">
        <div className="px-6 py-8">
          <p className="label-mono">Patisserie</p>
          <h1 className="font-display text-3xl tracking-tight mt-1">Lounitta</h1>
          <div className="mt-2 h-px w-12 bg-accent" />
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 space-y-0.5" aria-label="Navegação principal">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = isActive(to);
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
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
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
            <User className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Perfil</span>
          </Link>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors font-serif text-base"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar and collapsible navigation */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Abrir menu"
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[88vw] max-w-80 flex-col gap-0 p-0">
              <SheetHeader className="border-b border-border px-6 py-7 text-left">
                <p className="label-mono">Patisserie</p>
                <SheetTitle className="font-display text-3xl font-medium tracking-tight">Lounitta</SheetTitle>
                <SheetDescription className="sr-only">Menu de navegação</SheetDescription>
                <div className="h-px w-12 bg-accent" />
              </SheetHeader>

              <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Navegação principal móvel">
                {nav.map(({ to, label, icon: Icon }) => {
                  const active = isActive(to);
                  const showBadge = to === "/todo" && todoBadge > 0;
                  return (
                    <Link
                      key={to}
                      to={to}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-md px-4 py-3 font-serif text-lg transition-colors",
                        active
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                      )}
                    >
                      <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {showBadge && (
                        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-destructive px-1.5 font-mono text-[0.65rem] text-destructive-foreground">
                          {todoBadge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="space-y-1 border-t border-border p-4">
                <Link
                  to="/perfil"
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-md px-4 py-3 font-serif text-lg transition-colors",
                    location.pathname === "/perfil"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                  )}
                >
                  <User className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <span>Perfil</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-12 w-full items-center gap-3 rounded-md px-4 py-3 font-serif text-lg text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                >
                  <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <span>Sair</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="min-w-0">
            <p className="label-mono text-[0.6rem]">Patisserie</p>
            <h1 className="truncate font-display text-xl leading-none">Lounitta</h1>
          </div>
        </div>
      </div>

      {/* Main */}
      <main className="min-w-0 flex-1 pt-[4.5rem] md:pt-0">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 md:px-10 md:py-12">
          {children}
        </div>
      </main>
    </div>
  );
}
