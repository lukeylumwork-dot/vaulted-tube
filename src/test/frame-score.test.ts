import { describe, expect, it } from "vitest";
import { Face, facingScore, GreyImage, scoreFrame } from "@/lib/frameScore";

const picture = (pixel: (x: number, y: number) => number): GreyImage => {
  const width = 64, height = 36;
  return { width, height, data: Uint8ClampedArray.from({ length: width * height }, (_, i) => pixel(i % width, Math.floor(i / width))) };
};
const sharp = picture((x, y) => ((x >> 2) + (y >> 2)) % 2 ? 180 : 70);
const blurred = picture((x) => 70 + (x / 64) * 110);
const dark = picture((x) => (x % 2 ? 12 : 4));
const white = picture(() => 250);
const face = (size: number, facing: number): Face => ({ x: 0.2, y: 0.1, width: size, height: size, facing });

describe("scoreFrame", () => {
  it("prefers the sharper of two well-lit frames", () => {
    expect(scoreFrame(sharp)).toBeGreaterThan(scoreFrame(blurred));
  });

  it("puts dark and blank frames last", () => {
    expect(scoreFrame(blurred)).toBeGreaterThan(scoreFrame(dark));
    expect(scoreFrame(blurred)).toBeGreaterThan(scoreFrame(white));
  });

  it("prefers any face to none, then a bigger one, turned to the camera and sharp", () => {
    expect(scoreFrame(blurred, [face(0.4, 0.2)])).toBeGreaterThan(scoreFrame(sharp));
    expect(scoreFrame(sharp, [face(0.5, 0.9)])).toBeGreaterThan(scoreFrame(sharp, [face(0.15, 0.9)]));
    expect(scoreFrame(sharp, [face(0.5, 0.9)])).toBeGreaterThan(scoreFrame(sharp, [face(0.5, 0.3)]));
    expect(scoreFrame(sharp, [face(0.5, 0.9)])).toBeGreaterThan(scoreFrame(blurred, [face(0.5, 0.9)]));
  });

  it("ignores tiny faces and faces in the dark", () => {
    expect(scoreFrame(sharp, [face(0.05, 1)])).toBe(scoreFrame(sharp));
    expect(scoreFrame(dark, [face(0.5, 1)])).toBe(scoreFrame(dark));
  });
});

describe("facingScore", () => {
  it("is highest when the nose sits between the eyes, even on a tilted head", () => {
    expect(facingScore({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 6 })).toBe(1);
    expect(facingScore({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 2, y: 8 })).toBe(1);
    expect(facingScore({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 8, y: 6 })).toBeCloseTo(0.4);
    expect(facingScore({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 14, y: 6 })).toBe(0);
  });
});
