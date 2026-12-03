import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface InfoTooltipProps {
  text: string;
  position?: "top" | "bottom";
}

/**
 * Shared accessible "?" helper popover (STANDARDS.md §2 & §3).
 * Portaled onto document.body and clamped to the viewport so sticky headers and
 * overflow-hidden cards never clip it. Supports hover, keyboard focus, touch tap,
 * outside-tap dismissal, and Escape.
 */
export function InfoTooltip({ text, position = "top" }: InfoTooltipProps) {
  const tipId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const visible = open || hovering;

  const place = useCallback(() => {
    const btn = btnRef.current;
    const tip = tipRef.current;
    if (!btn || !tip) return;
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(vw >= 640 ? 256 : 224, vw - 16);
    tip.style.width = `${width}px`;
    const h = tip.offsetHeight;
    const gap = 8;
    const fitsAbove = r.top - h - gap >= 0;
    const fitsBelow = r.bottom + h + gap <= vh;
    const side =
      position === "top"
        ? fitsAbove || !fitsBelow
          ? "top"
          : "bottom"
        : fitsBelow || !fitsAbove
          ? "bottom"
          : "top";
    const top = side === "top" ? r.top - h - gap : r.bottom + gap;
    const center = r.left + r.width / 2;
    const left = Math.max(8, Math.min(center - width / 2, vw - width - 8));
    setCoords((c) => (c.top === top && c.left === left ? c : { top, left }));
  }, [position]);

  useLayoutEffect(() => {
    if (visible) place();
  }, [visible, text, place]);

  useEffect(() => {
    if (!visible) return;
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [visible, place]);

  useEffect(() => {
    if (!visible) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!btnRef.current?.contains(target) && !tipRef.current?.contains(target)) {
        setOpen(false);
        setHovering(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setHovering(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label="More information"
        aria-describedby={tipId}
        aria-expanded={open}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setHovering(true)}
        onBlur={() => setHovering(false)}
        onClick={() => {
          // Clear hover on tap so a second tap closes the popover cleanly on touch screens.
          setHovering(false);
          setOpen((o) => !o);
        }}
        className="tap-hitbox relative inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 hover:text-cyan-300 cursor-help leading-none align-middle shrink-0"
      >
        ?
      </button>
      {createPortal(
        <span
          id={tipId}
          ref={tipRef}
          role="tooltip"
          style={{
            top: coords.top,
            left: coords.left,
            visibility: visible ? "visible" : "hidden",
            opacity: visible ? 1 : 0,
          }}
          className="pointer-events-none fixed z-[70] p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-normal normal-case leading-snug text-slate-200 shadow-2xl text-left transition-opacity duration-150"
        >
          {text}
        </span>,
        document.body
      )}
    </>
  );
}
