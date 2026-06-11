import type { JSX } from "react";

type Props = {
  title: string;
  phase: string;
};

export function ComingSoon({ title, phase }: Props): JSX.Element {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 bg-background px-6 py-16 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-text-primary">
        {title}
      </h1>
      <p className="text-sm text-text-secondary">Coming in {phase}.</p>
    </main>
  );
}
