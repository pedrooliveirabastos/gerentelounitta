import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/perfil")({
  head: () => ({ meta: [
    { title: "Perfil · Lounitta" },
    { name: "description", content: "Conta e acesso ao sistema da Lounitta." },
    { property: "og:title", content: "Perfil · Lounitta" },
    { property: "og:description", content: "Conta e acesso ao sistema da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user } = useAuth();
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha.length < 8) {
      toast.error("A senha deve ter ao menos 8 caracteres");
      return;
    }
    if (senha !== confirmar) {
      toast.error("As senhas não coincidem");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSenha(""); setConfirmar("");
    toast.success("Senha atualizada");
  };

  return (
    <div className="space-y-8 max-w-xl">
      <header>
        <p className="label-mono">Conta</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Perfil</h1>
        <p className="mt-3 font-serif text-lg italic text-muted-foreground">
          Suas credenciais de acesso.
        </p>
      </header>

      <section className="surface-card p-6 space-y-2">
        <p className="label-mono">E-mail</p>
        <p className="font-display text-xl">{user?.email}</p>
      </section>

      <section className="surface-card p-6">
        <h2 className="font-display text-2xl mb-1">Alterar senha</h2>
        <p className="font-serif text-sm text-muted-foreground italic mb-5">
          Mínimo 8 caracteres.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="label-mono">Nova senha</Label>
            <Input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="mt-1.5"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </div>
          <div>
            <Label className="label-mono">Confirmar nova senha</Label>
            <Input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className="mt-1.5"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading ? "Salvando…" : "Atualizar senha"}
          </Button>
        </form>
      </section>
    </div>
  );
}
