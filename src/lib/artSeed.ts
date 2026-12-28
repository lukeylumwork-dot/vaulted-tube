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

export const INK = "#000000";

/** Tag and deck colours. Every `text` colour is readable on its `base`. */
const STICKER_COLORS = [
  { base: "#FFE600", text: INK, pop: "#009DFF" },
  { base: "#009DFF", text: INK, pop: "#FFFFFF" },
  { base: "#0A4FA3", text: "#FFFFFF", pop: INK },
  { base: "#FF5C4D", text: INK, pop: "#FFE600" },
  { base: "#9FD8FF", text: INK, pop: "#FFE600" },
  { base: "#FFFFFF", text: INK, pop: "#009DFF" },
];

export const stickerColors = (id: string) => STICKER_COLORS[artSeed(id) % STICKER_COLORS.length];
