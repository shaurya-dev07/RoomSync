import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { apiClient } from "@/api/client";
import {
  COLLEGE_FILTERS,
  GENDER_FILTERS,
  OCCUPANCY_FILTERS,
  TYPE_FILTERS,
  formatINR,
  loadAllListings,
  loadShortlist,
  normalizeApiListing,
  saveShortlist,
  type ApiListingDoc,
  type Listing,
  type ListingGender,
} from "@/data/listings";

const FALLBACK_ROOM_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80";

function getGenderBadgeClasses(gender: ListingGender): string {
  if (gender === "Girls Only") return "bg-[#FFE4E6] text-[#9F1239]";
  if (gender === "Boys Only") return "bg-[#DBEAFE] text-[#1E40AF]";
  return "bg-[#D1FAE5] text-[#065F46]";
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
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [allListings, setAllListings] = useState<Listing[]>(loadAllListings);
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
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>("rent-asc");

  // Sync search bar if URL ?q= changes
  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    setSearchQuery(q);
  }, [searchParams]);

  // Fetch listings from backend API whenever filters change
  useEffect(() => {
    let cancelled = false;
    const params: Record<string, string> = {};
    if (genderFilter !== "All") params.gender = genderFilter;
    if (collegeFilter !== "All Colleges") params.college = collegeFilter;
    if (typeFilter !== "All") params.type = typeFilter;
    if (occupancyFilter !== "Any") params.occupancy = occupancyFilter;
    if (searchQuery.trim()) params.search = searchQuery.trim();
    params.sort = sortBy === "rent-asc" ? "rent_asc" : "distance_asc";

    apiClient
      .get("/listings", { params })
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.listings)
          ? (res.data.listings as ApiListingDoc[])
          : null;
        if (docs) {
          setAllListings(docs.map(normalizeApiListing));
        }
      })
      .catch(() => {
        // Keep fallback local listings if backend is temporarily unreachable.
        if (!cancelled) {
          setAllListings(loadAllListings());
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    genderFilter,
    collegeFilter,
    typeFilter,
    occupancyFilter,
    searchQuery,
    sortBy,
  ]);

  useEffect(() => {
    saveShortlist(shortlistedIds);
  }, [shortlistedIds]);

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

  const resetFilters = () => {
    setGenderFilter("All");
    setCollegeFilter("All Colleges");
    setTypeFilter("All");
    setOccupancyFilter("Any");
    setSearchQuery("");
    setSortBy("rent-asc");
  };

  return (
    <div className="flex w-full flex-col gap-7">
      {/* Header */}
      <header className="flex flex-col justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
          Flats / PGs
        </p>
        <h1 className="font-display text-[clamp(1.85rem,1.4rem+1.6vw,2.5rem)] font-bold tracking-tight text-[#111827]">
          Flats &amp; PGs near NCR Campuses
        </h1>
        <p className="tabular-nums text-sm text-[#4B5563]">
          {filteredListings.length} verified{" "}
          {filteredListings.length === 1 ? "stay" : "stays"}
          {shortlistedIds.length > 0 && (
            <span className="text-[#059669]">
              {" "}
              • {shortlistedIds.length} shortlisted
            </span>
          )}
        </p>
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
                onClick={() => navigate(`/listings/${listing.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/listings/${listing.id}`);
                  }
                }}
                tabIndex={0}
                role="link"
                aria-label={`View full details for ${listing.title}`}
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
                    <h2 className="font-display text-base font-bold text-[#111827] transition-colors group-hover:text-[#059669]">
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
    </div>
  );
}
