import Image from "next/image";

// 3D glass orb for a time of day (generated with scripts/generate-images.mjs).
export function Orb({ hhmm, size = 72, className = "" }: { hhmm: string; size?: number; className?: string }) {
  const h = parseInt(hhmm.slice(0, 2), 10);
  const name = h < 10 ? "morning" : h < 18 ? "afternoon" : "night";
  return (
    <Image
      src={`/img/orb-${name}.png`}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className={className}
    />
  );
}
