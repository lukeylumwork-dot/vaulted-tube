import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VaultGate from "@/components/VaultGate";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/context/AuthContext";

type Listener = (event: string, session: unknown) => void;

const { auth, listeners } = vi.hoisted(() => {
  const listeners: Listener[] = [];
  return {
    listeners,
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null } })),
      onAuthStateChange: (listener: Listener) => {
        listeners.push(listener);
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signInWithPassword: vi.fn(),
      signInWithOtp: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn(),
    },
  };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth, rpc: async () => ({ data: true, error: null }) },
}));

const session = { user: { id: "owner", email: "owner@example.com" } };
const emit = (event: string, next: unknown) => act(() => listeners.forEach((listener) => listener(event, next)));

const renderApp = async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthProvider><VaultGate><div>Private catalog</div></VaultGate></AuthProvider>
      <Toaster />
    </QueryClientProvider>,
  );
  await screen.findByRole("button", { name: "Login" });
};
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("signing in", () => {
  beforeEach(() => {
    listeners.length = 0;
    vi.clearAllMocks();
    window.location.hash = "";
    for (const call of [auth.signInWithPassword, auth.resetPasswordForEmail, auth.updateUser]) call.mockResolvedValue({ error: null });
  });

  it("signs in with email and password", async () => {
    await renderApp();
    type("Email", " owner@example.com ");
    expect(screen.getByRole("button", { name: "Login" })).toBeDisabled();
    type("Password", "surf-wax-2001");
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "owner@example.com", password: "surf-wax-2001" }));
    emit("SIGNED_IN", session);
    expect(await screen.findByText("Private catalog")).toBeInTheDocument();
  });

  it("says when the password is wrong and stays closed", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: new Error("Invalid login credentials") });
    await renderApp();
    type("Email", "owner@example.com");
    type("Password", "wrong");
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(await screen.findByText("Invalid login credentials")).toBeInTheDocument();
    expect(screen.queryByText("Private catalog")).not.toBeInTheDocument();
  });

  it("emails a password link, and never creates an account", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Set or reset password" }));
    expect(await screen.findByText("Enter your email first")).toBeInTheDocument();
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
    type("Email", "owner@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Set or reset password" }));
    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("owner@example.com", { redirectTo: window.location.origin });
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("asks for a new password after the link, then opens the vault", async () => {
    await renderApp();
    emit("PASSWORD_RECOVERY", session);
    expect(await screen.findByText("Choose a password for your vault.")).toBeInTheDocument();
    expect(screen.queryByText("Private catalog")).not.toBeInTheDocument();
    type("New password", "short");
    expect(screen.getByRole("button", { name: "Save password" })).toBeDisabled();
    type("New password", "surf-wax-2001");
    fireEvent.click(screen.getByRole("button", { name: "Save password" }));
    await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ password: "surf-wax-2001" }));
    emit("USER_UPDATED", session);
    expect(await screen.findByText("Private catalog")).toBeInTheDocument();
  });

  it("keeps asking when the new password can't be saved", async () => {
    auth.updateUser.mockResolvedValue({ error: new Error("Password is too weak") });
    await renderApp();
    emit("PASSWORD_RECOVERY", session);
    type("New password", "surf-wax-2001");
    fireEvent.click(screen.getByRole("button", { name: "Save password" }));
    expect(await screen.findByText("Password is too weak")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save password" })).toBeEnabled();
  });

  it("explains an expired link", async () => {
    window.location.hash = "#error=access_denied&error_code=otp_expired";
    await renderApp();
    expect(screen.getByRole("alert")).toHaveTextContent("expired");
  });
});
