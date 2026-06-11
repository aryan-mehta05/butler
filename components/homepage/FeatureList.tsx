import type { JSX } from "react";
import type { FeatureItem } from "@/types";

type Props = {
  items: FeatureItem[];
  accent: "accent" | "success";
};

export function FeatureList({ items, accent }: Props): JSX.Element {
  const barColor = accent === "accent" ? "border-l-accent" : "border-l-success";

  return (
    <div className="flex flex-col">
      {items.map((item) => (
        <div
          key={item.title}
          className={`border-t border-border border-l-2 py-6 pl-5 first:border-t-0 ${
            item.highlight ? barColor : "border-l-transparent"
          }`}
        >
          <h3 className="text-lg font-semibold text-text-primary">
            {item.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}
