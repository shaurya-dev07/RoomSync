import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { useUser, type UserRole } from "@/context/UserContext";

type AuthMode = "signin" | "signup";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const INPUT_CLASS =
  "w-full rounded-full border border-[#E2E8E5] bg-white px-5 py-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#059669] focus:outline-none";

export function AuthPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, registerUser, loginUser } = useUser();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [role, setRole] = useState<UserRole>(user.role ?? "student");
  const [showPassword, setShowPassword] = useState(false);

  // Form fields
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [college, setCollege] = useState(user.college);
  const [phone, setPhone] = useState(user.phone);
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwner = role === "owner";

  const handleToggleMode = () => {
    setMode((prev) => (prev === "signin" ? "signup" : "signin"));
    setError(null);
    setNotice(null);
  };

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
    setNotice(null);
  };

  const handleForgotPassword = () => {
    setError(null);
    setNotice(
      email.trim()
        ? `Reset link sent to ${email.trim()}. Check your inbox shortly.`
        : "Enter your email address above, then click Forgot password again.",
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const trimmedCollege = college.trim();
    const trimmedPhone = phone.trim();

    if (mode === "signup" && !trimmedName) {
      setError(
        isOwner ? "Please enter your name or hostel name." : "Please enter your full name.",
      );
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "signup" && !isOwner && !trimmedCollege) {
      setError("Please enter your college or university name.");
      return;
    }

    if (mode === "signup" && isOwner && !trimmedPhone) {
      setError("Please enter a contact phone number.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "signup") {
        const res = await registerUser({
          name: trimmedName,
          email: trimmedEmail,
          password,
          role,
          college: !isOwner ? trimmedCollege : "",
          phone: isOwner ? trimmedPhone : "",
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        navigate(isOwner ? "/owner/dashboard" : "/onboarding");
        return;
      }

      const res = await loginUser({
        email: trimmedEmail,
        password,
        role,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(isOwner ? "/owner/dashboard" : "/matches");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex w-full items-center justify-center py-2 sm:py-6">
      <div className="grid min-h-[620px] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[28px] border border-[#E2E8E5] bg-white shadow-2xl lg:grid-cols-2">
        {/* Left Panel — Dark contrasting editorial panel */}
        <section
          aria-label="RoomSync preview"
          className="relative flex flex-col justify-between overflow-hidden bg-[#111815] p-8 text-white sm:p-10 lg:p-12"
        >
          {/* Subtle architectural top sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isOwner
                ? "radial-gradient(520px circle at 15% 10%, rgba(249,115,22,0.16), transparent 62%)"
                : "radial-gradient(520px circle at 15% 10%, rgba(5,150,105,0.22), transparent 62%)",
            }}
          />

          {/* Top tagline */}
          <p className="relative z-10 max-w-[34ch] text-xs font-medium leading-relaxed text-[#A3B1AB] sm:text-sm">
            Student stays &amp; roommate matching made simple — around your campus.
          </p>

          {/* Center stacked headline */}
          <div className="relative z-10 my-10 lg:my-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={role}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="font-display text-[clamp(2rem,1.4rem+2.2vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white"
              >
                {isOwner ? (
                  <>
                    <span className="block">List your property.</span>
                    <span className="block text-[#FB923C]">Reach verified students.</span>
                  </>
                ) : (
                  <>
                    <span className="block">Find your stay.</span>
                    <span className="block text-[#34D399]">Find your people.</span>
                  </>
                )}
              </motion.h2>
            </AnimatePresence>
            <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-[#A3B1AB]">
              {isOwner
                ? "Showcase rooms with transparent rent, connect directly with verified students, and fill beds faster."
                : "Compare compatibility across sleep, study, and food habits before you ever book a visit."}
            </p>
          </div>

          {/* Bottom slightly tilted floating mini UI preview card */}
          <div className="relative z-10 pt-2">
            <AnimatePresence mode="wait" initial={false}>
              {isOwner ? (
                <motion.div
                  key="owner-preview"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, rotate: -2 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className="max-w-[340px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#FDBA74]">
                      <CheckCircle2 className="size-3" aria-hidden />
                      Verified Listing
                    </span>
                    <span className="tabular-nums text-[11px] font-medium text-[#A3B1AB]">
                      24 Student Views
                    </span>
                  </div>
                  <p className="mt-3 font-display text-sm font-bold text-white">
                    24 Student Views • Verified Listing
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A3B1AB]">
                    <MapPin className="size-3 shrink-0 text-[#FB923C]" aria-hidden />
                    <span>Cedar Residency • 0.9 km from campus</span>
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
                    <span className="tabular-nums font-semibold text-white">
                      ₹9,200/mo split
                    </span>
                    <span className="tabular-nums text-[#FDBA74]">6 new inquiries</span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="student-preview"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, rotate: -2 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className="max-w-[340px] rounded-2xl border border-white/15 bg-white p-4 text-[#111827] shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-9 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-bold text-[#059669]">
                        AK
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#111827]">Ananya Kulkarni</p>
                        <p className="text-[11px] text-[#6B7280]">M.Des • North Gate</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                      <Sparkles className="size-3" aria-hidden />
                      Top
                    </span>
                  </div>
                  <p className="tabular-nums mt-3 rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#047857]">
                    94% Match • ₹8,500/mo
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["Early Bird", "Veg", "Quiet Study"].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Right Panel — Pure white minimal form */}
        <section className="flex flex-col justify-between bg-[#FFFFFF] p-7 sm:p-10">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#111827]">
              <svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none">
                <rect x="2" y="2" width="14" height="14" rx="4" fill="#059669" />
                <rect
                  x="8"
                  y="8"
                  width="14"
                  height="14"
                  rx="4"
                  fill="#F97316"
                  fillOpacity="0.88"
                />
              </svg>
              RoomSync
            </span>

            <button
              type="button"
              onClick={handleToggleMode}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#F3F6F4] hover:text-[#111827]"
            >
              <User className="size-3.5" aria-hidden />
              <span>{mode === "signin" ? "Sign Up" : "Sign In"}</span>
            </button>
          </div>

          {/* Center Form */}
          <div className="mx-auto my-8 w-full max-w-sm">
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
                {mode === "signin" ? "Sign In" : "Create Account"}
              </h1>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                {mode === "signin"
                  ? "Welcome back — continue where you left off."
                  : isOwner
                    ? "Publish verified student stays in minutes."
                    : "Start matching with compatible roommates."}
              </p>
            </div>

            {/* Role Selector Pill Switch */}
            <div
              role="group"
              aria-label="Account role"
              className="mt-6 grid grid-cols-2 rounded-full border border-[#E2E8E5] bg-[#FAFCFB] p-1"
            >
              <button
                type="button"
                onClick={() => handleSelectRole("student")}
                aria-pressed={!isOwner}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
                  !isOwner
                    ? "bg-[#059669] text-white shadow-sm"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                <GraduationCap className="size-3.5" aria-hidden />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectRole("owner")}
                aria-pressed={isOwner}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
                  isOwner
                    ? "bg-[#F97316] text-white shadow-sm"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                <Building2 className="size-3.5" aria-hidden />
                <span>Property Owner</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3.5" noValidate>
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="sr-only">
                    {isOwner ? "Full Name / Hostel Name" : "Full Name"}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isOwner ? "Full Name / Hostel Name" : "Full Name"}
                    autoComplete="name"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="sr-only">
                  {mode === "signup" && !isOwner ? "College Email" : "Email"}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === "signup" && !isOwner ? "College Email" : "Email"}
                  autoComplete="email"
                  className={INPUT_CLASS}
                />
              </div>

              {mode === "signup" && !isOwner && (
                <div>
                  <label htmlFor="auth-college" className="sr-only">
                    College / University Name
                  </label>
                  <input
                    id="auth-college"
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="College / University Name"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              {mode === "signup" && isOwner && (
                <div>
                  <label htmlFor="auth-phone" className="sr-only">
                    Phone Number
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number"
                    autoComplete="tel"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div className="relative">
                <label htmlFor="auth-password" className="sr-only">
                  Password
                </label>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  className={`${INPUT_CLASS} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[#6B7280] transition-colors hover:text-[#111827]"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              </div>

              {mode === "signin" && (
                <div className="flex justify-end px-1">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="cursor-pointer text-xs font-medium text-[#4B5563] transition-colors hover:text-[#059669]"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </p>
              )}

              {notice && (
                <p
                  role="status"
                  className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-xs font-medium text-[#047857]"
                >
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isOwner
                    ? "bg-gradient-to-r from-[#F97316] to-[#FB923C] focus-visible:outline-[#F97316]"
                    : "bg-gradient-to-r from-[#059669] to-[#10B981] focus-visible:outline-[#059669]"
                }`}
              >
                <span>
                  {mode === "signin"
                    ? isOwner
                      ? "Sign In as Owner"
                      : "Sign In"
                    : isOwner
                      ? "Create Owner Account"
                      : "Create Account"}
                </span>
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </form>
          </div>

          {/* Minimal footer row */}
          <div className="flex items-center justify-between border-t border-[#E2E8E5]/70 pt-4 text-xs text-[#6B7280]">
            <span>© 2026 RoomSync</span>
            <button
              type="button"
              onClick={() =>
                setNotice("Need help? Reach us anytime at support@roomsync.in.")
              }
              className="cursor-pointer transition-colors hover:text-[#111827]"
            >
              Support
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
