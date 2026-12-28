/** A burned CD-R. */
export default function DiscArt({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`disc block aspect-square rounded-full ${className}`}>
      <span className="absolute inset-[34%] rounded-full border border-black/25 bg-white/60" />
      <span className="absolute inset-[43%] rounded-full border border-black/40 bg-background" />
    </span>
  );
}
