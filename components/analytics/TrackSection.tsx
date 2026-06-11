"use client";

import { useEffect, useRef, type JSX, type ReactNode } from "react";
import { trackHomepageSectionViewed } from "@/lib/analytics";

type Props = {
  section: string;
  children: ReactNode;
};

export function TrackSection({ section, children }: Props): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const fired = useRef(false);

  // Synchronizing with a browser API (IntersectionObserver) — fires the
  // section-viewed event once, the first time the section scrolls into view.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // threshold 0 + a bottom rootMargin fires as soon as the section's top
    // rises into the lower 15% of the viewport — height-independent, so a
    // section taller than the viewport still registers (a fixed ratio like 0.4
    // could never be reached on a tall section).
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !fired.current) {
            fired.current = true;
            trackHomepageSectionViewed(section);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [section]);

  return <div ref={ref}>{children}</div>;
}
