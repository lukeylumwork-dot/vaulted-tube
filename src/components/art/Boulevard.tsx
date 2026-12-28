import { useId } from "react";
import Palm from "@/components/art/Palm";
import { INK } from "@/lib/artSeed";

/** Original beachfront at night, black at the top so the lit logo sits on black. Fills its container, down to the `Street`. */
export default function Boulevard() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 548"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 top-0 h-[calc(100%-3.5rem)] w-full"
    >
      <defs>
        <pattern id={`${id}dots`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="6" cy="6" r="3.4" fill="#009DFF" />
        </pattern>
        <clipPath id={`${id}sky`}><rect width="1440" height="440" /></clipPath>
      </defs>

      <rect y="-1400" width="1440" height="1650" fill={INK} />
      <rect y="250" width="1440" height="55" fill="#031631" />
      <rect y="300" width="1440" height="50" fill="#052A5C" />
      <rect y="345" width="1440" height="50" fill="#073C80" />
      <rect y="390" width="1440" height="55" fill="#0A4FA3" />

      <g clipPath={`url(#${id}sky)`}>
        <g className="animate-sun-rise">
          <circle cx="720" cy="420" r="160" fill="#FFE600" />
          <path d="M560 420a160 160 0 0 0 320 0Z" fill={`url(#${id}dots)`} />
        </g>
      </g>

      {/* Headland, ocean, sand */}
      <path d="M0 440V372Q90 340 190 362T400 400Q470 420 560 440Z" fill="#020D20" />
      <path d="M1440 440V386Q1330 352 1230 384T1010 440Z" fill="#020D20" />
      <rect y="438" width="1440" height="80" fill="#04204A" />
      <path d="M600 452h240v6H600zM640 468h160v6H640zM670 484h100v6H670z" fill="#FFE600" />
      <path d="M180 462h150v5H180zM1080 474h190v5h-190zM380 490h110v5H380z" fill="#009DFF" />
      <path d="M0 512Q200 500 420 512T860 510T1440 512V560H0Z" fill={INK} />

      <g fill={INK}>
        <Palm x={60} y={548} height={250} lean={16} scale={1.15} />
        <Palm x={160} y={548} height={190} lean={-12} />
        <Palm x={606} y={548} height={210} lean={-14} scale={1.05} />
        <Palm x={842} y={548} height={250} lean={18} scale={1.15} />
        <Palm x={1290} y={548} height={200} lean={-10} />
        <Palm x={1385} y={548} height={255} lean={14} scale={1.2} />
      </g>
    </svg>
  );
}

/** Kerb and road along the bottom edge. Goes in front of anything standing in the scene. */
export function Street() {
  return <div aria-hidden="true" className="street absolute inset-x-0 bottom-0 h-14" />;
}
