"use client";

import type { JSX } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { trackCtaClicked } from "@/lib/analytics";

type Props = {
  align?: "start" | "center";
  location?: string;
};

export function CtaButtons({
  align = "center",
  location = "unknown",
}: Props): JSX.Element {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row ${
        align === "center" ? "justify-center" : "justify-start"
      }`}
    >
      <Button
        variant="dark"
        size="lg"
        href="/login"
        onClick={() => trackCtaClicked("Get Started", location)}
        icon={<Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}
        iconPosition="right"
      >
        Get Started
      </Button>
      <Button
        variant="secondary"
        size="lg"
        href="/login"
        onClick={() => trackCtaClicked("Find Your First Match", location)}
      >
        Find Your First Match
      </Button>
    </div>
  );
}
