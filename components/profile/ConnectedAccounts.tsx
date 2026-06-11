import type { JSX } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

// LinkedIn's wordmark glyph. lucide dropped its brand icons (no `Linkedin`
// export), so this brand logo is an allowed inline-SVG exception — it uses the
// token color via currentColor, never a raw brand hex.
function LinkedInGlyph(): JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-6 w-6"
    >
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

// UI only for now — the OAuth connect, job import, and apply-via-account flows
// land in the LinkedIn Integration feature (see build-plan.md).
export function ConnectedAccounts(): JSX.Element {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-text-primary">
          Connected Accounts
        </h2>
        <p className="text-sm text-text-secondary">
          Connect your LinkedIn to let the agent handle manual apply with
          LinkedIn workflows.
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-linkedin-light text-linkedin">
            <LinkedInGlyph />
          </span>
          <div className="flex flex-col">
            <p className="text-sm font-medium text-text-primary">LinkedIn</p>
            <p className="text-xs text-text-muted">Not connected</p>
          </div>
        </div>
        <Button variant="linkedin" type="button">
          Connect LinkedIn
        </Button>
      </div>
    </Card>
  );
}
