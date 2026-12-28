import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import VideoCard from "@/components/VideoCard";
import { tags, videos } from "@/data/mockData";

vi.mock("@/context/CatalogContext", () => ({ useCatalog: () => ({ tags, toggleFavorite: vi.fn() }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const renderCard = (tagIds: string[]) => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><VideoCard video={{ ...videos[0], tags: tagIds }} /></MemoryRouter>
  </QueryClientProvider>,
);

describe("video card label", () => {
  it("shows the tag's name, not its id", () => {
    renderCard(["t4", "t1"]);
    expect(screen.getByText("Sci-Fi")).toBeInTheDocument();
    expect(screen.queryByText("t4")).not.toBeInTheDocument();
  });

  it("shows no label for an unknown tag", () => {
    renderCard(["missing"]);
    expect(screen.queryByText("missing")).not.toBeInTheDocument();
  });
});
