"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  "label[for]",
  '[role="button"]',
  '[role="link"]',
  "[data-cursor]",
].join(", ");
const ARROW_SELECTOR = "[data-cursor-arrow]";
const ARROW_CONTAINER_SELECTOR = "[data-cursor-arrow-container]";

export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = dotRef.current!;
    const ring = ringRef.current!;
    let x = -100;
    let y = -100;
    let ringX = -100;
    let ringY = -100;
    let scale = 1;
    let targetScale = 1;
    let pressed = false;
    let visible = false;
    let activeArrowTarget: Element | null = null;
    let arrowAngle = 0;
    let raf = 0;

    const setInteractiveTarget = (target: Element | null) => {
      targetScale = target ? 2.4 : 1;
      activeArrowTarget = target?.matches(ARROW_SELECTOR)
        ? target.closest(ARROW_CONTAINER_SELECTOR) ?? target
        : null;
      dot.classList.toggle(
        "cursor-dot--interactive",
        Boolean(activeArrowTarget),
      );
    };

    const onMove = (e: MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        ringX = x;
        ringY = y;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
      const interactive = (e.target as Element | null)?.closest?.(
        INTERACTIVE_SELECTOR,
      ) ?? null;
      setInteractiveTarget(interactive);
    };
    const onScroll = () => {
      const interactive = document
        .elementFromPoint(x, y)
        ?.closest(INTERACTIVE_SELECTOR) ?? null;
      setInteractiveTarget(interactive);
    };
    const onDown = () => (pressed = true);
    const onUp = () => (pressed = false);
    const onLeave = () => {
      visible = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      setInteractiveTarget(null);
    };

    const loop = () => {
      if (activeArrowTarget) {
        const rect = activeArrowTarget.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - x;
        const dy = rect.top + rect.height / 2 - y;

        if (Math.hypot(dx, dy) > 0.5) {
          const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 45;
          arrowAngle =
            rawAngle + Math.round((arrowAngle - rawAngle) / 360) * 360;
          dot.style.setProperty("--cursor-arrow-angle", `${arrowAngle}deg`);
        }
      }

      ringX += (x - ringX) * 0.16;
      ringY += (y - ringY) * 0.16;
      scale += ((pressed ? targetScale * 0.75 : targetScale) - scale) * 0.18;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%) scale(${scale})`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    document.documentElement.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden>
      <div ref={dotRef} className="cursor-dot">
        <span className="cursor-dot-core" />
        <span className="cursor-arrow-direction">
          <svg className="cursor-arrow" viewBox="0 0 24 24" fill="none">
            <path
              className="cursor-arrow-line"
              d="M5.5 18.5 18.5 5.5M9 5.5h9.5V15"
              pathLength="1"
            />
          </svg>
        </span>
      </div>
      <div ref={ringRef} className="cursor-ring" />
    </div>
  );
}
