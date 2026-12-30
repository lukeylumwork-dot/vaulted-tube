import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

/** Signs out and says how it went. */
export function useSignOut() {
  const { signOut } = useAuth();
  const { toast } = useToast();
  return useCallback(async () => {
    try {
      await signOut();
      toast({ title: "Signed out" });
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unable to sign out.";
      toast({ title: "Sign out failed", description, variant: "destructive" });
    }
  }, [signOut, toast]);
}
