import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { TrackSection } from "@/components/analytics/TrackSection";
import { Confidence } from "@/components/homepage/Confidence";
import { CtaSection } from "@/components/homepage/CtaSection";
import { DashboardPreview } from "@/components/homepage/DashboardPreview";
import { Features } from "@/components/homepage/Features";
import { Hero } from "@/components/homepage/Hero";
import { Testimonial } from "@/components/homepage/Testimonial";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <TrackSection section="dashboard_preview">
          <DashboardPreview />
        </TrackSection>
        <TrackSection section="features">
          <Features />
        </TrackSection>
        <TrackSection section="confidence">
          <Confidence />
        </TrackSection>
        <TrackSection section="testimonial">
          <Testimonial />
        </TrackSection>
        <TrackSection section="cta_section">
          <CtaSection />
        </TrackSection>
      </main>
      <Footer />
    </>
  );
}
