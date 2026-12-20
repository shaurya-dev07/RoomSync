import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Building2,
  Check,
  CheckCircle2,
  Heart,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import {
  AMENITY_OPTIONS,
  COLLEGE_FILTERS,
  GENDER_FILTERS,
  INITIAL_LISTINGS,
  OCCUPANCY_FILTERS,
  TYPE_FILTERS,
  type Listing,
  type ListingCollege,
  type ListingGender,
  type ListingType,
  type OccupancyOption,
} from "@/data/listings";

const CUSTOM_LISTINGS_KEY = "roomsync_custom_listings";
const SHORTLIST_KEY = "roomsync_shortlisted_listings";
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FALLBACK_ROOM_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=960&q=80";

function loadCustomListings(): Listing[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_LISTINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Listing[]) : [];
  } catch {
    return [];
  }
}

function loadShortlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SHORTLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getGenderBadgeClasses(gender: ListingGender): string {
  if (gender === "Girls Only") return "bg-[#FFE4E6] text-[#9F1239]";
  if (gender === "Boys Only") return "bg-[#DBEAFE] text-[#1E40AF]";
  return "bg-[#D1FAE5] text-[#065F46]";
}

function getGenderBannerClasses(gender: ListingGender): string {
  if (gender === "Girls Only")
    return "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]";
  if (gender === "Boys Only")
    return "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]";
  return "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";
}

function getGenderFilterClasses(
  filter: (typeof GENDER_FILTERS)[number],
  active: boolean,
): string {
  if (!active) {
    return "border-[#E2E8E5] bg-white text-[#4B5563] hover:border-[#059669]/40 hover:text-[#111827]";
  }
  if (filter === "Girls Only") {
    return "border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]";
  }
  if (filter === "Boys Only") {
    return "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8]";
  }
  if (filter === "Co-ed") {
    return "border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]";
  }
  return "border-[#111827] bg-[#111827] text-white";
}

function summarizeAmenitiesTag(amenities: string[]): string {
  const hasFood = amenities.some((a) => /food|meal/i.test(a));
  const hasWifi = amenities.some((a) => /wifi/i.test(a));
  if (hasFood && hasWifi) return "Food + WiFi";
  if (amenities.length >= 2) return `${amenities[0]} + ${amenities[1]}`;
  return amenities[0] ?? "Furnished";
}

function ListingImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [imgSrc, setImgSrc] = useState(src);

  useEffect(() => {
    setImgSrc(src);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== FALLBACK_ROOM_IMAGE) {
          setImgSrc(FALLBACK_ROOM_IMAGE);
        }
      }}
      className={className}
    />
  );
}

type SortOption = "rent-asc" | "distance-asc";

export function ListingsPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user } = useUser();

  const [customListings, setCustomListings] = useState<Listing[]>(loadCustomListings);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>(loadShortlist);

  // Filters
  const [genderFilter, setGenderFilter] =
    useState<(typeof GENDER_FILTERS)[number]>("All");
  const [collegeFilter, setCollegeFilter] =
    useState<(typeof COLLEGE_FILTERS)[number]>("All Colleges");
  const [typeFilter, setTypeFilter] =
    useState<(typeof TYPE_FILTERS)[number]>("All");
  const [occupancyFilter, setOccupancyFilter] =
    useState<(typeof OCCUPANCY_FILTERS)[number]>("Any");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("rent-asc");

  // Overlays
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add Property Form State
  const [formTitle, setFormTitle] = useState("");
  const [formCollege, setFormCollege] = useState<ListingCollege>("ABES EC");
  const [formGender, setFormGender] = useState<ListingGender>("Girls Only");
  const [formType, setFormType] = useState<ListingType>("PG");
  const [formOccupancy, setFormOccupancy] = useState<OccupancyOption>("Double");
  const [formLocality, setFormLocality] = useState("");
  const [formDistance, setFormDistance] = useState("0.6");
  const [formRent, setFormRent] = useState("7500");
  const [formDeposit, setFormDeposit] = useState("7500");
  const [formAmenities, setFormAmenities] = useState<string[]>([
    "WiFi",
    "Food",
    "AC",
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  // Persist custom listings and shortlist
  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOM_LISTINGS_KEY,
        JSON.stringify(customListings),
      );
    } catch {
      // Ignore storage errors
    }
  }, [customListings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTLIST_KEY, JSON.stringify(shortlistedIds));
    } catch {
      // Ignore storage errors
    }
  }, [shortlistedIds]);

  // Escape key closes drawer or modal
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedListing(null);
        setIsAddOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const allListings = useMemo(
    () => [...customListings, ...INITIAL_LISTINGS],
    [customListings],
  );

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allListings.filter((item) => {
      if (genderFilter !== "All" && item.gender !== genderFilter) return false;
      if (collegeFilter !== "All Colleges" && item.college !== collegeFilter)
        return false;
      if (typeFilter !== "All" && item.type !== typeFilter) return false;
      if (
        occupancyFilter !== "Any" &&
        !item.occupancyOptions.includes(occupancyFilter)
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.title} ${item.locality} ${item.college} ${item.amenities.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortBy === "rent-asc" ? a.rent - b.rent : a.distanceKm - b.distanceKm,
    );
  }, [
    allListings,
    genderFilter,
    collegeFilter,
    typeFilter,
    occupancyFilter,
    searchQuery,
    sortBy,
  ]);

  const toggleShortlist = (id: string) => {
    setShortlistedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleFormAmenity = (amenity: string) => {
    setFormAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity],
    );
  };

  const resetFilters = () => {
    setGenderFilter("All");
    setCollegeFilter("All Colleges");
    setTypeFilter("All");
    setOccupancyFilter("Any");
    setSearchQuery("");
    setSortBy("rent-asc");
  };

  const handleAddProperty = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const title = formTitle.trim();
    const locality = formLocality.trim();
    const rent = Number(formRent);
    const deposit = Number(formDeposit);
    const distanceKm = Number(formDistance);

    if (!title) {
      setFormError("Please enter a property title.");
      return;
    }
    if (!locality) {
      setFormError("Please enter a locality or landmark.");
      return;
    }
    if (!Number.isFinite(rent) || rent <= 0) {
      setFormError("Please enter a valid monthly rent.");
      return;
    }
    if (!Number.isFinite(deposit) || deposit < 0) {
      setFormError("Please enter a valid deposit amount.");
      return;
    }
    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      setFormError("Please enter a valid campus distance.");
      return;
    }

    const newListing: Listing = {
      id: `custom-${Date.now()}`,
      title,
      gender: formGender,
      type: formType,
      occupancy: formOccupancy,
      occupancyOptions: [formOccupancy],
      rent,
      deposit,
      locality,
      college: formCollege,
      distanceKm: Number(distanceKm.toFixed(1)),
      amenities: formAmenities.length > 0 ? formAmenities : ["WiFi"],
      verified: true,
      ownerName: user.name || "Verified Property Owner",
      description: `Student-friendly ${formType.toLowerCase()} in ${locality} near ${formCollege}, added directly through RoomSync.`,
      houseRules: [
        "Valid student ID required at move-in",
        "1-month notice period before vacating",
        "Quiet hours observed during exam weeks",
      ],
      image:
        "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=960&q=80",
    };

    setCustomListings((prev) => [newListing, ...prev]);
    setIsAddOpen(false);
    setFormTitle("");
    setFormLocality("");
    setFormDistance("0.6");
    setFormRent("7500");
    setFormDeposit("7500");
    setFormAmenities(["WiFi", "Food", "AC"]);
    setSelectedListing(newListing);
  };

  return (
    <div className="flex w-full flex-col gap-7">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
            Flats / PGs
          </p>
          <h1 className="mt-1.5 font-display text-[clamp(1.85rem,1.4rem+1.6vw,2.5rem)] font-bold tracking-tight text-[#111827]">
            Flats &amp; PGs near NCR Campuses
          </h1>
          <p className="tabular-nums mt-1 text-sm text-[#4B5563]">
            {filteredListings.length} verified{" "}
            {filteredListings.length === 1 ? "stay" : "stays"}
            {shortlistedIds.length > 0 && (
              <span className="text-[#059669]">
                {" "}
                • {shortlistedIds.length} shortlisted
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === "owner" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1.5 text-xs font-semibold text-[#C2410C]">
              <Building2 className="size-3.5" aria-hidden />
              Owner Mode
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-5 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <Plus className="size-4" aria-hidden />
            <span>Add Property</span>
          </button>
        </div>
      </header>

      {/* Multi-Filter Bar */}
      <section
        aria-label="Filter accommodations"
        className="flex flex-col gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-4 sm:p-5"
      >
        {/* Prominent Gender Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
            <Users className="size-3.5" aria-hidden />
            Eligibility
          </span>
          {GENDER_FILTERS.map((filter) => {
            const active = genderFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setGenderFilter(filter)}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] ${getGenderFilterClasses(
                  filter,
                  active,
                )}`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* College Quick-Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8E5] pt-3.5">
          {COLLEGE_FILTERS.map((college) => {
            const active = collegeFilter === college;
            return (
              <button
                key={college}
                type="button"
                onClick={() => setCollegeFilter(college)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] ${
                  active
                    ? "border-[#059669] bg-[#ECFDF5] font-semibold text-[#047857]"
                    : "border-[#E2E8E5] bg-[#FAFCFB] text-[#4B5563] hover:border-[#059669]/40 hover:text-[#111827]"
                }`}
              >
                {college}
              </button>
            );
          })}
        </div>

        {/* Secondary filter row */}
        <div className="grid grid-cols-1 gap-3 border-t border-[#E2E8E5] pt-3.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#6B7280]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PG, locality, or amenity..."
              aria-label="Search listings"
              className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] py-2 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 lg:col-span-2">
            <label htmlFor="filter-type" className="sr-only">
              Property Type
            </label>
            <select
              id="filter-type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as (typeof TYPE_FILTERS)[number])
              }
              className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3.5 py-2 text-xs font-medium text-[#111827] focus:border-[#059669] focus:bg-white focus:outline-none"
            >
              {TYPE_FILTERS.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "Type: All" : `Type: ${t}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-2">
            <label htmlFor="filter-occupancy" className="sr-only">
              Occupancy
            </label>
            <select
              id="filter-occupancy"
              value={occupancyFilter}
              onChange={(e) =>
                setOccupancyFilter(
                  e.target.value as (typeof OCCUPANCY_FILTERS)[number],
                )
              }
              className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3.5 py-2 text-xs font-medium text-[#111827] focus:border-[#059669] focus:bg-white focus:outline-none"
            >
              {OCCUPANCY_FILTERS.map((o) => (
                <option key={o} value={o}>
                  {o === "Any" ? "Occupancy: Any" : o}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-3">
            <SlidersHorizontal
              aria-hidden
              className="size-4 shrink-0 text-[#6B7280]"
            />
            <label htmlFor="filter-sort" className="sr-only">
              Sort listings
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3.5 py-2 text-xs font-medium text-[#111827] focus:border-[#059669] focus:bg-white focus:outline-none"
            >
              <option value="rent-asc">Rent: Low to High</option>
              <option value="distance-asc">Closest to Campus</option>
            </select>
          </div>
        </div>
      </section>

      {/* Listings Grid */}
      {filteredListings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8E5] bg-white px-6 py-16 text-center">
          <p className="font-display text-lg font-bold text-[#111827]">
            No stays match these filters
          </p>
          <p className="mt-1.5 max-w-[40ch] text-sm text-[#4B5563]">
            Try broadening your gender, college, or occupancy filter to see more verified
            PGs and flats.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 cursor-pointer rounded-full bg-[#059669] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <section
          aria-label="Available accommodations"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredListings.map((listing) => {
            const isShortlisted = shortlistedIds.includes(listing.id);
            const firstOccupancy = listing.occupancyOptions[0] ?? "Double";
            return (
              <article
                key={listing.id}
                onClick={() => setSelectedListing(listing)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedListing(listing);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`View details for ${listing.title}`}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#059669]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
              >
                {/* 16:10 Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECFDF5]">
                  <ListingImage
                    src={listing.image}
                    alt={`${listing.title} room preview`}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />

                  {/* Top-left badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    {listing.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#059669] shadow-xs backdrop-blur-sm">
                        <CheckCircle2 className="size-3" aria-hidden />
                        Verified
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs ${getGenderBadgeClasses(
                        listing.gender,
                      )}`}
                    >
                      {listing.gender}
                    </span>
                  </div>

                  {/* Top-right shortlist button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleShortlist(listing.id);
                    }}
                    aria-label={
                      isShortlisted
                        ? `Remove ${listing.title} from shortlist`
                        : `Shortlist ${listing.title}`
                    }
                    aria-pressed={isShortlisted}
                    className="absolute right-3 top-3 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#4B5563] shadow-xs backdrop-blur-sm transition-colors hover:text-[#E11D48]"
                  >
                    <Heart
                      className={`size-4 ${
                        isShortlisted ? "fill-[#E11D48] text-[#E11D48]" : ""
                      }`}
                      aria-hidden
                    />
                  </button>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#111827] group-hover:text-[#059669] transition-colors">
                      {listing.title}
                    </h2>
                    <p className="tabular-nums mt-1 flex items-center gap-1 text-xs text-[#4B5563]">
                      <MapPin
                        className="size-3.5 shrink-0 text-[#059669]"
                        aria-hidden
                      />
                      <span className="truncate">
                        {listing.distanceKm} km from {listing.college} •{" "}
                        {listing.locality}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="tabular-nums font-display text-xl font-bold text-[#111827]">
                        {formatINR(listing.rent)}
                      </span>
                      <span className="text-xs font-medium text-[#4B5563]">
                        / mo
                      </span>
                    </div>

                    {/* Max 3 clean hairline tags */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-[#E2E8E5] bg-[#FAFCFB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                        {listing.type}
                      </span>
                      <span className="rounded-md border border-[#E2E8E5] bg-[#FAFCFB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                        {firstOccupancy}
                      </span>
                      <span className="rounded-md border border-[#E2E8E5] bg-[#FAFCFB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                        {summarizeAmenitiesTag(listing.amenities)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Slide-Over Property Detail Drawer */}
      <AnimatePresence>
        {selectedListing && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSelectedListing(null)}
              className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[2px]"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="drawer-title"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E2E8E5] bg-white shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#E2E8E5] px-5 py-4">
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#059669]">
                  Property Details
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedListing(null)}
                  aria-label="Close property details"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] transition-colors hover:bg-[#F3F6F4] hover:text-[#111827]"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              {/* Drawer Scroll Body */}
              <div className="flex-1 overflow-y-auto">
                <div className="relative aspect-[16/10] w-full bg-[#ECFDF5]">
                  <ListingImage
                    src={selectedListing.image}
                    alt={selectedListing.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-col gap-5 p-5 sm:p-6">
                  {/* Explicit Gender Eligibility Banner */}
                  <div
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${getGenderBannerClasses(
                      selectedListing.gender,
                    )}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="size-4" aria-hidden />
                      {selectedListing.gender}
                      {selectedListing.genderSubtitle
                        ? ` (${selectedListing.genderSubtitle})`
                        : ""}
                    </span>
                    <span className="uppercase tracking-wider opacity-80">
                      {selectedListing.type}
                    </span>
                  </div>

                  <div>
                    <h2
                      id="drawer-title"
                      className="font-display text-2xl font-bold tracking-tight text-[#111827]"
                    >
                      {selectedListing.title}
                    </h2>
                    <p className="tabular-nums mt-1.5 flex items-center gap-1.5 text-sm text-[#4B5563]">
                      <MapPin
                        className="size-4 shrink-0 text-[#059669]"
                        aria-hidden
                      />
                      <span>
                        {selectedListing.locality} • {selectedListing.distanceKm} km
                        from {selectedListing.college}
                      </span>
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                      {selectedListing.description}
                    </p>
                  </div>

                  {/* Rent & Deposit Breakup */}
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8E5] bg-[#FAFCFB] p-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                        Monthly Rent
                      </p>
                      <p className="tabular-nums mt-1 font-display text-xl font-bold text-[#111827]">
                        {formatINR(selectedListing.rent)}
                      </p>
                      {selectedListing.rentNote && (
                        <p className="tabular-nums text-[11px] text-[#4B5563]">
                          {selectedListing.rentNote}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                        Security Deposit
                      </p>
                      <p className="tabular-nums mt-1 font-display text-xl font-bold text-[#111827]">
                        {formatINR(selectedListing.deposit)}
                      </p>
                      <p className="text-[11px] text-[#059669]">
                        Refundable on exit
                      </p>
                    </div>
                  </div>

                  {/* Occupancy & Owner */}
                  <div className="flex flex-col gap-1.5 text-sm text-[#4B5563]">
                    <p>
                      <span className="font-semibold text-[#111827]">
                        Occupancy:
                      </span>{" "}
                      {selectedListing.occupancy}
                    </p>
                    <p>
                      <span className="font-semibold text-[#111827]">
                        Listed by:
                      </span>{" "}
                      {selectedListing.ownerName}
                    </p>
                  </div>

                  {/* Amenities */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      Amenities
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {selectedListing.amenities.map((amenity) => (
                        <span
                          key={amenity}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-[#ECFDF5]/60 px-3 py-1 text-xs font-medium text-[#047857]"
                        >
                          <Check className="size-3" aria-hidden />
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* House Rules */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5563]">
                      House Rules
                    </h3>
                    <ul className="mt-2.5 flex flex-col gap-2 text-sm text-[#4B5563]">
                      {selectedListing.houseRules.map((rule) => (
                        <li key={rule} className="flex items-start gap-2">
                          <span
                            aria-hidden
                            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#059669]"
                          />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Drawer Actions */}
              <div className="flex items-center gap-3 border-t border-[#E2E8E5] bg-[#FAFCFB] p-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => toggleShortlist(selectedListing.id)}
                  className={`inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-sm font-semibold transition-colors ${
                    shortlistedIds.includes(selectedListing.id)
                      ? "border-[#FDA4AF] bg-[#FFF1F2] text-[#BE123C]"
                      : "border-[#E2E8E5] bg-white text-[#111827] hover:bg-[#F3F6F4]"
                  }`}
                >
                  <Heart
                    className={`size-4 ${
                      shortlistedIds.includes(selectedListing.id)
                        ? "fill-[#BE123C]"
                        : ""
                    }`}
                    aria-hidden
                  />
                  <span>
                    {shortlistedIds.includes(selectedListing.id)
                      ? "Shortlisted"
                      : "Shortlist Stay"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/chat")}
                  className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#059669] text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  <MessageSquare className="size-4" aria-hidden />
                  <span>Message Owner</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* "+ Add Property" Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsAddOpen(false)}
              className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-property-title"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4">
                <div>
                  <h2
                    id="add-property-title"
                    className="font-display text-lg font-bold text-[#111827]"
                  >
                    Add Property Listing
                  </h2>
                  <p className="text-xs text-[#4B5563]">
                    Saved locally so students can discover it immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  aria-label="Close modal"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] transition-colors hover:bg-[#F3F6F4] hover:text-[#111827]"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              <form
                onSubmit={handleAddProperty}
                className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
              >
                <div>
                  <label
                    htmlFor="prop-title"
                    className="mb-1.5 block text-xs font-semibold text-[#111827]"
                  >
                    Property Title
                  </label>
                  <input
                    id="prop-title"
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. GreenView Girls PG"
                    className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prop-college"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Target College
                    </label>
                    <select
                      id="prop-college"
                      value={formCollege}
                      onChange={(e) =>
                        setFormCollege(e.target.value as ListingCollege)
                      }
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    >
                      {COLLEGE_FILTERS.filter((c) => c !== "All Colleges").map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="prop-gender"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Gender Eligibility
                    </label>
                    <select
                      id="prop-gender"
                      value={formGender}
                      onChange={(e) =>
                        setFormGender(e.target.value as ListingGender)
                      }
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    >
                      <option value="Girls Only">Girls Only</option>
                      <option value="Boys Only">Boys Only</option>
                      <option value="Co-ed">Co-ed</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="prop-type"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Type
                    </label>
                    <select
                      id="prop-type"
                      value={formType}
                      onChange={(e) =>
                        setFormType(e.target.value as ListingType)
                      }
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    >
                      <option value="PG">PG</option>
                      <option value="Flat">Flat</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="prop-occupancy"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Occupancy
                    </label>
                    <select
                      id="prop-occupancy"
                      value={formOccupancy}
                      onChange={(e) =>
                        setFormOccupancy(e.target.value as OccupancyOption)
                      }
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    >
                      <option value="Single">Single</option>
                      <option value="Double">Double</option>
                      <option value="Triple">Triple</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prop-locality"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Locality
                    </label>
                    <input
                      id="prop-locality"
                      type="text"
                      value={formLocality}
                      onChange={(e) => setFormLocality(e.target.value)}
                      placeholder="e.g. Crossings Republik"
                      className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prop-distance"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Distance (km)
                    </label>
                    <input
                      id="prop-distance"
                      type="number"
                      min="0"
                      step="0.1"
                      value={formDistance}
                      onChange={(e) => setFormDistance(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="prop-rent"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Monthly Rent (₹)
                    </label>
                    <input
                      id="prop-rent"
                      type="number"
                      min="0"
                      step="100"
                      value={formRent}
                      onChange={(e) => setFormRent(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prop-deposit"
                      className="mb-1.5 block text-xs font-semibold text-[#111827]"
                    >
                      Deposit (₹)
                    </label>
                    <input
                      id="prop-deposit"
                      type="number"
                      min="0"
                      step="100"
                      value={formDeposit}
                      onChange={(e) => setFormDeposit(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[#111827]">
                    Amenities
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {AMENITY_OPTIONS.map((amenity) => {
                      const selected = formAmenities.includes(amenity);
                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() => toggleFormAmenity(amenity)}
                          aria-pressed={selected}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            selected
                              ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                              : "border-[#E2E8E5] bg-[#FAFCFB] text-[#4B5563] hover:border-[#059669]/40"
                          }`}
                        >
                          {selected && <Check className="size-3" aria-hidden />}
                          {amenity}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#B91C1C]"
                  >
                    {formError}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-end gap-2.5 border-t border-[#E2E8E5] pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-5 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F6F4]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#059669] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                  >
                    Publish Listing
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
