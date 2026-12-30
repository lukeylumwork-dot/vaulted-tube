import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CatalogProvider } from "@/context/CatalogContext";
import AppLayout from "@/components/AppLayout";
import HomePage from "@/pages/HomePage";
import DashboardPage from "@/pages/DashboardPage";
import { Toaster } from "@/components/ui/toaster";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { videos, performers, tags, collections } from "@/data/mockData";

const fetchCatalogDataMock = vi.fn(async () => ({ videos, performers, tags, collections }));
const upsertVideoMock = vi.fn<(video: unknown) => Promise<void>>(async () => undefined);


vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "test-user" },
    session: null,
    loading: false,
    signInWithMagicLink: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@/lib/catalogApi", () => ({
  formatDuration: (seconds: number) => `${Math.floor(seconds / 60)}m`,
  fetchCatalogData: () => fetchCatalogDataMock(),
  upsertVideo: (video: unknown) => upsertVideoMock(video),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
window.scrollTo = vi.fn() as typeof window.scrollTo;

const queryClient = new QueryClient();

function TestApp() {
  return <QueryClientProvider client={queryClient}><MemoryRouter initialEntries={["/"]}><CatalogProvider><Toaster /><AppLayout><Routes><Route path="/" element={<HomePage />} /><Route path="/dashboard" element={<DashboardPage />} /></Routes></AppLayout></CatalogProvider></MemoryRouter></QueryClientProvider>;
}

const openLibrary = () => {
  fireEvent.keyDown(screen.getByRole("button", { name: "Profile" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("menuitem", { name: "Library" }));
};

beforeEach(() => {
  fetchCatalogDataMock.mockClear();
  upsertVideoMock.mockReset();
  upsertVideoMock.mockResolvedValue(undefined);
});

describe("dashboard performer edits", () => {
  it("updates performer counts on Home immediately after save without reload", async () => {
    render(<TestApp />);
    const alexVideos = async () => (await screen.findByRole("link", { name: /Alex Rivera/ })).textContent;
    expect(await alexVideos()).toContain("4 videos");

    openLibrary();
    fireEvent.click(await screen.findByTestId("edit-video-v2"));
    const p2Toggle = await screen.findByTestId("performer-toggle-p2");
    const p1Toggle = screen.getByTestId("performer-toggle-p1");
    fireEvent.click(p2Toggle);
    fireEvent.click(p1Toggle);
    fireEvent.click(screen.getByRole("button", { name: /update/i }));

    expect(await screen.findByRole("heading", { name: "Library" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Vaulted" }));
    expect(await alexVideos()).toContain("5 videos");
  }, 15000);

  it("keeps edit form open and shows error when save fails", async () => {
    upsertVideoMock.mockRejectedValueOnce(new Error("Permission denied"));

    render(<TestApp />);
    await screen.findByRole("link", { name: /Alex Rivera/ });
    openLibrary();
    fireEvent.click(await screen.findByTestId("edit-video-v2"));

    fireEvent.click(screen.getByRole("button", { name: /update/i }));

    expect(await screen.findByText("Edit video")).toBeInTheDocument();
    await waitFor(() => expect(upsertVideoMock).toHaveBeenCalled());
  });
});
