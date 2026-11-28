"use client";

import { useId, useState } from "react";

const WIDTH = 288;
const MARGIN = 8;

/**
 * Infobulle au survol et au focus clavier.
 * Positionnée en `fixed` à partir du rectangle du déclencheur pour ne pas être
 * coupée par un conteneur à défilement (ex. le tableau des condamnations).
 */
export function Tooltip({
  content,
  children,
  focusable = false,
}: {
  content: string;
  children: React.ReactNode;
  /** true si le déclencheur n'est pas déjà un élément focusable (bouton, lien). */
  focusable?: boolean;
}) {
  const id = useId();
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    below: boolean;
  } | null>(null);

  function show(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    const left = Math.min(
      Math.max(r.left + r.width / 2 - WIDTH / 2, MARGIN),
      window.innerWidth - WIDTH - MARGIN,
    );
    const below = r.top < 120;
    setPos({ left, top: below ? r.bottom + 8 : r.top - 8, below });
  }

  return (
    <span
      tabIndex={focusable ? 0 : undefined}
      aria-describedby={pos ? id : undefined}
      onMouseEnter={(e) => show(e.currentTarget)}
      onMouseLeave={() => setPos(null)}
      onFocus={(e) => show(e.currentTarget)}
      onBlur={() => setPos(null)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setPos(null);
      }}
      className="inline-block"
    >
      {children}
      {pos && (
        <span
          id={id}
          role="tooltip"
          style={{
            position: "fixed",
            left: pos.left,
            top: pos.top,
            width: WIDTH,
            transform: pos.below ? undefined : "translateY(-100%)",
          }}
          className="pointer-events-none z-50 rounded-lg bg-ink px-3 py-2 text-left text-[13px] font-normal leading-snug text-white shadow-lg"
        >
          {content}
        </span>
      )}
    </span>
  );
}
