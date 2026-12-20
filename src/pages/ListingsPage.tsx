import { PagePlaceholder } from "@/components/shared/PagePlaceholder";

export function ListingsPage() {
  return (
    <PagePlaceholder
      eyebrow="PGs & Flats"
      title="Verified shared spaces"
      description="Browse calm, honest listings for PGs and shared apartments with clear monthly rent breakdowns, deposits, and house policies."
      metrics={[
        { label: "Median rent", value: "₹14,500", tone: "forest" },
        { label: "Avg. deposit", value: "₹30,000", tone: "default" },
        { label: "Roommate fit", value: "89%", tone: "terracotta" },
      ]}
      plannedItems={[
        "Split-cost rent breakdowns using tabular numerals for fast scanning",
        "Property type toggles for PGs, co-living, and shared 2BHK / 3BHK flats",
        "Transparent rules for curfew, visitors, cooking, and utility splits",
        "Save and share shortlisted spaces directly inside roommate chats",
      ]}
      primaryAction={{ label: "Open Chat", to: "/chat" }}
      secondaryAction={{ label: "View Matches", to: "/matches" }}
    />
  );
}
