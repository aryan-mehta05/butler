import type { JSX } from "react";
import { SearchControls } from "@/components/find-jobs/SearchControls";
import { JobFilters } from "@/components/find-jobs/JobFilters";
import { JobsTable } from "@/components/find-jobs/JobsTable";
import { JobsPagination } from "@/components/find-jobs/JobsPagination";
import type { Job } from "@/types";

// Mock listings for the feature-09 UI. Replaced by real Adzuna + DB data in
// features 10/11.
const MOCK_JOBS: Job[] = [
  {
    id: "1",
    company: "Vercel",
    title: "Senior Frontend Engineer",
    location: "Remote",
    salary: "$160k - $200k",
    matchScore: 94,
    source: "search",
    foundAt: "2 hours ago",
  },
  {
    id: "2",
    company: "Stripe",
    title: "Staff UI Engineer",
    location: "Remote",
    salary: "$180k - $240k",
    matchScore: 88,
    source: "search",
    foundAt: "Yesterday",
  },
  {
    id: "3",
    company: "Linear",
    title: "Product Engineer",
    location: "Remote",
    salary: "$150k - $190k",
    matchScore: 96,
    source: "search",
    foundAt: "Yesterday",
  },
  {
    id: "4",
    company: "Notion",
    title: "Frontend Developer",
    location: "Remote",
    salary: "$130k - $170k",
    matchScore: 72,
    source: "search",
    foundAt: "2 days ago",
  },
  {
    id: "5",
    company: "OpenAI",
    title: "Design Engineer",
    location: "Remote",
    salary: "$200k - $280k",
    matchScore: 91,
    source: "search",
    foundAt: "3 days ago",
  },
  {
    id: "6",
    company: "Figma",
    title: "Software Engineer, Editor",
    location: "Remote",
    salary: "$170k - $220k",
    matchScore: 85,
    source: "search",
    foundAt: "4 days ago",
  },
];

export default function FindJobsPage(): JSX.Element {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-6 py-8 md:px-8">
        <h1 className="sr-only">Find Jobs</h1>
        <div className="flex flex-col gap-6">
          <SearchControls />
          <JobFilters />
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0px_1px_3px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]">
            <JobsTable jobs={MOCK_JOBS} />
            <JobsPagination from={1} to={6} total={24} />
          </div>
          <p className="text-center text-xs text-text-muted">Jobs by Adzuna</p>
        </div>
      </div>
    </main>
  );
}
