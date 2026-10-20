import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [
    { title: "Entrar · Lounitta" },
    { name: "description", content: "Acesse o painel de gestão da confeitaria Lounitta." },
    { property: "og:title", content: "Entrar · Lounitta" },
    { property: "og:description", content: "Acesse o painel de gestão da confeitaria Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard", replace: true });
  }, [user, loading, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (error) {
      toast.error("Não foi possível entrar", { description: error });
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden md:flex flex-col justify-between p-12 bg-secondary">
        <div>
          <p className="label-mono">DS · 01 · Pâtisserie Silence</p>
          <h1 className="mt-4 font-display text-6xl leading-[1.05] tracking-tight">
            Lounitta
          </h1>
          <div className="mt-6 h-px w-16 bg-accent" />
          <p className="mt-6 max-w-sm font-serif text-xl italic text-muted-foreground">
            “sweetness as silence — craft as devotion.”
          </p>
        </div>
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
          Confeitaria Artesanal · MMXXVI
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-8 md:p-12 bg-background">
        <div className="w-full max-w-sm">
          <div className="md:hidden mb-10 text-center">
            <p className="label-mono">Patisserie</p>
            <h2 className="font-display text-4xl mt-2">Lounitta</h2>
            <div className="mt-3 mx-auto h-px w-12 bg-accent" />
          </div>

          <p className="label-mono">Acesso restrito</p>
          <h2 className="font-display text-3xl mt-2">Entrar</h2>
          <p className="mt-3 font-serif text-lg text-muted-foreground">
            Use suas credenciais para acessar o painel.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="label-mono">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-card font-serif text-base h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="label-mono">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-card font-serif text-base h-11"
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 font-mono uppercase tracking-[0.18em] text-xs"
            >
              {submitting ? "Entrando…" : "Entrar"}
            </Button>
          </form>

          <p className="mt-8 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
            Cadastro indisponível · acesso por convite
          </p>
        </div>
      </div>
    </div>
  );
}
