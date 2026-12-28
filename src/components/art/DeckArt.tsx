import { useId } from "react";
import { artSeed, INK, stickerColors } from "@/lib/artSeed";

const point = (radius: number, degrees: number) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(a)).toFixed(1)} ${(radius * Math.sin(a)).toFixed(1)}`;
};
const STAR = [0, 72, 144, 216, 288];
const starHalf = (side: 1 | -1) => STAR.map((a) => `M0 0L${point(34, a)}L${point(14, a + side * 36)}Z`).join("");
const RAYS = Array.from({ length: 12 }, (_, i) => `M0 0L${point(260, i * 30)}L${point(260, i * 30 + 15)}Z`).join("");
const BOLTS = [58, 78, 222, 242].flatMap((y) => [33, 47].map((x) => ({ x, y })));

/** Underside of a skateboard deck, with an original graphic picked from the id. */
export default function DeckArt({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const clip = useId();
  const { base, text, pop } = stickerColors(id);
  const graphic = (artSeed(id) >>> 5) % 5;

  return (
    <svg aria-hidden="true" viewBox="-2 -2 84 304" className={className}>
      <defs><clipPath id={clip}><rect width="80" height="300" rx="39" /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="80" height="300" fill={base} />
        {graphic === 0 && (
          <path d="M0 300V176C8 192 12 204 14 216C20 196 18 168 26 146C34 170 32 196 36 214C44 190 44 150 54 118C60 152 56 188 60 208C68 196 72 176 80 162V300Z" fill={pop} />
        )}
        {graphic === 1 && (
          <g fill={pop}>
            {Array.from({ length: 40 }, (_, i) => {
              const row = Math.floor(i / 4);
              return <rect key={i} x={(i % 4) * 20} y={(row < 5 ? 0 : 100) + row * 20} width="20" height="20" opacity={(i + row) % 2} />;
            })}
          </g>
        )}
        {graphic === 2 && <path d={RAYS} transform="translate(40 150)" fill={pop} />}
        {graphic === 3 && <path d="M0 40L40 80L80 40V64L40 104L0 64ZM0 196L40 236L80 196V220L40 260L0 220Z" fill={pop} />}
        {graphic === 4 && (
          <g transform="translate(40 250)">
            <path d={starHalf(1)} fill={pop} /><path d={starHalf(-1)} fill={text} />
            <g transform="translate(0 -200)"><path d={starHalf(1)} fill={pop} /><path d={starHalf(-1)} fill={text} /></g>
          </g>
        )}
        {graphic === 2 && <circle cx="40" cy="150" r="30" fill={base} />}
        <text x="40" y="170" textAnchor="middle" fontSize="58" fill={text} className="font-display">{name.charAt(0)}</text>
        {BOLTS.map(({ x, y }) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#fff" stroke={INK} strokeWidth="1.2" />)}
      </g>
      <rect width="80" height="300" rx="39" fill="none" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}
