import { PagePlaceholder } from "@/components/shared/PagePlaceholder";

export function ChatPage() {
  return (
    <PagePlaceholder
      eyebrow="Chat"
      title="Conversations & visit planning"
      description="Keep introductions, house-rule check-ins, and shared flat shortlists organized in one uncluttered inbox."
      metrics={[
        { label: "Active threads", value: "0", tone: "default" },
        { label: "Saved listings", value: "0", tone: "forest" },
        { label: "Match threshold", value: "80%+", tone: "terracotta" },
      ]}
      plannedItems={[
        "Clean two-pane thread list and message view designed for desktop and mobile",
        "Icebreaker prompts grounded in shared compatibility signals",
        "Inline listing cards to compare options and confirm tour timings",
        "Quick status chips for interested, touring, and matched",
      ]}
      primaryAction={{ label: "Find Matches", to: "/matches" }}
      secondaryAction={{ label: "Browse PGs & Flats", to: "/listings" }}
    />
  );
}
