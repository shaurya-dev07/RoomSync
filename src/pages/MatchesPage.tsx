import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle2,
  Heart,
  MapPin,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser } from "@/context/UserContext";
import { getInitials } from "@/data/chat";

interface MatchProfile {
  id: string;
  name: string;
  college: string;
  course: string;
  locality: string;
  budget: number;
  compatibility: number;
  tags: string[];
  bio: string;
  mutual: boolean;
}

const SAMPLE_MATCHES: MatchProfile[] = [
  {
    id: "student-ananya",
    name: "Ananya Kulkarni",
    college: "ABES EC",
    course: "B.Tech CSE • Year 2",
    locality: "Crossings Republik",
    budget: 8500,
    compatibility: 94,
    tags: ["Early Bird", "Veg", "Quiet Study"],
    bio: "Looking for a calm 2 BHK or double-sharing PG within walking distance of ABES EC.",
    mutual: true,
  },
  {
    id: "student-rohan",
    name: "Rohan Mehta",
    college: "KIET",
    course: "B.Tech IT • Year 3",
    locality: "Muradnagar",
    budget: 6000,
    compatibility: 91,
    tags: ["Early Bird", "Veg", "Non-smoker"],
    bio: "Prefers tidy study spaces, home-style meals, and morning routines.",
    mutual: true,
  },
  {
    id: "student-priya",
    name: "Priya Sharma",
    college: "Galgotias",
    course: "BBA • Year 2",
    locality: "Sector 17A, Greater Noida",
    budget: 9000,
    compatibility: 88,
    tags: ["Flexible Sleep", "Eggitarian", "Tidy"],
    bio: "Easy-going flatmate looking for a sunlit room near Pari Chowk or Sector 17A.",
    mutual: true,
  },
  {
    id: "student-arjun",
    name: "Arjun Nair",
    college: "NIET",
    course: "MCA • Year 1",
    locality: "Knowledge Park 2",
    budget: 8500,
    compatibility: 86,
    tags: ["Night Owl", "Non-Veg", "Library Study"],
    bio: "Clean desk, headphones on during late coding sessions, likes weekend football.",
    mutual: false,
  },
];

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function MatchesPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthLoading, preferences, openOrCreateConversation } = useUser();

  const [prefsStatus, setPrefsStatus] = useState<
    "checking" | "completed" | "incomplete"
  >("checking");
  const [matches, setMatches] = useState<MatchProfile[]>(SAMPLE_MATCHES);
  const [likedIds, setLikedIds] = useState<string[]>([
    "student-ananya",
    "student-rohan",
  ]);
  const [mutualModalMatch, setMutualModalMatch] = useState<MatchProfile | null>(
    null,
  );

  // Check whether the logged-in student has completed their preferences/onboarding
  useEffect(() => {
    if (isAuthLoading) return;
    if (!user.isLoggedIn) {
      setPrefsStatus("incomplete");
      return;
    }

    const localKey = user.email
      ? `roomsync_prefs_done_${user.email.toLowerCase()}`
      : "roomsync_prefs_done";
    const localDone =
      typeof window !== "undefined" &&
      window.localStorage.getItem(localKey) === "true";

    let cancelled = false;
    setPrefsStatus("checking");

    apiClient
      .get("/preferences/me")
      .then((res) => {
        if (cancelled) return;
        const pref = res.data?.preference;
        if (pref && typeof pref === "object") {
          setPrefsStatus("completed");
        } else if (localDone) {
          setPrefsStatus("completed");
        } else {
          setPrefsStatus("incomplete");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setPrefsStatus(localDone ? "completed" : "incomplete");
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, user.isLoggedIn, user.email]);

  useEffect(() => {
    if (!user.isLoggedIn || prefsStatus !== "completed") {
      return;
    }

    let cancelled = false;
    apiClient
      .get("/preferences/matches")
      .then((res) => {
        if (cancelled) return;
        const apiCandidates = Array.isArray(res.data?.matches)
          ? res.data.matches
          : [];

        if (apiCandidates.length < 3) {
          // Gracefully fall back to sample profiles when fewer than 3 real users exist.
          const mappedReal: MatchProfile[] = apiCandidates.map(
            (item: {
              user?: { _id?: string; name?: string; college?: string };
              preferences?: {
                campusArea?: string;
                city?: string;
                budget?: number;
                sleepSchedule?: string;
                foodHabit?: string;
                studyVibe?: string;
                bio?: string;
              } | null;
            }) => {
              const p = item.preferences;
              let score = 72;
              if (p?.sleepSchedule && p.sleepSchedule === preferences.sleepSchedule)
                score += 8;
              if (p?.foodHabit && p.foodHabit === preferences.foodHabit)
                score += 8;
              if (
                p?.budget &&
                Math.abs(p.budget - preferences.budget) <= 2000
              )
                score += 8;
              const tags = [p?.sleepSchedule, p?.foodHabit, p?.studyVibe].filter(
                Boolean,
              ) as string[];
              return {
                id: String(item.user?._id || Math.random()),
                name: item.user?.name || "Student",
                college: item.user?.college || p?.city || "NCR Campus",
                course: "Verified Student",
                locality: p?.campusArea || p?.city || "Near Campus",
                budget: p?.budget ?? 8000,
                compatibility: Math.min(98, score),
                tags: tags.length > 0 ? tags : ["Flexible"],
                bio:
                  p?.bio ||
                  "Looking for a compatible student roommate near campus.",
                mutual: true,
              };
            },
          );
          const mergedIds = new Set(mappedReal.map((m) => m.id));
          setMatches([
            ...mappedReal,
            ...SAMPLE_MATCHES.filter((s) => !mergedIds.has(s.id)),
          ]);
          return;
        }

        const mapped: MatchProfile[] = apiCandidates.map(
          (item: {
            user?: { _id?: string; name?: string; college?: string };
            preferences?: {
              campusArea?: string;
              city?: string;
              budget?: number;
              sleepSchedule?: string;
              foodHabit?: string;
              studyVibe?: string;
              bio?: string;
            } | null;
          }) => {
            const p = item.preferences;
            let score = 72;
            if (p?.sleepSchedule && p.sleepSchedule === preferences.sleepSchedule)
              score += 8;
            if (p?.foodHabit && p.foodHabit === preferences.foodHabit)
              score += 8;
            if (p?.budget && Math.abs(p.budget - preferences.budget) <= 2000)
              score += 8;
            const tags = [p?.sleepSchedule, p?.foodHabit, p?.studyVibe].filter(
              Boolean,
            ) as string[];
            return {
              id: String(item.user?._id || Math.random()),
              name: item.user?.name || "Student",
              college: item.user?.college || p?.city || "NCR Campus",
              course: "Verified Student",
              locality: p?.campusArea || p?.city || "Near Campus",
              budget: p?.budget ?? 8000,
              compatibility: Math.min(98, score),
              tags: tags.length > 0 ? tags : ["Flexible"],
              bio:
                p?.bio ||
                "Looking for a compatible student roommate near campus.",
              mutual: true,
            };
          },
        );
        setMatches(mapped);
      })
      .catch(() => {
        if (!cancelled) setMatches(SAMPLE_MATCHES);
      });

    return () => {
      cancelled = true;
    };
  }, [
    user.isLoggedIn,
    prefsStatus,
    preferences.sleepSchedule,
    preferences.foodHabit,
    preferences.budget,
  ]);

  const handleStartChat = async (match: MatchProfile) => {
    const conv = await openOrCreateConversation({
      type: "match",
      targetUser: {
        id: match.id,
        name: match.name,
        subtitle: `${match.compatibility}% Match • ${match.college}`,
      },
    });
    setMutualModalMatch(null);
    navigate(`/chat?tab=messages&conv=${conv.id}`);
  };

  const handleConnect = (match: MatchProfile) => {
    if (!likedIds.includes(match.id)) {
      setLikedIds((prev) => [...prev, match.id]);
    }
    if (match.mutual) {
      setMutualModalMatch(match);
    }
  };

  if (isAuthLoading || (user.isLoggedIn && prefsStatus === "checking")) {
    return (
      <div className="flex min-h-[52vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-8 animate-spin rounded-full border-2 border-[#A7F3D0] border-t-[#059669]" />
          <p className="text-sm font-medium text-[#4B5563]">
            Checking your roommate profile...
          </p>
        </div>
      </div>
    );
  }

  // Gate 1: Not logged in
  if (!user.isLoggedIn) {
    return (
      <div className="flex min-h-[56vh] w-full items-center justify-center py-6">
        <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border border-[#E2E8E5] bg-gradient-to-b from-[#FAF8F2] via-[#FFFFFF] to-[#ECFDF5]/60 px-6 py-12 text-center shadow-sm sm:px-10 sm:py-14">
          <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-[#059669] text-white shadow-lg shadow-[#059669]/20">
            <Users className="size-7" aria-hidden />
          </div>
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Sign in to find a roommate
          </h1>
          <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-[#4B5563] sm:text-base">
            Sign in and fill your preferences to see compatible roommate matches.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#059669] px-7 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
            >
              Sign in
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#E2E8E5] bg-white px-6 text-sm font-semibold text-[#111827] transition-colors hover:border-[#059669]/35 hover:bg-[#ECFDF5]/60"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Logged in as student, preferences not completed
  if (user.role === "student" && prefsStatus === "incomplete") {
    return (
      <div className="flex min-h-[56vh] w-full items-center justify-center py-6">
        <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border border-[#E2E8E5] bg-gradient-to-b from-[#FAF8F2] via-[#FFFFFF] to-[#ECFDF5]/60 px-6 py-12 text-center shadow-sm sm:px-10 sm:py-14">
          <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-[#059669] text-white shadow-lg shadow-[#059669]/20">
            <SlidersHorizontal className="size-7" aria-hidden />
          </div>
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Complete your preferences first
          </h1>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-[#4B5563] sm:text-base">
            Tell us your budget, lifestyle, and campus preferences so we can
            calculate your best matches.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/onboarding"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#059669] px-7 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
            >
              Fill Preferences
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#E2E8E5] bg-white px-6 text-sm font-semibold text-[#111827] transition-colors hover:border-[#059669]/35 hover:bg-[#ECFDF5]/60"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
            Roommates
          </p>
          <h1 className="mt-1.5 font-display text-[clamp(1.85rem,1.4rem+1.6vw,2.5rem)] font-bold tracking-tight text-[#111827]">
            Compatible roommate matches
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Ranked by sleep rhythm, food habits, campus area, and monthly rent.
          </p>
        </div>

        <Link
          to="/onboarding"
          className="inline-flex min-h-10 items-center rounded-full border border-[#E2E8E5] bg-white px-5 text-xs font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]"
        >
          Update preferences
        </Link>
      </header>

      <section
        aria-label="Roommate matches"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        {matches.map((match) => {
          const isConnected = likedIds.includes(match.id);
          return (
            <article
              key={match.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E8E5] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#059669]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] font-display text-sm font-bold text-[#059669]">
                      {getInitials(match.name)}
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#111827]">
                        {match.name}
                      </h2>
                      <p className="text-xs font-medium text-[#4B5563]">
                        {match.course}
                      </p>
                    </div>
                  </div>
                  <span className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
                    <Sparkles className="size-3" aria-hidden />
                    {match.compatibility}% Match
                  </span>
                </div>

                <p className="tabular-nums mt-3 flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-[#059669]" aria-hidden />
                    {match.college} • {match.locality}
                  </span>
                  <span className="font-semibold text-[#111827]">
                    • ₹{match.budget.toLocaleString("en-IN")}/mo
                  </span>
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                  {match.bio}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {match.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3 py-1 text-xs font-medium text-[#4B5563]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5 border-t border-[#E2E8E5] pt-4">
                <button
                  type="button"
                  onClick={() => handleConnect(match)}
                  className={`inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-colors ${
                    isConnected
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#E2E8E5] bg-white text-[#111827] hover:border-[#059669]/40"
                  }`}
                >
                  {isConnected ? (
                    <>
                      <CheckCircle2 className="size-3.5" aria-hidden />
                      <span>Matched</span>
                    </>
                  ) : (
                    <>
                      <Heart className="size-3.5" aria-hidden />
                      <span>Connect</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleStartChat(match)}
                  className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#059669] text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  <MessageSquare className="size-3.5" aria-hidden />
                  <span>Start Chat</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Mutual Match Modal */}
      <AnimatePresence>
        {mutualModalMatch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMutualModalMatch(null)}
              className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="mutual-match-title"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 10 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 10 }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative z-10 w-full max-w-sm rounded-2xl border border-[#E2E8E5] bg-white p-6 text-center shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setMutualModalMatch(null)}
                aria-label="Close modal"
                className="absolute right-4 top-4 flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <X className="size-4" aria-hidden />
              </button>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
                <Sparkles className="size-3.5" aria-hidden />
                Mutual Match
              </span>
              <div className="mx-auto mt-4 flex size-16 items-center justify-center rounded-full bg-[#ECFDF5] font-display text-lg font-bold text-[#059669]">
                {getInitials(mutualModalMatch.name)}
              </div>
              <h2
                id="mutual-match-title"
                className="mt-4 font-display text-xl font-bold text-[#111827]"
              >
                It&apos;s a match with {mutualModalMatch.name}
              </h2>
              <p className="tabular-nums mt-1.5 text-sm text-[#4B5563]">
                {mutualModalMatch.compatibility}% Match •{" "}
                {mutualModalMatch.college}
              </p>

              <button
                type="button"
                onClick={() => handleStartChat(mutualModalMatch)}
                className="mt-6 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
              >
                <MessageSquare className="size-4" aria-hidden />
                <span>Start Chat</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
