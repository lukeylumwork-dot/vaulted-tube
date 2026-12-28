import { useId } from "react";
import Palm from "@/components/art/Palm";
import { INK } from "@/lib/artSeed";

/** Hangs toe-down from (0, 0), where the laces are tied. */
function Sneaker() {
  return (
    <g transform="rotate(48) scale(1.25) translate(-19 -2)">
      <path d="M1 3Q8 6 17 0L26 9L41 14Q54 17 54 27H0Z" fill="#B80D29" />
      <path d="M43 15Q54 18 54 27H40Q38 19 43 15Z" fill="#fff" />
      <path d="M-1 26H55V31Q55 33 53 33H1Q-1 33-1 31Z" fill="#fff" />
      <path d="M-1 29H55" stroke={INK} strokeWidth="1.2" />
      <path d="M17 6L22 2M21 10L26 6M26 13L30 8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** Original beachfront sunset. Fills its container, down to the `Street`. */
export default function Boulevard() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 548"
      preserveAspectRatio="xMidYMax slice"
      className={`absolute inset-x-0 top-0 h-[calc(100%-3.5rem)] w-full`}
    >
      <defs>
        <pattern id={`${id}dots`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="6" cy="6" r="3.4" fill="#F4691E" />
        </pattern>
        <clipPath id={`${id}sky`}><rect width="1440" height="440" /></clipPath>
      </defs>

      <rect y="-1400" width="1440" height="1560" fill="#8FD3E8" />
      <rect y="150" width="1440" height="70" fill="#CBEBE4" />
      <rect y="215" width="1440" height="70" fill="#FFE9A8" />
      <rect y="280" width="1440" height="65" fill="#FFC45E" />
      <rect y="340" width="1440" height="60" fill="#FF9A4A" />
      <rect y="395" width="1440" height="50" fill="#FF7566" />

      <g clipPath={`url(#${id}sky)`}>
        <g className="animate-sun-rise">
          <circle cx="720" cy="400" r="172" fill="#FFD026" />
          <path d="M548 400a172 172 0 0 0 344 0Z" fill={`url(#${id}dots)`} />
        </g>
      </g>

      {/* Headland, ocean, sand */}
      <path d="M0 440V372Q90 340 190 362T400 400Q470 420 560 440Z" fill="#7B4A8C" />
      <path d="M1440 440V386Q1330 352 1230 384T1010 440Z" fill="#7B4A8C" />
      <rect y="438" width="1440" height="80" fill="#0E8C9C" />
      <path d="M600 452h240v6H600zM640 468h160v6H640zM670 484h100v6H670zM180 462h150v5H180zM1080 474h190v5h-190zM380 490h110v5H380z" fill="#FFE9A8" />
      <path d="M0 512Q200 500 420 512T860 510T1440 512V560H0Z" fill="#FFE2A8" />

      <g fill={INK}>
        <Palm x={60} y={548} height={330} lean={16} scale={1.15} />
        <Palm x={160} y={548} height={240} lean={-12} />
        <Palm x={606} y={548} height={290} lean={-14} scale={1.05} />
        <Palm x={842} y={548} height={340} lean={18} scale={1.15} />
        <Palm x={1290} y={548} height={260} lean={-10} />
        <Palm x={1385} y={548} height={350} lean={14} scale={1.2} />
      </g>

      {/* Shoes over the phone line */}
      <g fill="none" stroke={INK} strokeWidth="2.5">
        <path d="M-10 70Q360 128 720 92T1450 60" />
        <path d="M-10 96Q360 150 720 112T1450 84" />
        <path d="M1010 98L998 134M1010 98L1024 146" strokeWidth="1.8" />
      </g>
      <g transform="translate(1024 146)"><Sneaker /></g>
      <g transform="translate(998 134) scale(-1 1)"><Sneaker /></g>
    </svg>
  );
}

/** Red curb and road along the bottom edge. Goes in front of anything standing in the scene. */
export function Street() {
  return <div aria-hidden="true" className="street absolute inset-x-0 bottom-0 h-14" />;
}
