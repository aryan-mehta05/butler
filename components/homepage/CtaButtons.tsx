import Link from "next/link";

type Props = {
  align?: "start" | "center";
};

export function CtaButtons({ align = "center" }: Props) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row ${
        align === "center" ? "justify-center" : "justify-start"
      }`}
    >
      <Link
        href="/login"
        className="inline-flex items-center justify-center gap-2 rounded-md bg-overlay-dark px-5 py-2.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
      >
        Get Started
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M1 0.5v9l8-4.5z" />
        </svg>
      </Link>
      <Link
        href="/login"
        className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary"
      >
        Find Your First Match
      </Link>
    </div>
  );
}
