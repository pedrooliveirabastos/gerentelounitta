import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Lounitta · Gestão da confeitaria" },
    { name: "description", content: "Gestão de encomendas e recebimentos da confeitaria Lounitta." },
    { property: "og:title", content: "Lounitta · Gestão da confeitaria" },
    { property: "og:description", content: "Gestão de encomendas e recebimentos da confeitaria Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    navigate({ to: user ? "/dashboard" : "/login", replace: true });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <p className="label-mono">Patisserie</p>
        <h1 className="font-display text-5xl mt-2">Lounitta</h1>
        <div className="mt-4 mx-auto h-px w-12 bg-accent" />
        <p className="mt-6 text-muted-foreground font-serif italic">carregando…</p>
      </div>
    </div>
  );
}
