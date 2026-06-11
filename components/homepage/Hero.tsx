import { CtaButtons } from "@/components/homepage/CtaButtons";

export function Hero() {
  return (
    <section className="w-full border-b border-border bg-surface bg-[radial-gradient(55%_70%_at_12%_10%,var(--color-accent-light),transparent_60%),radial-gradient(55%_70%_at_88%_10%,var(--color-info-light),transparent_60%)]">
      <div className="mx-auto max-w-[1280px] px-6 py-20 text-center md:px-8 md:py-28">
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-text-primary sm:text-5xl md:text-6xl">
          Job hunting is hard.
          <br />
          Your tools shouldn&rsquo;t be.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-text-secondary md:text-lg">
          Stop applying blind. JobPilot finds the jobs, researches the
          companies, and gives you everything you need to stand out.
        </p>
        <div className="mt-8">
          <CtaButtons location="hero" />
        </div>
      </div>
    </section>
  );
}
