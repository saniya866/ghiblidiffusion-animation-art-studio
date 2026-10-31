import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/utils";

type BeforeAfterProps = {
  beforeUrl: string;
  afterUrl: string;
  className?: string;
};

/**
 * Draggable photo / artwork comparison. The artwork is clipped to the left of
 * the handle, so dragging right reveals more of the original photograph.
 */
export function BeforeAfter({ beforeUrl, afterUrl, className }: BeforeAfterProps) {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  const moveTo = useCallback((clientX: number) => {
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, next)));
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPosition((current) => Math.max(0, current - 4));
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setPosition((current) => Math.min(100, current + 4));
    }
  };

  return (
    <div
      ref={frameRef}
      className={cn("relative w-full touch-none overflow-hidden rounded-2xl bg-muted select-none", className)}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event.clientX);
      }}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        if (dragging) moveTo(event.clientX);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <img src={beforeUrl} alt="Your original photograph" className="absolute inset-0 h-full w-full object-contain" />
      <img
        src={afterUrl}
        alt="The generated artwork"
        className="absolute inset-0 h-full w-full object-contain"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      />

      <div
        className="absolute inset-y-0 w-px bg-background/90 shadow-[0_0_0_1px_rgba(0,0,0,0.12)]"
        style={{ left: `${position}%` }}
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label="Comparison position"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          onKeyDown={handleKeyDown}
          className="absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full border border-border bg-background text-[10px] font-semibold text-foreground shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ↔
        </div>
      </div>

      <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-foreground/75 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-background">
        Artwork
      </span>
      <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-foreground/75 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-background">
        Photo
      </span>
    </div>
  );
}
