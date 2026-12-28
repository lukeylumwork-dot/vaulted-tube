import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import SignInScreen, { NewPasswordScreen } from "@/components/SignInScreen";
import { Button } from "@/components/ui/button";
import Wordmark from "@/components/art/Wordmark";

const fetchIsVaultOwner = async () => {
  const { data, error } = await supabase.rpc("is_vault_owner");
  if (error) throw error;
  return data;
};

function Notice({ message, action, onAction }: { message: string; action?: string; onAction?: () => void }) {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-4 text-center">
      <Wordmark className="h-auto w-56" />
      <p role="status" className="text-muted-foreground">{message}</p>
      {action && <Button variant="outline" onClick={onAction}>{action}</Button>}
    </main>
  );
}

/**
 * Shows the app to the vault owner only. This is for a clear screen, not
 * security: the database and storage policies are what keep the data private.
 */
export default function VaultGate({ children }: { children: React.ReactNode }) {
  const { user, loading, isSettingPassword, signOut } = useAuth();
  const { data: isOwner, isPending, isError, refetch } = useQuery({
    queryKey: ["is-vault-owner", user?.id],
    queryFn: fetchIsVaultOwner,
    enabled: Boolean(user),
    staleTime: Infinity,
  });

  if (loading) return <Notice message="Checking session…" />;
  if (!user) return <SignInScreen />;
  if (isSettingPassword) return <NewPasswordScreen email={user.email} />;
  if (isPending) return <Notice message="Checking access…" />;
  if (isError) return <Notice message="Could not check your access." action="Try again" onAction={() => void refetch()} />;
  if (!isOwner) return <Notice message="This vault is private, and this account doesn't have access." action="Logout" onAction={() => void signOut()} />;

  return <>{children}</>;
}
