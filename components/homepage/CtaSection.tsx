import { CtaButtons } from "@/components/homepage/CtaButtons";

export function CtaSection() {
  return (
    <section className="w-full border-t border-border bg-surface bg-[radial-gradient(60%_80%_at_15%_20%,var(--color-accent-light),transparent_60%),radial-gradient(60%_80%_at_85%_20%,var(--color-info-light),transparent_60%)]">
      <div className="mx-auto max-w-[1280px] px-6 py-24 text-center md:px-8">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold leading-tight tracking-tight text-text-primary md:text-4xl">
          Your next job search can feel a lot less overwhelming
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base text-text-secondary md:text-lg">
          Set up your profile, upload your resume, and start finding matches in
          minutes.
        </p>
        <div className="mt-8">
          <CtaButtons location="cta_section" />
        </div>
      </div>
    </section>
  );
}
