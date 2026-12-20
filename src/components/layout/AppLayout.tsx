import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { AppNavbar } from "./AppNavbar";

const ROUTE_TITLES: Record<string, string> = {
  "/": "RoomSync — Thoughtful roommate & housing matching",
  "/onboarding": "Onboarding — RoomSync",
  "/matches": "Roommates — RoomSync",
  "/listings": "Flats / PGs — RoomSync",
  "/owner/dashboard": "Owner Dashboard — RoomSync",
  "/chat": "Messages — RoomSync",
  "/community": "Community — RoomSync",
  "/auth": "Sign in — RoomSync",
};

export function AppLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? "RoomSync";
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <AppNavbar />

      <main
        id="main-content"
        className={
          isHome
            ? "flex w-full flex-1 flex-col pt-16"
            : "mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-32"
        }
      >
        <Outlet />
      </main>

      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <p className="m-0">RoomSync — Compatibility-first roommate &amp; PG matching.</p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/listings" className="transition-colors hover:text-foreground">
              Flats / PGs
            </Link>
            <Link to="/matches" className="transition-colors hover:text-foreground">
              Roommates
            </Link>
            <Link to="/chat" className="transition-colors hover:text-foreground">
              Community
            </Link>
            <Link to="/onboarding" className="transition-colors hover:text-foreground">
              Onboarding
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
