import Image from "next/image";

import { FeatureList } from "@/components/homepage/FeatureList";

const items = [
  {
    title: "Find jobs that actually fit",
    description:
      "Search by title and location or paste a job link. Get matched roles you can quickly scan.",
    highlight: true,
  },
  {
    title: "Know the Company Before You Apply",
    description:
      "Stop guessing what a company is about. JobPilot browses their site and gives you everything you need to apply with confidence.",
  },
  {
    title: "Keep track of every application",
    description:
      "Keep a clear view of every job you've found, tailored. Your activity and progress all stay in one simple place.",
  },
];

export function Features() {
  return (
    <section className="w-full bg-surface">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-20 md:grid-cols-2 md:gap-16 md:px-8">
        <div>
          <h2 className="mb-8 text-3xl font-bold tracking-tight text-text-primary md:text-4xl">
            Manage Your Job Search With Ease
          </h2>
          <FeatureList items={items} accent="accent" />
        </div>

        <div className="rounded-2xl bg-surface-secondary p-6">
          <Image
            src="/images/jobs-lists.png"
            alt="Matched jobs list with match scores, salary estimates, and sources"
            width={2364}
            height={1778}
            className="h-auto w-full rounded-xl"
          />
        </div>
      </div>
    </section>
  );
}
