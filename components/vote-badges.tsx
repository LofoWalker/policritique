import type { LinkedVote } from "@/lib/types";
import { POSITION_LABEL, POSITION_STYLE, badgeStyle } from "@/lib/labels";

export function PositionBadge({
  position,
  detail,
}: {
  position: LinkedVote["position"];
  detail?: string;
}) {
  return (
    <span
      className="rounded-full px-3 py-1 text-[13px] font-semibold"
      style={badgeStyle(POSITION_STYLE[position])}
    >
      {POSITION_LABEL[position]}
      {detail ? ` : ${detail}` : ""}
    </span>
  );
}

export function ResultLabel({ result }: { result: LinkedVote["result"] }) {
  return result === "adopted" ? (
    <span className="font-medium text-[#0B4F44]">Adopté</span>
  ) : (
    <span className="font-medium text-[#8A1F1F]">Rejeté</span>
  );
}
