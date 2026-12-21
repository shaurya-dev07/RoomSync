import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser, type UserPreferences } from "@/context/UserContext";

const TOTAL_STEPS = 4;
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CITIES = ["Ghaziabad", "Noida", "Bengaluru", "Pune"] as const;
const MOVE_IN_OPTIONS = ["Immediate", "Next Month", "Within 3 Months"] as const;
const SLEEP_OPTIONS = ["Early Bird", "Night Owl", "Flexible"] as const;
const STUDY_OPTIONS = ["Quiet Room", "Light Music", "Library / Outside"] as const;
const FOOD_OPTIONS = ["Veg", "Non-Veg", "Eggitarian"] as const;
const CLEANLINESS_LEVELS = [
  { value: 1, label: "Relaxed" },
  { value: 2, label: "Casual" },
  { value: 3, label: "Balanced" },
  { value: 4, label: "Tidy" },
  { value: 5, label: "Spotless" },
] as const;
const SMOKING_OPTIONS = [
  "Non-smoker / Non-drinker",
  "Occasional",
  "Flexible",
] as const;
const LOOKING_FOR_OPTIONS = ["Flatmate", "PG Mate", "Either"] as const;

const STEP_META = [
  {
    title: "Let's start with the basics",
    subtitle: "Tell us where you're headed and your comfortable monthly rent.",
  },
  {
    title: "Sleep & study rhythm",
    subtitle: "Daily schedules are the biggest predictor of a peaceful room.",
  },
  {
    title: "Daily living habits",
    subtitle: "A few quick details so we only surface genuinely compatible matches.",
  },
  {
    title: "Room preference & bio",
    subtitle: "Choose what you're looking for and introduce yourself briefly.",
  },
] as const;

function OptionPill({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] ${
        selected
          ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
          : "border-[#E2E8E5] bg-white text-[#111827] hover:border-[#059669]/40 hover:bg-[#FAFCFB]"
      }`}
    >
      <span>{label}</span>
      {selected && (
        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
          <Check className="size-3" strokeWidth={2.75} aria-hidden />
        </span>
      )}
    </button>
  );
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, preferences, setPreferences } = useUser();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [draft, setDraft] = useState<UserPreferences>(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const updateDraft = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleBack = () => {
    if (step === 1) {
      navigate(-1);
      return;
    }
    setDirection(-1);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleNext = async () => {
    if (step < TOTAL_STEPS) {
      setDirection(1);
      setStep((prev) => prev + 1);
      return;
    }

    setPreferences(draft);
    if (typeof window !== "undefined") {
      try {
        const key = user.email
          ? `roomsync_prefs_done_${user.email.toLowerCase()}`
          : "roomsync_prefs_done";
        window.localStorage.setItem(key, "true");
      } catch {
        // Ignore storage errors
      }
    }
    if (user.isLoggedIn) {
      setIsSaving(true);
      try {
        await apiClient.put("/preferences/me", draft);
      } catch {
        // Keep local preference draft even if backend is temporarily unreachable.
      } finally {
        setIsSaving(false);
      }
    }
    navigate("/matches");
  };

  const progressPct = (step / TOTAL_STEPS) * 100;
  const meta = STEP_META[step - 1] ?? STEP_META[0];
  const formattedBudget = `₹${draft.budget.toLocaleString("en-IN")}`;

  return (
    <div className="flex w-full items-center justify-center py-2 sm:py-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-sm">
        {/* Thin top progress bar */}
        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-label={`Onboarding step ${step} of ${TOTAL_STEPS}`}
          className="h-1.5 w-full bg-[#ECFDF5]"
        >
          <div
            className="h-full bg-[#059669] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4 sm:px-8">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
            Lifestyle Profile
          </span>
          <span className="tabular-nums rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
            Step {step} of {TOTAL_STEPS}
          </span>
        </div>

        {/* Animated Step Body */}
        <div className="min-h-[420px] px-6 py-7 sm:px-8 sm:py-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, x: direction > 0 ? 18 : -18 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, x: direction > 0 ? -18 : 18 }
              }
              transition={{ duration: 0.24, ease: EASE_OUT }}
            >
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
                {meta.title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                {meta.subtitle}
              </p>

              {/* Step 1 — Basics */}
              {step === 1 && (
                <div className="mt-7 flex flex-col gap-6">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      City
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {CITIES.map((city) => (
                        <OptionPill
                          key={city}
                          label={city}
                          selected={draft.city === city}
                          onClick={() => updateDraft("city", city)}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-campus"
                      className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]"
                    >
                      Campus / Area
                    </label>
                    <input
                      id="onboarding-campus"
                      type="text"
                      value={draft.campusArea}
                      onChange={(e) => updateDraft("campusArea", e.target.value)}
                      placeholder="e.g. Raj Nagar Extension, Sector 62, Koramangala"
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-4 py-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="onboarding-budget"
                        className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]"
                      >
                        Monthly Budget
                      </label>
                      <span className="tabular-nums rounded-full bg-[#ECFDF5] px-3 py-1 text-sm font-bold text-[#059669]">
                        {formattedBudget}/mo
                      </span>
                    </div>
                    <input
                      id="onboarding-budget"
                      type="range"
                      min={4000}
                      max={25000}
                      step={500}
                      value={draft.budget}
                      onChange={(e) => updateDraft("budget", Number(e.target.value))}
                      className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E2E8E5] accent-[#059669]"
                    />
                    <div className="tabular-nums mt-1.5 flex justify-between text-xs font-medium text-[#6B7280]">
                      <span>₹4,000</span>
                      <span>₹25,000</span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Move-in Month
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {MOVE_IN_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.moveInMonth === option}
                          onClick={() => updateDraft("moveInMonth", option)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2 — Sleep & Study */}
              {step === 2 && (
                <div className="mt-7 flex flex-col gap-7">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Sleep Schedule
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {SLEEP_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.sleepSchedule === option}
                          onClick={() => updateDraft("sleepSchedule", option)}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Study Environment
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {STUDY_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.studyVibe === option}
                          onClick={() => updateDraft("studyVibe", option)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3 — Daily Habits */}
              {step === 3 && (
                <div className="mt-7 flex flex-col gap-6">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Food Habit
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {FOOD_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.foodHabit === option}
                          onClick={() => updateDraft("foodHabit", option)}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                        Cleanliness Level
                      </p>
                      <span className="tabular-nums text-xs font-semibold text-[#059669]">
                        {draft.cleanliness} / 5 •{" "}
                        {CLEANLINESS_LEVELS[draft.cleanliness - 1]?.label ?? "Tidy"}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-2.5">
                      {CLEANLINESS_LEVELS.map((level) => {
                        const selected = draft.cleanliness === level.value;
                        return (
                          <button
                            key={level.value}
                            type="button"
                            onClick={() => updateDraft("cleanliness", level.value)}
                            aria-pressed={selected}
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border py-3 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] ${
                              selected
                                ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                                : "border-[#E2E8E5] bg-white text-[#111827] hover:border-[#059669]/40"
                            }`}
                          >
                            <span className="tabular-nums text-base font-bold">
                              {level.value}
                            </span>
                            <span className="mt-0.5 text-[11px] font-medium opacity-80">
                              {level.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Smoking / Drinking
                    </p>
                    <div className="grid grid-cols-1 gap-3">
                      {SMOKING_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.smokingDrinking === option}
                          onClick={() => updateDraft("smokingDrinking", option)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4 — Room Preference & Bio */}
              {step === 4 && (
                <div className="mt-7 flex flex-col gap-6">
                  <div>
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Looking For
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {LOOKING_FOR_OPTIONS.map((option) => (
                        <OptionPill
                          key={option}
                          label={option}
                          selected={draft.lookingFor === option}
                          onClick={() => updateDraft("lookingFor", option)}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="onboarding-bio"
                        className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]"
                      >
                        Short Bio
                      </label>
                      <span className="tabular-nums text-xs text-[#6B7280]">
                        {draft.bio.length}/200
                      </span>
                    </div>
                    <textarea
                      id="onboarding-bio"
                      rows={4}
                      maxLength={200}
                      value={draft.bio}
                      onChange={(e) => updateDraft("bio", e.target.value)}
                      placeholder="A couple of lines about your routine, course, or what makes a great roommate..."
                      className="w-full resize-none rounded-xl border border-[#E2E8E5] bg-white px-4 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-4 border-t border-[#E2E8E5] bg-[#FAFCFB] px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#E2E8E5] bg-white px-5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F6F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span>Back</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleNext}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#059669] px-6 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              {step === TOTAL_STEPS
                ? isSaving
                  ? "Saving..."
                  : "See My Matches"
                : "Continue"}
            </span>
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
