import type { JSX, ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

// The canonical in-app content card — white surface, token border, 16px radius,
// standard card shadow. Layout (flex/grid/gap) is passed in via className.
export function Card({ children, className = "" }: Props): JSX.Element {
  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-6 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] ${className}`}
    >
      {children}
    </section>
  );
}
