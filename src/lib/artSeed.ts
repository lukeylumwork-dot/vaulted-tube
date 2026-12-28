/** Stable number from an id, so the same item always gets the same artwork. */
export const artSeed = (id: string) => {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Mix the bits so near-identical ids still get different artwork
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
};

export const INK = "#14203D";

/** Sticker colours. Every `text` colour is readable on its `base`. */
const STICKER_COLORS = [
  { base: "#FFD026", text: INK, pop: "#F4691E" },
  { base: "#B80D29", text: "#FFFFFF", pop: "#FFD026" },
  { base: "#1F5FBF", text: "#FFFFFF", pop: "#8FD8F0" },
  { base: "#FF7FA6", text: INK, pop: "#FFFFFF" },
  { base: "#00694F", text: "#FFFFFF", pop: "#FFD026" },
  { base: "#F9812F", text: INK, pop: "#FFE9A8" },
  { base: "#14203D", text: "#FFFFFF", pop: "#FF7FA6" },
];

export const stickerColors = (id: string) => STICKER_COLORS[artSeed(id) % STICKER_COLORS.length];
