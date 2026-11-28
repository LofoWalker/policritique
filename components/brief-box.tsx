export function BriefBox({
  children,
  background,
}: {
  children: React.ReactNode;
  /** Fond personnalisé (ex. teinte du thème) ; bleu clair par défaut. */
  background?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-1.5 rounded-xl px-5 py-4 text-base leading-snug ${
        background ? "" : "bg-accent-soft"
      }`}
      style={background ? { background } : undefined}
    >
      <div className="text-[13px] font-bold tracking-[0.04em] text-accent-ink">
        EN BREF
      </div>
      {children}
    </div>
  );
}
