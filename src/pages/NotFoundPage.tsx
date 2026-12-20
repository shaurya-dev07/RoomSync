import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-[560px] py-8">
      <p className="tabular-nums text-xs font-semibold uppercase tracking-[0.12em] text-terracotta">
        404
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        This page doesn&apos;t exist.
      </h1>
      <p className="mt-3 text-base text-muted-foreground">
        Head back home to continue exploring roommate matches and shared flats.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        <span>Back to Home</span>
      </Link>
    </section>
  );
}
