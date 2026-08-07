import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

<img
  src="/logo.png"
  alt="HL Gadgets Logo"
  className="size-16 rounded-full object-cover mx-auto mb-2"
/>
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin Login | HL Gadgets Installment System" },
      {
        name: "description",
        content:
          "Secure admin sign in for the HL Gadgets loan, gadget installment and payment management system.",
      },
      { property: "og:title", content: "Admin Login | HL Gadgets Installment System" },
      {
        property: "og:description",
        content: "Secure admin sign in for the HL Gadgets installment management system.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        navigate({ to: "/dashboard", replace: true });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          toast.success("Check your email to confirm your admin account.");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-10 font-sans">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-col items-center text-center">
          <img
  src="/logo.png"
  alt="HL Gadgets Logo"
  className="size-20 rounded-full object-cover mx-auto mb-4"
/>
          <h1 className="mt-3 text-xl font-bold">Admin {mode === "login" ? "Login" : "Sign up"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Loan, gadget installment &amp; payment management
          </p>
        </div>

        {sent ? (
          <p className="mt-6 rounded-lg bg-muted/60 p-3 text-center text-sm text-muted-foreground">
            We sent a confirmation link to <b>{email}</b>. Confirm it, then sign in.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hlgadgets.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" disabled={busy}>
              {busy ? "Please wait…" : mode === "login" ? "Login" : "Create admin account"}
            </Button>
          </form>
        )}


        <button
          className="mt-4 w-full text-center text-sm text-muted-foreground underline"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setSent(false);
            setError(null);
          }}
        >
          {mode === "login" ? "No account yet? Create one" : "Already registered? Login"}
        </button>
      </div>
    </main>
  );
}
