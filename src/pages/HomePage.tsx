import { useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Gauge,
  Heart,
  Home,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

// 12 vertical glass architectural columns in richer, fresh translucent emerald-mint
// and teal-sage bands (#A7F3D0/65, #6EE7B7/45, #99F6E4/55, #CCFBF1/70)
// with crisp white/60 edge highlights.
const ARCHITECTURAL_COLUMNS = [
  "bg-gradient-to-b from-[#A7F3D0]/65 via-[#A7F3D0]/35 to-transparent",
  "bg-gradient-to-b from-[#CCFBF1]/70 via-[#CCFBF1]/40 to-transparent",
  "bg-gradient-to-b from-[#6EE7B7]/45 via-[#6EE7B7]/25 to-transparent",
  "bg-gradient-to-b from-[#99F6E4]/55 via-[#99F6E4]/30 to-transparent",
  "bg-gradient-to-b from-[#A7F3D0]/65 via-[#A7F3D0]/35 to-transparent",
  "bg-gradient-to-b from-[#6EE7B7]/45 via-[#6EE7B7]/25 to-transparent",
  "bg-gradient-to-b from-[#CCFBF1]/70 via-[#CCFBF1]/40 to-transparent",
  "bg-gradient-to-b from-[#99F6E4]/55 via-[#99F6E4]/30 to-transparent",
  "bg-gradient-to-b from-[#A7F3D0]/65 via-[#A7F3D0]/35 to-transparent",
  "bg-gradient-to-b from-[#6EE7B7]/45 via-[#6EE7B7]/25 to-transparent",
  "bg-gradient-to-b from-[#99F6E4]/55 via-[#99F6E4]/30 to-transparent",
  "bg-gradient-to-b from-[#CCFBF1]/70 via-[#CCFBF1]/40 to-transparent",
] as const;

const HOW_IT_WORKS = [
  {
    step: 1,
    icon: UserCheck,
    title: "Build your profile",
    description:
      "Set your college, monthly budget, sleep schedule, and food habits in under a minute.",
  },
  {
    step: 2,
    icon: Compass,
    title: "Match & explore",
    description:
      "See compatibility scores, swipe on roommates, and browse verified PGs and flats nearby.",
  },
  {
    step: 3,
    icon: ShieldCheck,
    title: "Connect with confidence",
    description:
      "Chat only with mutual matches, shortlist rooms together, and move in stress-free.",
  },
] as const;

const FEATURES_GRID = [
  {
    icon: UserCheck,
    iconBg: "bg-[#059669]",
    title: "Student Profiles",
    description:
      "Set your budget, preferred locality, college, and daily lifestyle habits in one verified profile.",
  },
  {
    icon: Gauge,
    iconBg: "bg-[#F97316]",
    title: "Compatibility Score",
    description:
      "Smart percentage scoring across sleep schedule, food habits, cleanliness, and budget.",
  },
  {
    icon: Heart,
    iconBg: "bg-[#E11D48]",
    title: "Swipe Discovery",
    description:
      "Swipe through roommate recommendations and connect only when there's a mutual match.",
  },
  {
    icon: Home,
    iconBg: "bg-[#0284C7]",
    title: "PG & Flat Listings",
    description:
      "Discover student-friendly PGs and shared flats around your university with clear rent details.",
  },
  {
    icon: SlidersHorizontal,
    iconBg: "bg-[#10B981]",
    title: "Search & Filters",
    description:
      "Filter rooms and roommates by monthly budget, occupancy, distance to campus, and habits.",
  },
  {
    icon: MessageSquare,
    iconBg: "bg-[#0D9488]",
    title: "Real-Time Chat",
    description:
      "Send connection requests and chat instantly with mutual matches to finalize your stay.",
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "How are campus listings verified?",
    answer:
      "Every featured PG and shared flat is checked for accurate rent splits, deposit terms, walking distance to campus gates, and basic amenities before going live.",
  },
  {
    question: "Do I need a roommate before browsing flats?",
    answer:
      "No. You can explore Flats / PGs immediately or finish onboarding first to pair with compatible students who share your budget and routine.",
  },
  {
    question: "What goes into the compatibility score?",
    answer:
      "We weigh sleep timing, food preferences, cleanliness habits, guest comfort, and target monthly rent to surface realistic matches first.",
  },
  {
    question: "Is RoomSync free for students?",
    answer:
      "Creating a profile, browsing verified listings, viewing roommate matches, and messaging in Community are all free for students.",
  },
] as const;

export function HomePage() {
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const node = heroRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const xRatio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const yRatio = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    node.style.setProperty("--mx", `${(xRatio * 100).toFixed(1)}%`);
    node.style.setProperty("--my", `${(yRatio * 100).toFixed(1)}%`);
    const colIndex = Math.min(
      ARCHITECTURAL_COLUMNS.length - 1,
      Math.floor(xRatio * ARCHITECTURAL_COLUMNS.length),
    );
    setHoveredCol((prev) => (prev === colIndex ? prev : colIndex));
  };

  const handleMouseLeave = () => {
    const node = heroRef.current;
    if (node) {
      node.style.setProperty("--mx", "28%");
      node.style.setProperty("--my", "18%");
    }
    setHoveredCol(null);
  };

  const fadeUp = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: EASE_OUT },
        };

  return (
    <div className="flex w-full flex-col bg-[#FAFCFB]">
      {/* Architectural Product Hero */}
      <section
        ref={heroRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          {
            "--mx": "28%",
            "--my": "18%",
          } as React.CSSProperties
        }
        className="relative w-full overflow-x-clip border-b border-[#E2E8E5] bg-[#FAFCFB] pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20"
      >
        {/* Full-width vertical architectural columns background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="grid h-full w-full grid-cols-6 sm:grid-cols-10 lg:grid-cols-12">
            {ARCHITECTURAL_COLUMNS.map((columnClass, index) => {
              const isHovered = hoveredCol === index;
              const isAdjacent =
                hoveredCol !== null && Math.abs(hoveredCol - index) === 1;
              return (
                <div
                  key={index}
                  className={`relative h-full border-r border-white/60 last:border-r-0 transition-all duration-300 ease-out ${columnClass} ${
                    index >= 6 ? "hidden sm:block" : ""
                  } ${index >= 10 ? "sm:hidden lg:block" : ""} ${
                    isHovered
                      ? "brightness-110 saturate-125 bg-white/45 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.85)]"
                      : isAdjacent
                        ? "brightness-105 bg-white/20"
                        : ""
                  }`}
                >
                  {isHovered && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-1/2 w-1/3 -translate-x-1/2 bg-gradient-to-b from-white/75 via-white/35 to-transparent blur-[2px]"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Clearly visible cursor-reactive radial spotlight glow */}
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              background:
                "radial-gradient(500px circle at var(--mx) var(--my), rgba(255,255,255,0.65), rgba(255,255,255,0.22) 42%, transparent 72%)",
            }}
          />

          {/* Soft vertical fade into solid #FAFCFB */}
          <div
            className="absolute inset-x-0 bottom-0 h-[45%]"
            style={{
              background:
                "linear-gradient(to bottom, rgba(250,252,251,0) 0%, rgba(250,252,251,0.75) 55%, #FAFCFB 95%)",
            }}
          />
        </div>

        {/* Inner Hero Container */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-col px-4 sm:px-6">
          <div className="max-w-[700px]">
            <motion.div {...fadeUp(0)}>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#E2E8E5] bg-white/90 py-1 pl-1.5 pr-3.5 text-xs text-[#4B5563] shadow-xs backdrop-blur-sm">
                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#059669]">
                  New
                </span>
                <span className="font-medium text-[#111827]">
                  Campus-verified listings are live
                </span>
              </div>
            </motion.div>

            <motion.h1
              {...fadeUp(0.06)}
              className="mt-6 font-display text-[clamp(2.5rem,1.8rem+3.4vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#0F172A]"
            >
              <span className="block">Find your stay.</span>
              <span className="block">Find your people.</span>
            </motion.h1>

            <motion.p
              {...fadeUp(0.12)}
              className="mt-5 max-w-[52ch] text-base leading-relaxed text-[#4B5563] sm:text-lg"
            >
              The smarter way to discover verified PGs, flats, and roommates around your
              university.
            </motion.p>

            <motion.div
              {...fadeUp(0.18)}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                to="/onboarding"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#059669] px-6 text-sm font-medium text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
              >
                <span>Get started</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                to="/listings"
                className="inline-flex min-h-11 items-center rounded-full border border-[#E2E8E5] bg-white px-6 text-sm font-medium text-[#111827] transition-colors hover:bg-[#ECFDF5] hover:border-[#059669]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
              >
                Browse Flats / PGs
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works — 3-step horizontal stepper */}
      <section
        aria-labelledby="how-it-works-heading"
        className="w-full bg-[#ECFDF5]/65 py-16 sm:py-20"
      >
        <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6">
          <div className="mx-auto max-w-[580px] text-center">
            <h2
              id="how-it-works-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl"
            >
              How <span className="text-[#059669]">RoomSync</span> works
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] sm:text-base">
              Three simple steps to find your stay and your people
            </p>
          </div>

          <div className="relative mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {/* Dashed horizontal connector line behind icon tiles on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[16.666%] right-[16.666%] top-7 hidden border-t border-dashed border-[#059669]/35 md:block"
            />

            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative z-10 flex flex-col items-center text-center"
                >
                  <div className="relative inline-flex size-14 items-center justify-center rounded-2xl bg-[#059669] text-white shadow-lg shadow-[#059669]/20">
                    <Icon className="size-6" aria-hidden />
                    <span className="tabular-nums absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-[#F97316] text-xs font-bold text-white shadow-sm ring-2 ring-[#ECFDF5]">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-bold text-[#111827]">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-[#4B5563]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why students love RoomSync — 3x2 Feature Grid */}
      <section
        aria-labelledby="why-roomsync-heading"
        className="w-full bg-[#FAFCFB] py-16 sm:py-20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-[600px] text-center">
            <h2
              id="why-roomsync-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl"
            >
              Why students love <span className="text-[#059669]">RoomSync</span>
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] sm:text-base">
              Everything you need to find the right stay and roommate — in one platform
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES_GRID.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="flex flex-col rounded-2xl border border-[#E2E8E5] bg-[#FFFFFF] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#059669]/40"
                >
                  <div
                    className={`inline-flex size-12 items-center justify-center rounded-xl text-white shadow-sm ${feature.iconBg}`}
                  >
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-[#111827]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section
        aria-labelledby="faq-heading"
        className="w-full border-t border-[#E2E8E5] bg-[#FAFCFB]"
      >
        <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#111827]"
            >
              Common questions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
              Everything you need to know about verified listings, roommate compatibility, and
              getting started.
            </p>
          </div>

          <div className="flex flex-col divide-y divide-[#E2E8E5] rounded-2xl border border-[#E2E8E5] bg-white lg:col-span-8">
            {FAQ_ITEMS.map((item) => (
              <details key={item.question} className="group px-5 py-4 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-sm font-semibold text-[#111827] [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-[#4B5563] transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <p className="pb-1 pt-2.5 text-sm leading-relaxed text-[#4B5563]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
