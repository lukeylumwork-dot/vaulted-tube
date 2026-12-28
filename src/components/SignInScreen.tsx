import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import Boulevard, { Street } from "@/components/art/Boulevard";
import Wordmark from "@/components/art/Wordmark";

const MIN_PASSWORD_LENGTH = 8;

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

function SignInFrame({ message, children }: { message: string; children: React.ReactNode }) {
  return (
    <main className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center gap-6 px-4 pb-24">
      <Boulevard />
      <Street />
      <h1 className="relative">
        <Wordmark sticker className="w-[min(82vw,440px)] -rotate-3 drop-shadow-md" />
      </h1>
      <div className="sticker relative w-full max-w-sm space-y-4 rounded-lg bg-white p-5">
        <p className="text-foreground">{message}</p>
        {children}
      </div>
    </main>
  );
}

export default function SignInScreen() {
  const { signInWithPassword, sendPasswordLink } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  // An expired or used email link comes back with an error in the address.
  const [linkFailed] = useState(() => new URLSearchParams(window.location.hash.slice(1)).has("error"));

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      await signInWithPassword(email.trim(), password);
    } catch (error) {
      toast({ title: "Sign in failed", description: errorText(error, "Unable to sign in."), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordLink = async () => {
    if (!email.trim()) {
      toast({ title: "Enter your email first", description: "Then press \"Set or reset password\" again.", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      await sendPasswordLink(email.trim());
      toast({ title: "Check your email", description: "If this email has an account, a link to set your password is on its way." });
    } catch (error) {
      toast({ title: "Could not send the link", description: errorText(error, "Unable to send the link."), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SignInFrame message="This vault is private. Sign in to continue.">
      {linkFailed && (
        <p role="alert" className="text-sm font-bold text-destructive">That link has expired or was already used. Ask for a new one below.</p>
      )}
      <form onSubmit={handleLogin} className="space-y-3">
        <div>
          <label htmlFor="sign-in-email" className="mb-1 block text-sm font-bold text-foreground">Email</label>
          <Input
            id="sign-in-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            type="email"
            className="h-11 bg-secondary"
          />
        </div>
        <div>
          <label htmlFor="sign-in-password" className="mb-1 block text-sm font-bold text-foreground">Password</label>
          <Input
            id="sign-in-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            type="password"
            className="h-11 bg-secondary"
          />
        </div>
        <Button className="h-11 w-full text-base" disabled={busy || !email.trim() || !password} type="submit">Login</Button>
        <Button className="w-full" variant="ghost" disabled={busy} type="button" onClick={() => void handlePasswordLink()}>Set or reset password</Button>
      </form>
    </SignInFrame>
  );
}

/** Shown after opening the "set or reset password" link from the email. */
export function NewPasswordScreen({ email }: { email?: string }) {
  const { updatePassword } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return;
    setBusy(true);
    try {
      await updatePassword(password);
      toast({ title: "Password saved", description: "Use it with your email next time you sign in." });
    } catch (error) {
      toast({ title: "Could not save password", description: errorText(error, "Unable to save your password."), variant: "destructive" });
      setBusy(false);
    }
  };

  return (
    <SignInFrame message="Choose a password for your vault.">
      <form onSubmit={handleSave} className="space-y-3">
        {/* Lets password managers save the new password against the right account. */}
        <input type="email" name="email" autoComplete="username" value={email ?? ""} readOnly hidden />
        <div>
          <label htmlFor="new-password" className="mb-1 block text-sm font-bold text-foreground">New password</label>
          <Input
            id="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            aria-describedby="new-password-hint"
            type="password"
            className="h-11 bg-secondary"
          />
          <p id="new-password-hint" className="mt-1 text-sm text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </div>
        <Button className="h-11 w-full text-base" disabled={busy || password.length < MIN_PASSWORD_LENGTH} type="submit">Save password</Button>
      </form>
    </SignInFrame>
  );
}
