import type { LinkedVote } from "@/lib/types";
import { POSITION_LABEL, POSITION_STYLE } from "@/lib/labels";

export function PositionBadge({
  position,
  detail,
}: {
  position: LinkedVote["position"];
  detail?: string;
}) {
  const style = POSITION_STYLE[position];
  return (
    <span
      className="rounded-full px-3 py-1 text-[13px] font-bold"
      style={{
        background: style.bg,
        color: style.fg,
        border: `1px ${style.border} ${style.fg}`,
      }}
    >
      {POSITION_LABEL[position]}
      {detail ? ` : ${detail}` : ""}
    </span>
  );
}

export function ResultLabel({ result }: { result: LinkedVote["result"] }) {
  return result === "adopted" ? (
    <span className="font-semibold text-[#0B4F44]">Adopté</span>
  ) : (
    <span className="font-semibold text-[#8A1F1F]">Rejeté</span>
  );
}
