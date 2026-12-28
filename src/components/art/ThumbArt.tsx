import { useId } from "react";
import Palm from "@/components/art/Palm";
import { artSeed } from "@/lib/artSeed";

// Navy rather than black, so the artwork keeps its edge on the black page
const NAVY = "#0B1530";

const PALETTES = [
  { sky: "#FFE600", sun: "#FF5C4D", mid: "#009DFF", dark: NAVY },
  { sky: "#0A4FA3", sun: "#FFE600", mid: "#4DB8FF", dark: NAVY },
  { sky: "#009DFF", sun: "#FFE600", mid: "#FFFFFF", dark: "#04204A" },
  { sky: "#04204A", sun: "#FFF6A8", mid: "#4DB8FF", dark: NAVY },
  { sky: "#9FD8FF", sun: "#FFE600", mid: "#0A4FA3", dark: NAVY },
];

/** Printed-poster artwork for videos that have no thumbnail. */
export default function ThumbArt({ seed }: { seed: string }) {
  const id = useId();
  const n = artSeed(seed);
  const { sky, sun, mid, dark } = PALETTES[n % PALETTES.length];
  const scene = (n >>> 4) % 4;
  const sunX = 45 + ((n >>> 8) % 70);

  return (
    <svg aria-hidden="true" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <defs>
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2" cy="2" r="1.1" fill={mid} />
        </pattern>
      </defs>
      <rect width="160" height="90" fill={sky} />

      {scene === 0 && (
        <>
          <circle cx={sunX} cy="52" r="27" fill={sun} />
          <rect y="58" width="160" height="32" fill={mid} />
          <path d={`M${sunX - 24} 62h48v2.4h-48zM${sunX - 17} 68h34v2.4h-34zM${sunX - 10} 74h20v2.4h-20z`} fill={sun} />
          <path d="M96 57h64v3H96zM102 60h2.5v14h-2.5zM116 60h2.5v14h-2.5zM130 60h2.5v14h-2.5zM144 60h2.5v14h-2.5zM126 49h16v8h-16zM124 49l10-6 10 6z" fill={dark} />
        </>
      )}

      {scene === 1 && (
        <>
          <circle cx="80" cy="50" r="34" fill={sun} />
          <circle cx="80" cy="50" r="34" fill={`url(#${id})`} opacity=".55" />
          <g fill={dark}>
            <Palm x={38} y={92} height={62} lean={6} scale={0.42} />
            <Palm x={70} y={92} height={44} lean={-4} scale={0.36} />
            <Palm x={122} y={92} height={68} lean={-7} scale={0.46} />
          </g>
          <rect y="84" width="160" height="6" fill={dark} />
        </>
      )}

      {scene === 2 && (
        <>
          <circle cx={sunX} cy="30" r="17" fill={sun} />
          <path d="M0 26H24C24 62 42 78 72 78H88C118 78 136 62 136 26H160V90H0Z" fill={dark} />
          <path d="M24 26C24 62 42 78 72 78H88C118 78 136 62 136 26" fill="none" stroke={mid} strokeWidth="2" />
          <path d="M0 24.5H26M134 24.5H160" stroke={sun} strokeWidth="3" />
          <g transform="translate(114 59) rotate(-50) scale(1.5)">
            <path d="M-13-4Q-11-1-8-1H8Q11-1 13-4" fill="none" stroke={mid} strokeWidth="2" strokeLinecap="round" />
            <circle cx="-6" cy="2" r="2" fill={sun} /><circle cx="6" cy="2" r="2" fill={sun} />
          </g>
        </>
      )}

      {scene === 3 && (
        <>
          <circle cx="118" cy="30" r="16" fill={sun} />
          <circle cx="118" cy="30" r="16" fill={`url(#${id})`} opacity=".5" />
          <path d="M0 90V52C14 20 48 8 76 24C92 33 94 50 80 54C82 42 68 36 58 44C44 55 60 76 96 74C122 73 142 66 160 58V90Z" fill={dark} />
          <path d="M8 56C22 28 48 18 72 29M18 66C28 42 42 32 58 34M36 80C36 66 40 56 48 48" fill="none" stroke={mid} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
