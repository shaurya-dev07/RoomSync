import { useEffect, useMemo, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ClassicNavbar } from "@/components/uibrik/classic-navbar/classic-navbar";
import { useUser } from "@/context/UserContext";

const BASE_NAV_LINKS = ["Flats / PGs", "Roommates", "Community"] as const;
const STUDENT_NAV_LINKS = [
  "Flats / PGs",
  "Roommates",
  "Messages",
  "Community",
] as const;
const OWNER_NAV_LINKS = [
  "Flats / PGs",
  "Messages",
  "Community",
  "Owner Dashboard",
] as const;

const LINK_TO_PATH: Record<string, string> = {
  "Flats / PGs": "/listings",
  Roommates: "/matches",
  Messages: "/chat",
  Community: "/community",
  "Owner Dashboard": "/owner/dashboard",
};

function resolveCurrentLabel(pathname: string): string {
  if (pathname === "/owner/dashboard" || pathname.startsWith("/owner/"))
    return "Owner Dashboard";
  if (pathname === "/listings" || pathname.startsWith("/listings/"))
    return "Flats / PGs";
  if (pathname === "/matches" || pathname.startsWith("/matches/"))
    return "Roommates";
  if (pathname === "/community" || pathname.startsWith("/community/"))
    return "Community";
  if (pathname === "/chat" || pathname.startsWith("/chat/")) return "Messages";
  return "";
}

function RoomSyncMark() {
  return (
    <svg aria-hidden width={22} height={22} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="14" height="14" rx="4" fill="#059669" />
      <rect x="8" y="8" width="14" height="14" rx="4" fill="#F97316" fillOpacity="0.88" />
    </svg>
  );
}

export function AppNavbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useUser();

  const navLinks = useMemo(() => {
    if (user?.isLoggedIn && user?.role === "owner") return OWNER_NAV_LINKS;
    if (user?.isLoggedIn && user?.role === "student") return STUDENT_NAV_LINKS;
    return BASE_NAV_LINKS;
  }, [user?.isLoggedIn, user?.role]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Close the upstream mobile menu sheet cleanly if open when the route changes (e.g., via CTAs or logo).
  useEffect(() => {
    const openToggle = document.querySelector('header button[aria-expanded="true"]');
    if (openToggle) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }
  }, [pathname]);

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = (event.target as HTMLElement | null)?.closest("a");
    if (!anchor) return;

    const href = anchor.getAttribute("href");
    if (!href) return;

    // Prevent hash jumps for placeholder "#" links while letting ClassicNavbar's onClick fire onNavigate.
    if (href === "#") {
      event.preventDefault();
      const text = anchor.textContent?.trim() ?? "";
      if (text === "RoomSync") {
        navigate("/");
      }
      return;
    }

    // Intercept internal CTA routes for client-side navigation.
    if (href.startsWith("/")) {
      event.preventDefault();
      navigate(href);
    }
  };

  return (
    <div onClickCapture={handleClickCapture}>
      <ClassicNavbar
        align="center"
        ctas="two"
        brand="RoomSync"
        logo={<RoomSyncMark />}
        links={navLinks}
        primaryLabel="Get started"
        primaryHref="/onboarding"
        secondaryLabel="Sign in"
        secondaryHref="/auth"
        renderCtas={
          user?.isLoggedIn
            ? (stacked) => (
                <button
                  type="button"
                  onClick={handleLogout}
                  className={
                    stacked
                      ? "h-11 w-full cursor-pointer rounded-full border border-[#E2E8E5] px-4 py-2 text-sm font-semibold text-[#111827] transition hover:bg-[#F3F4F6]"
                      : "cursor-pointer rounded-full border border-[#E2E8E5] px-4 py-2 text-sm font-semibold text-[#111827] transition hover:bg-[#F3F4F6]"
                  }
                >
                  Logout
                </button>
              )
            : undefined
        }
        current={resolveCurrentLabel(pathname)}
        onNavigate={(label) => {
          const target = LINK_TO_PATH[label];
          if (target) {
            navigate(target);
          }
        }}
        hideOnScroll={false}
        maxWidth={1120}
        className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E2E8E5]"
      />
    </div>
  );
}
