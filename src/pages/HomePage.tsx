import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Compass,
  Gauge,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser } from "@/context/UserContext";
import { INITIAL_LISTINGS, type ApiListingDoc } from "@/data/listings";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

// 12 vertical glass columns fading from soft emerald/mint/teal into clean cream/white
const GLASS_COLUMNS = [
  "from-[#A7F3D0]/60 via-[#D1FAE5]/35 to-[#FAF8F2]/10",
  "from-[#99F6E4]/55 via-[#CCFBF1]/30 to-[#FAF8F2]/10",
  "from-[#6EE7B7]/50 via-[#D1FAE5]/32 to-[#FAF8F2]/10",
  "from-[#A7F3D0]/55 via-[#ECFDF5]/35 to-[#FAF8F2]/10",
  "from-[#5EEAD4]/40 via-[#CCFBF1]/28 to-[#FAF8F2]/10",
  "from-[#6EE7B7]/48 via-[#D1FAE5]/30 to-[#FAF8F2]/10",
  "from-[#99F6E4]/52 via-[#ECFDF5]/32 to-[#FAF8F2]/10",
  "from-[#6EE7B7]/45 via-[#D1FAE5]/30 to-[#FAF8F2]/10",
  "from-[#A7F3D0]/58 via-[#CCFBF1]/32 to-[#FAF8F2]/10",
  "from-[#5EEAD4]/42 via-[#D1FAE5]/28 to-[#FAF8F2]/10",
  "from-[#99F6E4]/54 via-[#ECFDF5]/32 to-[#FAF8F2]/10",
  "from-[#A7F3D0]/60 via-[#D1FAE5]/35 to-[#FAF8F2]/10",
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

const DEFAULT_FALLBACK_STATS = {
  campuses: new Set(INITIAL_LISTINGS.map((l) => l.college)).size,
  properties: INITIAL_LISTINGS.length,
  students: 4,
  areas: new Set(INITIAL_LISTINGS.map((l) => l.locality)).size,
};

export function HomePage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user } = useUser();

  const [query, setQuery] = useState("");
  const [brokeragePct, setBrokeragePct] = useState(() =>
    prefersReducedMotion ? 0 : 100,
  );
  const [stats, setStats] = useState(DEFAULT_FALLBACK_STATS);
  const [popularChips, setPopularChips] = useState<string[]>([]);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 22 });

  // Reverse 100 -> 0% brokerage counter using requestAnimationFrame (~1.4s ease-out)
  useEffect(() => {
    if (prefersReducedMotion) {
      setBrokeragePct(0);
      return;
    }

    const duration = 1400;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out so it slows down cleanly right as it hits 0%
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(100 * (1 - eased));
      setBrokeragePct(nextVal);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [prefersReducedMotion]);

  // Pull live campus/property/area counts from backend API when available
  useEffect(() => {
    let cancelled = false;
    apiClient
      .get("/listings")
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.listings)
          ? (res.data.listings as ApiListingDoc[])
          : [];
        if (docs.length === 0) {
          setPopularChips([]);
          return;
        }

        const campusCount = new Set(
          docs.map((d) => d.college).filter(Boolean),
        ).size;
        const areaCount = new Set(
          docs.map((d) => d.area || d.address).filter(Boolean),
        ).size;

        const seen = new Set<string>();
        const chips: string[] = [];
        const addChip = (raw?: string) => {
          const val = raw?.trim();
          if (!val) return;
          const key = val.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          chips.push(val);
        };
        for (const d of docs) addChip(d.college);
        setPopularChips(chips);

        setStats((prev) => ({
          campuses: campusCount || prev.campuses,
          properties: docs.length,
          students: prev.students,
          areas: areaCount || prev.areas,
        }));
      })
      .catch(() => {
        // Keep RoomSync fallback counts if API is unreachable
      });

    if (user.isLoggedIn) {
      apiClient
        .get("/preferences/matches")
        .then((res) => {
          if (cancelled) return;
          const matches = Array.isArray(res.data?.matches)
            ? res.data.matches
            : [];
          if (matches.length > 0) {
            setStats((prev) => ({
              ...prev,
              students: matches.length + 1,
            }));
          }
        })
        .catch(() => {
          // Keep fallback student count
        });
    }

    return () => {
      cancelled = true;
    };
  }, [user.isLoggedIn]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/listings?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/listings");
    }
  };

  const handleChipClick = (chip: string) => {
    navigate(`/listings?q=${encodeURIComponent(chip)}`);
  };

  const fadeUp = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: EASE_OUT },
        };

  const studentCardHref = user.isLoggedIn
    ? user.role === "owner"
      ? "/owner/dashboard"
      : "/matches"
    : "/matches";

  const statCards = [
    {
      icon: GraduationCap,
      value: `${stats.campuses}`,
      label: "Campuses & Universities",
      cta: "Explore campuses →",
      to: "/listings",
    },
    {
      icon: Building2,
      value: `${stats.properties}`,
      label: "Verified Properties",
      cta: "Browse every stay →",
      to: "/listings",
    },
    {
      icon: Users,
      value: `${stats.students}`,
      label: "Active Students",
      cta: "Your dashboard →",
      to: studentCardHref,
    },
    {
      icon: MapPin,
      value: `${stats.areas}`,
      label: "Areas & Localities",
      cta: "Browse areas →",
      to: "/listings",
    },
  ] as const;

  return (
    <div className="flex w-full flex-col bg-[#FAFCFB]">
      {/* Interactive 12-Column Vertical Glass Hero */}
      <section
        onMouseMove={(e) => {
          if (prefersReducedMotion) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          setPointerPos({ x, y });
        }}
        onMouseLeave={() => setHoveredCol(null)}
        className="relative flex min-h-[calc(100vh-64px)] w-full flex-col justify-center overflow-hidden border-b border-[#E2E8E5] bg-gradient-to-b from-[#E6F7EE] via-[#F2FBF6] to-[#FAF8F2] py-12 sm:py-16"
      >
        {/* 12 Interactive Vertical Glass Columns */}
        <div
          aria-hidden="true"
          className="pointer-events-auto absolute inset-0 z-0 flex w-full"
        >
          {GLASS_COLUMNS.map((gradientClass, idx) => {
            const isActive = hoveredCol === idx;
            const isNear = hoveredCol !== null && Math.abs(hoveredCol - idx) === 1;
            return (
              <div
                key={idx}
                onMouseEnter={() => {
                  if (!prefersReducedMotion) setHoveredCol(idx);
                }}
                className={`relative h-full flex-1 border-r border-white/55 bg-gradient-to-b last:border-r-0 backdrop-blur-[2px] transition-all duration-300 ease-out ${gradientClass} ${
                  isActive
                    ? "-translate-y-2 scale-y-[1.02] brightness-110 saturate-125 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_0_28px_rgba(5,150,105,0.16)]"
                    : isNear
                      ? "-translate-y-1 brightness-105 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"
                      : "shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                }`}
              >
                {/* Crisp top inner glass sheen on hover */}
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-white/70 via-white/20 to-transparent transition-opacity duration-300 ease-out ${
                    isActive ? "opacity-100" : isNear ? "opacity-55" : "opacity-25"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Soft pointer-tracking light highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
          style={{
            background: `radial-gradient(560px circle at ${pointerPos.x.toFixed(1)}% ${pointerPos.y.toFixed(1)}%, rgba(255,255,255,0.52), rgba(16,185,129,0.08) 42%, transparent 72%)`,
          }}
        />

        {/* Smooth bottom fade into cream/white so there's no harsh cutoff */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-32 bg-gradient-to-t from-[#FAF8F2] via-[#FAF8F2]/60 to-transparent"
        />

        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1040px] flex-col items-center px-4 text-center sm:px-6">
          {/* Large bold centered heading */}
          <motion.h1
            {...fadeUp(0)}
            className="font-display text-[clamp(2.5rem,1.7rem+3.8vw,4.35rem)] font-extrabold leading-[1.04] tracking-[-0.035em]"
          >
            <span className="block text-[#059669]">Find your stay.</span>
            <span className="block text-[#111827]">Find your people.</span>
          </motion.h1>

          {/* Prominent 0% Brokerage Reverse Counter Row */}
          <motion.div
            {...fadeUp(0.08)}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:gap-5"
          >
            <span
              aria-label="0% brokerage for students"
              className="tabular-nums font-display text-[clamp(3.25rem,2.4rem+3.8vw,5rem)] font-extrabold leading-none tracking-[-0.04em] text-[#059669]"
            >
              {brokeragePct}%
            </span>
            <div className="flex flex-col items-start text-left">
              <span className="font-display text-lg font-extrabold leading-tight text-[#111827] sm:text-xl">
                Brokerage.
              </span>
              <span className="font-display text-lg font-extrabold leading-tight text-[#111827] sm:text-xl">
                For Students.
              </span>
              <span className="mt-0.5 text-xs font-medium text-[#4B5563] sm:text-[13px]">
                You Pay Nothing — Always Free.
              </span>
            </div>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            {...fadeUp(0.14)}
            className="mt-5 max-w-[56ch] text-sm leading-relaxed text-[#4B5563] sm:text-base lg:text-lg"
          >
            The smarter way to discover verified PGs, flats, and roommates around
            your university.
          </motion.p>

          {/* Rounded Search Bar */}
          <motion.form
            {...fadeUp(0.2)}
            onSubmit={handleSearch}
            role="search"
            aria-label="Search student stays"
            className="pointer-events-auto mt-7 flex w-full max-w-[660px] items-center gap-2 rounded-full border border-[#D7E2DC] bg-white p-1.5 pl-4 shadow-[0_12px_32px_-16px_rgba(5,150,105,0.22)] focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15 sm:pl-5"
          >
            <Search
              aria-hidden
              className="size-4 shrink-0 text-[#6B7280] sm:size-5"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by university, college, or city..."
              aria-label="Search by university, college, or city"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none sm:text-[15px]"
            />
            <button
              type="submit"
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] sm:min-h-11 sm:px-7"
            >
              Search
            </button>
          </motion.form>

          {/* Popular Campus Chips (college names from real listings) */}
          {popularChips.length > 0 && (
            <motion.div
              {...fadeUp(0.24)}
              className="pointer-events-auto mt-5 flex max-w-[820px] flex-wrap items-center justify-center gap-2"
            >
              <span className="mr-1 text-xs font-semibold text-[#4B5563]">
                Popular:
              </span>
              {popularChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className="cursor-pointer rounded-full border border-[#D7E2DC] bg-white/85 px-3 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#059669] hover:bg-[#ECFDF5] hover:text-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
                >
                  {chip}
                </button>
              ))}
            </motion.div>
          )}

          {/* Trust Strip */}
          <motion.div
            {...fadeUp(0.28)}
            className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#4B5563]"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="size-3.5 text-[#059669]"
                aria-hidden
              />
              Verified listings
            </span>
            <span aria-hidden className="text-[#CBD5D0]">
              •
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="size-3.5 text-[#059669]"
                aria-hidden
              />
              ID-checked reviews
            </span>
            <span aria-hidden className="text-[#CBD5D0]">
              •
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-[#059669]" aria-hidden />
              Free for students
            </span>
          </motion.div>

          {/* 4 Compact Stat Cards */}
          <motion.div
            {...fadeUp(0.34)}
            className="pointer-events-auto mt-10 grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group flex flex-col items-start rounded-2xl border border-[#DCE8E1] bg-white/95 p-5 text-left shadow-xs backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#059669]/45 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="tabular-nums font-display text-2xl font-extrabold tracking-tight text-[#111827] sm:text-[28px]">
                      {card.value}
                    </span>
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                      <Icon className="size-4" aria-hidden />
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#4B5563]">
                    {card.label}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#059669] transition-transform group-hover:translate-x-0.5">
                    {card.cta}
                  </span>
                </Link>
              );
            })}
          </motion.div>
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
