import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

type PlaceholderMetric = {
  label: string;
  value: string;
  tone?: "default" | "forest" | "terracotta";
};

type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  plannedItems: readonly string[];
  metrics?: readonly PlaceholderMetric[];
  primaryAction?: { label: string; to: string };
  secondaryAction?: { label: string; to: string };
};

export function PagePlaceholder({
  eyebrow,
  title,
  description,
  plannedItems,
  metrics,
  primaryAction,
  secondaryAction,
}: PagePlaceholderProps) {
  return (
    <section className="mx-auto w-full max-w-[760px]">
      <div className="mb-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-terracotta">
          {eyebrow}
        </p>
        <h1 className="text-[clamp(2rem,1.4rem+2.2vw,3rem)] font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          {description}
        </p>
      </div>

      {metrics && metrics.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="card-surface rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
              <p
                className={`tabular-nums mt-1.5 font-display text-2xl font-bold tracking-tight ${
                  metric.tone === "terracotta"
                    ? "text-terracotta"
                    : metric.tone === "forest"
                      ? "text-primary"
                      : "text-foreground"
                }`}
              >
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="card-surface rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Coming up on this view</h2>
          <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            Placeholder
          </span>
        </div>

        <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
          {plannedItems.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {(primaryAction || secondaryAction) && (
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6">
            {primaryAction && (
              <Link
                to={primaryAction.to}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>{primaryAction.label}</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
            {secondaryAction && (
              <Link
                to={secondaryAction.to}
                className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {secondaryAction.label}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
