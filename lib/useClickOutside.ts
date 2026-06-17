"use client";

import { useEffect, type RefObject } from "react";

// Calls `onOutside` when a pointerdown/touch happens outside the ref element.
// Used to dismiss the popovers (combobox, multiselect, country, date picker).
export function useClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onOutside: () => void,
  active: boolean,
): void {
  useEffect(() => {
    if (!active) return;

    const handler = (event: MouseEvent | TouchEvent): void => {
      const el = ref.current;
      if (el && !el.contains(event.target as Node)) onOutside();
    };

    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [ref, onOutside, active]);
}
