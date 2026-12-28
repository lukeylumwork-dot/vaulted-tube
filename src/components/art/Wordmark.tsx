import litWordmark from "@/assets/vaulted-lit.svg";

const VAULTED =
  "M832 -8 906 -2 960 44 966 128 922 186 838 200ZM178 6 232 -4 284 192 238 206 230 162 188 168 180 208 134 194ZM288 4 336 -4 340 116 346 148 366 144 368 0 414 6 410 168 376 200 318 194 290 162ZM700 4 808 -2 806 44 752 50V82L798 78L796 118L752 122L754 158L812 152L816 200L694 208ZM0 14 46 0 74 96 104 6 150 22 98 204 52 196ZM540 0 682 -14 686 38 640 44 646 194 592 200 594 48 544 52ZM430 -2 480 8 478 152 542 144 548 198 438 210ZM884 46 888 148 910 132 916 68 902 46ZM198 126 222 122 207 64Z";

/** The Vaulted name in flat yellow, or as a lit neon sign. Use `lit` only on black and at 240px or wider. */
export default function Wordmark({ lit = false, className = "" }: { lit?: boolean; className?: string }) {
  if (lit) return <img src={litWordmark} alt="Vaulted" width={1070} height={328} className={className} />;
  return (
    <svg role="img" aria-label="Vaulted" viewBox="0 -14 966 222" className={`fill-primary ${className}`}>
      <path d={VAULTED} />
    </svg>
  );
}
