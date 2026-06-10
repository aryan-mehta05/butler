import Image from "next/image";

export function DashboardPreview() {
  return (
    <section className="w-full bg-background">
      <div className="mx-auto max-w-[1100px] px-6 py-16 md:px-8">
        <Image
          src="/images/dashboard-demo.png"
          alt="JobPilot dashboard showing job stats, recent activity, and company research analytics"
          width={4788}
          height={2416}
          className="h-auto w-full rounded-xl border border-border shadow-[0px_20px_50px_-20px_rgba(16,24,40,0.25)]"
          priority
        />
      </div>
    </section>
  );
}
