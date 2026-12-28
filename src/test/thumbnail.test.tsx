import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Thumbnail from "@/components/Thumbnail";
import { artSeed } from "@/lib/artSeed";

describe("thumbnail", () => {
  it("falls back to the artwork when the image fails, then tries a new image", () => {
    const { container, rerender } = render(<Thumbnail videoId="v1" src="https://example.com/gone.jpg" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();

    rerender(<Thumbnail videoId="v1" src="https://example.com/new.jpg" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/new.jpg");
  });

  it("gives an item the same artwork every time", () => {
    expect(artSeed("v1")).toBe(artSeed("v1"));
    expect(artSeed("v1")).not.toBe(artSeed("v2"));
  });
});
