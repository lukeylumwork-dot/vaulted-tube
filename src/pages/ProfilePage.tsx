import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

const MAX_NAME_LENGTH = 40;

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export default function ProfilePage() {
  const { user } = useAuth();
  const { videos, performers, tags, collections, loading } = useCatalog();
  const counts = [
    { label: "Videos", count: videos.length, to: "/videos" },
    { label: "Performers", count: performers.length, to: "/performers" },
    { label: "Categories", count: tags.length, to: "/tags" },
    { label: "Collections", count: collections.length, to: "/collections" },
  ];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-xl font-semibold tracking-tight">My profile</h1>
      <p className="mb-4 truncate text-xs text-muted-foreground">{user?.email}</p>

      <ul className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {counts.map(({ label, count, to }) => (
          <li key={label}>
            <Link to={to} className="block rounded-lg border bg-card p-3 transition-colors hover:border-input">
              <span className="block text-lg font-semibold tabular-nums">{loading ? "–" : count}</span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <NameForm />
      <PasswordForm email={user?.email} />
    </div>
  );
}

function NameForm() {
  const { displayName, saveDisplayName } = useSettings();
  const { toast } = useToast();
  const [name, setName] = useState(displayName);
  const [isSaving, setIsSaving] = useState(false);

  // The stored name can arrive after the page has opened.
  useEffect(() => setName(displayName), [displayName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveDisplayName(name.trim());
      setName(name.trim());
      toast({ title: "Name saved" });
    } catch (error) {
      toast({ title: "Could not save your name", description: errorText(error, "Check your connection, then try again."), variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="mb-4 rounded-lg border bg-card p-4">
      <label htmlFor="display-name" className="mb-1 block font-medium">Name</label>
      <div className="flex gap-2">
        <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_NAME_LENGTH} autoComplete="nickname" aria-describedby="display-name-hint" className="h-11 bg-secondary" />
        <Button type="submit" className="h-11" disabled={isSaving || name.trim() === displayName}>{isSaving ? "Saving..." : "Save"}</Button>
      </div>
      <p id="display-name-hint" className="mt-1 text-xs text-muted-foreground">Shown at the top right of every page.</p>
    </form>
  );
}

function PasswordForm({ email }: { email?: string }) {
  const { updatePassword } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return;
    setIsSaving(true);
    try {
      await updatePassword(password);
      setPassword("");
      toast({ title: "Password changed", description: "Use it with your email next time you sign in." });
    } catch (error) {
      toast({ title: "Could not change password", description: errorText(error, "Unable to save your password."), variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-lg border bg-card p-4">
      {/* Lets password managers save the new password against the right account. */}
      <input type="email" name="email" autoComplete="username" value={email ?? ""} readOnly hidden />
      <label htmlFor="new-password" className="mb-1 block font-medium">New password</label>
      <div className="flex gap-2">
        <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-describedby="new-password-hint" className="h-11 bg-secondary" />
        <Button type="submit" className="h-11" disabled={isSaving || password.length < MIN_PASSWORD_LENGTH}>{isSaving ? "Saving..." : "Change"}</Button>
      </div>
      <p id="new-password-hint" className="mt-1 text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
    </form>
  );
}
