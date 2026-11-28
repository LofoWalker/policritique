"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function Arrow({
  direction,
  hidden,
  onClick,
}: {
  direction: 1 | -1;
  hidden: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === 1 ? "Partis suivants" : "Partis précédents"}
      className={`absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-sm transition-opacity ${
        direction === 1 ? "-right-3" : "-left-3"
      } ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={`size-4 ${direction === -1 ? "rotate-180" : ""}`}
      >
        <path
          d="M6 3l5 5-5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function PartyCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = track.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 1,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    });
  };

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const scroll = (direction: 1 | -1) =>
    track.current?.scrollBy({
      left: direction * track.current.clientWidth,
      behavior: "smooth",
    });

  return (
    <div className="relative">
      <Arrow direction={-1} hidden={edges.start} onClick={() => scroll(-1)} />
      <div
        ref={track}
        onScroll={update}
        role="region"
        aria-label="Partis"
        tabIndex={0}
        className="grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col grid-rows-[repeat(5,auto)] gap-x-5 overflow-x-auto pb-2 [scrollbar-width:none] sm:auto-cols-[calc((100%-1.25rem)/2)] lg:auto-cols-[calc((100%-2.5rem)/3)] [&>*]:snap-start"
      >
        {children}
      </div>
      <Arrow direction={1} hidden={edges.end} onClick={() => scroll(1)} />
    </div>
  );
}
