import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useThumbnailSrc, useVideoSrc } from "@/hooks/useSignedMedia";

const fromMock = vi.fn();
const createSignedUrlMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    storage: {
      from: (bucket: string) => {
        fromMock(bucket);
        return { createSignedUrl: createSignedUrlMock };
      },
    },
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

describe("private media links", () => {
  beforeEach(() => {
    fromMock.mockReset();
    createSignedUrlMock.mockReset();
  });

  it("plays hosted videos through a signed link", async () => {
    createSignedUrlMock.mockResolvedValue({ data: { signedUrl: "https://cdn/v?token=t" }, error: null });
    const { result } = renderHook(() => useVideoSrc({ videoStoragePath: "u/v.mp4" }), { wrapper });
    await waitFor(() => expect(result.current).toBe("https://cdn/v?token=t"));
    expect(fromMock).toHaveBeenCalledWith("videos");
    expect(createSignedUrlMock).toHaveBeenCalledWith("u/v.mp4", expect.any(Number));
  });

  it("shows hosted thumbnails through a signed link", async () => {
    createSignedUrlMock.mockResolvedValue({ data: { signedUrl: "https://cdn/t?token=t" }, error: null });
    const { result } = renderHook(() => useThumbnailSrc({ thumbnailStoragePath: "u/t.jpg" }), { wrapper });
    await waitFor(() => expect(result.current).toBe("https://cdn/t?token=t"));
    expect(fromMock).toHaveBeenCalledWith("thumbnails");
  });

  it("prefers external urls and signs nothing for them", () => {
    const { result } = renderHook(() => useVideoSrc({ videoUrl: "https://example.com/a.mp4", videoStoragePath: "u/v.mp4" }), { wrapper });
    expect(result.current).toBe("https://example.com/a.mp4");
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });

  it("returns nothing when there is no media", () => {
    const { result } = renderHook(() => useVideoSrc(undefined), { wrapper });
    expect(result.current).toBeUndefined();
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });
});
