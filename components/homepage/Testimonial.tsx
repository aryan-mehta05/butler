import Image from "next/image";

export function Testimonial() {
  return (
    <section className="w-full bg-surface">
      <div className="mx-auto max-w-3xl px-6 py-24 text-center md:px-8">
        <p className="text-xs font-medium uppercase tracking-wider text-accent">
          Success Stories
        </p>
        <blockquote className="mt-6 text-2xl font-semibold leading-snug text-text-primary md:text-3xl">
          &ldquo;I used to spend my evenings copy-pasting resumes. Now I open my
          dashboard to see interviews waiting. It feels like cheating. Had 3
          offers on the table simultaneously.&rdquo;
        </blockquote>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Image
            src="/images/user-icon.png"
            alt="Tom Wilson"
            width={40}
            height={40}
            className="h-10 w-10 rounded-full"
          />
          <div className="text-left">
            <p className="text-sm font-medium text-text-primary">Tom Wilson</p>
            <p className="text-xs text-text-muted">Junior Developer</p>
          </div>
        </div>
      </div>
    </section>
  );
}
