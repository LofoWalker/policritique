import Image from "next/image";
import type { Party } from "@/lib/types";

export function PartyLogo({
  party,
  width,
  height,
}: {
  party: Party;
  width: number;
  height: number;
}) {
  return (
    <Image
      src={party.logo}
      alt={`Logo ${party.name}`}
      width={width}
      height={height}
      style={{
        width,
        height,
        objectFit: "contain",
        objectPosition: "left center",
      }}
      className="shrink-0"
      unoptimized
    />
  );
}
