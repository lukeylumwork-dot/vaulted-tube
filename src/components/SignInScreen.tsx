import { useState } from "react";
import { Film } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function SignInScreen() {
  const { signInWithMagicLink } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await signInWithMagicLink(email.trim());
      toast({ title: "Magic link sent", description: "Check your email to finish signing in." });
      setEmail("");
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unable to send magic link.";
      toast({ title: "Sign in failed", description, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-xs space-y-4 text-center">
        <Film className="h-8 w-8 text-primary mx-auto" />
        <div>
          <h1 className="text-lg font-semibold text-foreground">MediaVault</h1>
          <p className="text-sm text-muted-foreground">This vault is private. Sign in to continue.</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-2">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email for magic link"
            aria-label="Email"
            autoComplete="email"
            type="email"
            className="bg-secondary border-border"
          />
          <Button className="w-full" disabled={busy || !email.trim()} type="submit">Login</Button>
        </form>
      </div>
    </main>
  );
}
