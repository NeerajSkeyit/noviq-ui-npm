import { useCallback, useRef } from "react";

interface Position {
  x: number;
  width: number;
}

// Page tabs are often remounted on every route change, so the marker's last position is remembered
// per tab row, and it slides from there instead of jumping.
const lastPositions = new Map<string, Position>();

const READY = "nq-tabs-ready";

/**
 * Returns a ref for a `.nq-tabs` element. It keeps the marker (the row's `::after`) under whichever
 * tab has `nq-tab-active`, through selection changes, resizes and tabs appearing later.
 */
export function useTabIndicator(): (list: HTMLElement | null) => void {
  const detach = useRef<(() => void) | null>(null);

  return useCallback((list: HTMLElement | null) => {
    detach.current?.();
    detach.current = null;
    if (!list) return;

    const place = ({ x, width }: Position) => {
      list.style.setProperty("--nq-tab-x", `${x}px`);
      list.style.setProperty("--nq-tab-width", `${width}px`);
    };
    // Only touch the class when it changes, or the observer below would loop.
    const setReady = (ready: boolean) => {
      if (list.classList.contains(READY) !== ready) list.classList.toggle(READY, ready);
    };

    const move = () => {
      const active = list.querySelector<HTMLElement>(".nq-tab-active");
      if (!active || !active.offsetWidth) {
        setReady(false);
        place({ x: 0, width: 0 });
        return;
      }

      const key = list.textContent ?? "";
      const next = { x: active.offsetLeft, width: active.offsetWidth };
      if (!list.classList.contains(READY)) {
        place(lastPositions.get(key) ?? next);
        void list.offsetWidth; // apply the start position before transitions switch on
        setReady(true);
      }
      place(next);
      lastPositions.set(key, next);

      // Keep the selected tab in view when the row scrolls.
      if (next.x < list.scrollLeft) {
        list.scrollLeft = next.x;
      } else if (next.x + next.width > list.scrollLeft + list.clientWidth) {
        list.scrollLeft = next.x + next.width - list.clientWidth;
      }
    };

    const resizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(move);
    const observeSizes = () => {
      resizes?.observe(list);
      list.querySelectorAll(".nq-tab").forEach((tab) => resizes?.observe(tab));
    };
    const changes = new MutationObserver(() => {
      observeSizes();
      move();
    });
    changes.observe(list, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    observeSizes();
    move();

    detach.current = () => {
      resizes?.disconnect();
      changes.disconnect();
    };
  }, []);
}
