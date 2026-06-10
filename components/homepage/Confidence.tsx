import Image from "next/image";

import { FeatureList } from "@/components/homepage/FeatureList";

const items = [
  {
    title: "Understand your match score",
    description:
      "See how your profile lines up with each role before you apply. Get a clear breakdown of what fits and what's missing.",
  },
  {
    title: "AI-Powered Job Matching",
    description:
      "Stop guessing which jobs are worth applying to. JobPilot scores every role against your actual skills so you focus on the ones that matter.",
    highlight: true,
  },
  {
    title: "Focus on the right roles",
    description:
      "Filter out low fit jobs and stay on the ones that actually matter. Spend less time sorting and more time applying.",
  },
];

export function Confidence() {
  return (
    <section className="w-full bg-background">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-20 md:grid-cols-2 md:gap-16 md:px-8">
        <div className="order-2 rounded-2xl bg-surface p-6 shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:order-1">
          <Image
            src="/images/agnet-log.png"
            alt="JobPilot agent log showing the agent finding, filtering, and tailoring applications"
            width={2144}
            height={1656}
            className="h-auto w-full rounded-xl"
          />
        </div>

        <div className="order-1 md:order-2">
          <h2 className="mb-8 text-3xl font-bold tracking-tight text-text-primary md:text-4xl">
            Apply With More Confidence, Every Time
          </h2>
          <FeatureList items={items} accent="success" />
        </div>
      </div>
    </section>
  );
}
