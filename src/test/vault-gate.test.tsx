import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VaultGate from "@/components/VaultGate";
import { upsertVideo } from "@/lib/catalogApi";
import { videos } from "@/data/mockData";

const authState = { user: null as null | { id: string }, loading: false };
const rpcMock = vi.fn();
const getUserMock = vi.fn(async () => ({ data: { user: null }, error: null }));
const fromMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: authState.user,
    session: null,
    loading: authState.loading,
    signInWithMagicLink: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: () => getUserMock() },
    rpc: (name: string) => rpcMock(name),
    from: (table: string) => fromMock(table),
  },
}));

const renderGate = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <VaultGate><div>Private catalog</div></VaultGate>
  </QueryClientProvider>,
);

describe("vault gate", () => {
  beforeEach(() => {
    authState.user = null;
    authState.loading = false;
    rpcMock.mockReset();
    fromMock.mockReset();
  });

  it("shows only the sign-in screen to signed-out visitors", () => {
    renderGate();
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(screen.queryByText("Private catalog")).not.toBeInTheDocument();
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("turns away signed-in accounts that aren't the owner", async () => {
    authState.user = { id: "stranger" };
    rpcMock.mockResolvedValue({ data: false, error: null });
    renderGate();
    expect(await screen.findByText(/doesn't have access/)).toBeInTheDocument();
    expect(screen.queryByText("Private catalog")).not.toBeInTheDocument();
  });

  it("stays closed when the access check fails", async () => {
    authState.user = { id: "owner" };
    rpcMock.mockResolvedValue({ data: null, error: new Error("offline") });
    renderGate();
    expect(await screen.findByText("Could not check your access.")).toBeInTheDocument();
    expect(screen.queryByText("Private catalog")).not.toBeInTheDocument();
  });

  it("opens for the owner", async () => {
    authState.user = { id: "owner" };
    rpcMock.mockResolvedValue({ data: true, error: null });
    renderGate();
    expect(await screen.findByText("Private catalog")).toBeInTheDocument();
    expect(rpcMock).toHaveBeenCalledWith("is_vault_owner");
  });

  it("blocks video saves when nobody is signed in", async () => {
    await expect(upsertVideo(videos[0])).rejects.toThrow("You must be logged in");
    expect(fromMock).not.toHaveBeenCalled();
  });
});
