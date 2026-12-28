import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import Boulevard, { Street } from "@/components/art/Boulevard";
import Wordmark from "@/components/art/Wordmark";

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
    <main className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center gap-6 px-4 pb-24">
      <Boulevard />
      <Street />
      <h1 className="relative">
        <Wordmark sticker className="w-[min(82vw,440px)] -rotate-3 drop-shadow-md" />
      </h1>
      <div className="sticker relative w-full max-w-sm space-y-4 rounded-lg bg-white p-5">
        <p className="text-foreground">This vault is private. Sign in to continue.</p>
        <form onSubmit={handleLogin} className="space-y-2">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email for magic link"
            aria-label="Email"
            autoComplete="email"
            type="email"
            className="h-11 bg-secondary"
          />
          <Button className="h-11 w-full text-base" disabled={busy || !email.trim()} type="submit">Login</Button>
        </form>
      </div>
    </main>
  );
}
