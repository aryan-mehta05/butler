import type { JSX } from "react";
import { FindJobsView } from "@/components/find-jobs/FindJobsView";

// Find Jobs page (feature 10). The interactive search + results live in the
// FindJobsView client container; this stays a thin server shell.
export default function FindJobsPage(): JSX.Element {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-6 py-8 md:px-8">
        <h1 className="sr-only">Find Jobs</h1>
        <FindJobsView />
      </div>
    </main>
  );
}
