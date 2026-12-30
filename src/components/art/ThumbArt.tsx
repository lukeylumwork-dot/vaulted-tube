import { useId } from "react";
import { artSeed } from "@/lib/artSeed";

const token = (name: string) => `hsl(var(--${name}))`;

// ground, lettering, the slipped second print behind it, and whether the last line sits on a black label
const PRINTS = [
  { ground: "violet", ink: "background", slip: "foreground", label: true },
  { ground: "card", ink: "foreground", slip: "violet", label: false },
  { ground: "foreground", ink: "background", slip: "violet", label: true },
  { ground: "card", ink: "violet", slip: "background", label: false },
  { ground: "secondary", ink: "foreground", slip: "violet", label: true },
];

const KEYHOLE_V =
  "M8 20H71.2L87.8 87.3C80.8 91.5 76 99.2 76 108C76 121.3 86.7 132 100 132C113.3 132 124 121.3 124 108C124 99.2 119.2 91.5 112.2 87.3L128.8 20H192L140 180H60Z";

const MAX_WORDS = 5;
const MAX_LINES = 3;
const BLOCK = 54;
const CAP_HEIGHT = 0.727;
const LETTER_WIDTH = 0.72;

/** Splits a title into up to three lines, keeping the longest line as short as possible. */
const stackLines = (title: string) => {
  const words = title.toUpperCase().split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
  let lines = words;
  while (lines.length > MAX_LINES) {
    // Join the pair of neighbours that makes the shortest line.
    const pair = lines.slice(1).map((line, i) => lines[i].length + line.length);
    const at = pair.indexOf(Math.min(...pair));
    lines = [...lines.slice(0, at), `${lines[at]} ${lines[at + 1]}`, ...lines.slice(at + 2)];
  }
  return lines;
};

/** Poster lettering for videos that have no thumbnail. Without a title it shows the V mark. */
export default function ThumbArt({ seed, title = "" }: { seed: string; title?: string }) {
  const id = useId();
  const { ground, ink, slip, label } = PRINTS[artSeed(seed) % PRINTS.length];
  const lines = stackLines(title);
  // The block stays clear of the heart (top right) and the length (bottom left) on a card
  const lineHeight = BLOCK / Math.max(lines.length, 2);
  const size = (lineHeight - 3) / CAP_HEIGHT;
  const labelled = label && lines.length > 1 ? lines.length - 1 : -1;

  // Stretch short words a little and squeeze long ones, so the block stays square
  const width = (line: string) => Math.min(112, line.length * size * LETTER_WIDTH * 1.25);
  const top = 7 + (BLOCK - lineHeight * lines.length) / 2;
  const baseline = (i: number) => top + lineHeight * (i + 1) - 1.5;
  const lettering = (line: string, i: number) => (
    <text key={i} x="8" y={baseline(i)} fontSize={size} textLength={width(line)} lengthAdjust="spacingAndGlyphs" className="font-black">
      {line}
    </text>
  );
  const loose = lines.map((line, i) => (i === labelled ? null : lettering(line, i)));

  return (
    <svg aria-hidden="true" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full select-none">
      <defs>
        <pattern id={`${id}dots`} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <circle cx="1.2" cy="1.2" r=".8" style={{ fill: token(slip) }} />
        </pattern>
        <linearGradient id={`${id}fade`} x1="1" y1="1" x2=".25" y2=".1">
          <stop offset="0" stopColor="white" stopOpacity=".7" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}mask`}><rect width="160" height="90" fill={`url(#${id}fade)`} /></mask>
      </defs>
      <rect width="160" height="90" style={{ fill: token(ground) }} />
      <rect width="160" height="90" fill={`url(#${id}dots)`} mask={`url(#${id}mask)`} />
      {lines.length > 0 ? (
        <>
          <g transform="translate(1.4 1.2)" style={{ fill: token(slip) }}>{loose}</g>
          <g style={{ fill: token(ink) }}>{loose}</g>
          {labelled > 0 && (
            <g transform={`rotate(-3 8 ${baseline(labelled)})`}>
              <rect
                x="3"
                y={baseline(labelled) - lineHeight + 1}
                width={width(lines[labelled]) + 10}
                height={lineHeight + 4}
                strokeWidth=".8"
                style={{ fill: token("background"), stroke: token("foreground") }}
              />
              <g style={{ fill: token("foreground") }}>{lettering(lines[labelled], labelled)}</g>
            </g>
          )}
        </>
      ) : (
        <path d={KEYHOLE_V} transform="translate(45 10) scale(.35)" style={{ fill: token(ink) }} />
      )}
    </svg>
  );
}
