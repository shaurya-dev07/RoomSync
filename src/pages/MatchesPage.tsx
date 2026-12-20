import { PagePlaceholder } from "@/components/shared/PagePlaceholder";

export function MatchesPage() {
  return (
    <PagePlaceholder
      eyebrow="Matches"
      title="Compatible roommate matches"
      description="Curated profiles ranked by shared habits, budget overlap, and preferred localities — ready for transparent side-by-side comparison."
      metrics={[
        { label: "Top compatibility", value: "94%", tone: "terracotta" },
        { label: "Sample budget band", value: "₹12k–18k", tone: "default" },
        { label: "Verified profiles", value: "18", tone: "forest" },
      ]}
      plannedItems={[
        "Editorial match cards with compatibility % badges and habit overlap tags",
        "Filters for budget, neighborhood, move-in date, and lifestyle preferences",
        "Detailed breakdown modal showing where habits align or differ",
        "One-click shortlist and message handoff into Chat",
      ]}
      primaryAction={{ label: "Browse PGs & Flats", to: "/listings" }}
      secondaryAction={{ label: "Update preferences", to: "/onboarding" }}
    />
  );
}
