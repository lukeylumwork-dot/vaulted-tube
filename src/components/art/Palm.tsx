const FROND = "M0 0C16-17 44-17 60 12C46-3 24-4 0 7Z";
const ANGLES = [-72, -40, -10, 22];

/** Palm silhouette standing on (x, y). Coloured by the parent's `fill`. */
export default function Palm({ x, y, height, lean = 0, scale = 1 }: { x: number; y: number; height: number; lean?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M-5 0Q${lean * 0.1} ${-height * 0.55} ${lean - 2.5} ${-height}H${lean + 2.5}Q${lean * 0.1 + 9} ${-height * 0.55} 6 0Z`} />
      <g transform={`translate(${lean} ${-height}) scale(${scale})`}>
        {ANGLES.map((angle) => (
          <g key={angle}>
            <path d={FROND} transform={`rotate(${angle})`} />
            <path d={FROND} transform={`scale(-1 1) rotate(${angle + 8})`} />
          </g>
        ))}
      </g>
    </g>
  );
}
