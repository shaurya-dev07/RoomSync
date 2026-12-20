import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  BedDouble,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Footprints,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Utensils,
  WashingMachine,
  Wifi,
  Wind,
  Calendar,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser } from "@/context/UserContext";
import {
  COLLEGES_ONLY,
  FALLBACK_GALLERY_IMAGES,
  formatINR,
  getEstimatedDistanceKm,
  getListingImages,
  loadAllListings,
  loadShortlist,
  normalizeApiListing,
  saveShortlist,
  type ApiListingDoc,
  type Listing,
  type ListingCollege,
  type ListingGender,
} from "@/data/listings";

type DetailTab = "overview" | "cost" | "rules";

function getGenderBadgeClasses(gender: ListingGender): string {
  if (gender === "Girls Only")
    return "bg-[#FFE4E6] text-[#9F1239] border-[#FECDD3]";
  if (gender === "Boys Only")
    return "bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]";
  return "bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]";
}

function getAmenityStatus(amenities: string[], label: string): boolean {
  const lower = amenities.map((a) => a.toLowerCase());
  if (label === "WiFi") return lower.some((a) => a.includes("wifi"));
  if (label === "AC") return lower.some((a) => a === "ac" || a.includes("air"));
  if (label === "Food")
    return lower.some((a) => a.includes("food") || a.includes("meal"));
  if (label === "Laundry")
    return lower.some((a) => a.includes("laundry") || a.includes("washing"));
  if (label === "Parking") return lower.some((a) => a.includes("parking"));
  if (label === "Beds") return true;
  return lower.some((a) => a.includes(label.toLowerCase()));
}

const AMENITY_TILES = [
  { label: "WiFi", icon: Wifi },
  { label: "AC", icon: Wind },
  { label: "Food", icon: Utensils },
  { label: "Laundry", icon: WashingMachine },
  { label: "Parking", icon: Car },
  { label: "Beds", icon: BedDouble },
] as const;

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, openOrCreateConversation } = useUser();

  const [listing, setListing] = useState<Listing | null>(() => {
    const fallback = loadAllListings().find((item) => item.id === id) ?? null;
    return fallback;
  });

  useEffect(() => {
    if (!id) {
      setListing(null);
      return;
    }
    let cancelled = false;
    apiClient
      .get(`/listings/${id}`)
      .then((res) => {
        if (cancelled) return;
        const doc = res.data?.listing as ApiListingDoc | undefined;
        if (doc) {
          setListing(normalizeApiListing(doc));
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallback =
            loadAllListings().find((item) => item.id === id) ?? null;
          setListing(fallback);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedCollege, setSelectedCollege] = useState<ListingCollege>(
    listing?.college ?? "ABES EC",
  );
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [shortlistedIds, setShortlistedIds] = useState<string[]>(loadShortlist);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [inquiryModal, setInquiryModal] = useState<"visit" | "callback" | null>(
    null,
  );
  const [inquiryDate, setInquiryDate] = useState("");
  const [inquiryPhone, setInquiryPhone] = useState(user.phone || "");
  const [inquiryNote, setInquiryNote] = useState("");
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [interestedSent, setInterestedSent] = useState(false);

  useEffect(() => {
    if (listing) {
      document.title = `${listing.title} — RoomSync`;
      setSelectedCollege(listing.college);
      setActiveImageIdx(0);
    }
  }, [listing]);

  useEffect(() => {
    saveShortlist(shortlistedIds);
  }, [shortlistedIds]);

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const isListingOwner = Boolean(
    user.isLoggedIn &&
      user.role === "owner" &&
      listing?.ownerId &&
      listing.ownerId === user.id,
  );

  const submitInquiry = async (
    type: "interest" | "visit" | "callback",
    extra?: { preferredDate?: string; studentPhone?: string; note?: string },
  ) => {
    if (!listing) return;
    if (!user.isLoggedIn) {
      navigate("/auth");
      return;
    }

    setInquiryBusy(true);
    try {
      await apiClient.post("/inquiries", {
        listingId: listing.id,
        type,
        preferredDate: extra?.preferredDate ?? "",
        studentPhone: extra?.studentPhone ?? user.phone ?? "",
        note: extra?.note ?? "",
      });
      if (type === "interest") {
        setInterestedSent(true);
        showToast("Marked as interested — owner notified!");
      } else if (type === "visit") {
        showToast("Visit scheduled — track status in Chat.");
      } else {
        showToast("Callback requested — owner will reach out shortly.");
      }
      setInquiryModal(null);
      setInquiryDate("");
      setInquiryNote("");
    } catch {
      showToast("Could not submit request. Please try again.");
    } finally {
      setInquiryBusy(false);
    }
  };

  const handleInquiryFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inquiryModal) return;
    void submitInquiry(inquiryModal, {
      preferredDate: inquiryModal === "visit" ? inquiryDate : "",
      studentPhone: inquiryModal === "callback" ? inquiryPhone : user.phone,
      note: inquiryNote,
    });
  };

  if (!listing) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8E5] bg-white px-6 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
          Listing not found
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#111827]">
          We couldn&apos;t locate this property
        </h1>
        <p className="mt-2 max-w-[42ch] text-sm text-[#4B5563]">
          It may have been removed or the link may be outdated. Browse all verified
          stays near NCR campuses instead.
        </p>
        <Link
          to="/listings"
          className="mt-6 inline-flex min-h-10 items-center rounded-full bg-[#059669] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
        >
          Back to Flats &amp; PGs
        </Link>
      </div>
    );
  }

  const images = getListingImages(listing);
  const safeIdx = activeImageIdx % images.length;
  const isShortlisted = shortlistedIds.includes(listing.id);
  const computedDistance = getEstimatedDistanceKm(listing, selectedCollege);
  const walkMinutes = Math.max(4, Math.round(computedDistance * 12));
  const bedsTotal = listing.bedsTotal ?? 6;
  const bedsAvailable = listing.bedsAvailable ?? 2;
  const rating = listing.rating ?? 0;
  const reviewCount = listing.reviewCount ?? 0;
  const ownerInitial = (listing.ownerName || "O").charAt(0).toUpperCase();

  const handlePrevImage = () => {
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };
  const handleNextImage = () => {
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  };

  const handleToggleShortlist = () => {
    setShortlistedIds((prev) => {
      const exists = prev.includes(listing.id);
      showToast(exists ? "Removed from shortlist" : "Saved to shortlist");
      return exists
        ? prev.filter((item) => item !== listing.id)
        : [...prev, listing.id];
    });
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast("Listing link copied to clipboard");
  };

  return (
    <div className="flex w-full flex-col gap-6 pb-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#6B7280]"
      >
        <Link to="/" className="transition-colors hover:text-[#111827]">
          Home
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link to="/listings" className="transition-colors hover:text-[#111827]">
          Flats &amp; PGs
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate font-semibold text-[#111827]">
          {listing.title}
        </span>
      </nav>

      {/* Action Toast */}
      {actionToast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#A7F3D0] bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {actionToast}
        </div>
      )}

      {/* Image Gallery */}
      <section aria-label="Property photos" className="flex flex-col gap-3">
        <div className="relative aspect-[16/9] max-h-[460px] w-full overflow-hidden rounded-2xl border border-[#E2E8E5] bg-[#ECFDF5]">
          <img
            src={images[safeIdx] ?? FALLBACK_GALLERY_IMAGES[0]}
            alt={`${listing.title} photo ${safeIdx + 1}`}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                FALLBACK_GALLERY_IMAGES[0];
            }}
            className="h-full w-full object-cover"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/90 text-[#111827] shadow-sm backdrop-blur-sm transition hover:bg-white"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/90 text-[#111827] shadow-sm backdrop-blur-sm transition hover:bg-white"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </>
          )}

          {/* Counter Pill */}
          <span className="tabular-nums absolute bottom-4 right-4 rounded-full bg-[#111827]/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {safeIdx + 1} / {images.length}
          </span>
        </div>

        {/* Thumbnails Row */}
        {images.length > 1 && (
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {images.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-current={idx === safeIdx ? "true" : undefined}
                className={`relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                  idx === safeIdx
                    ? "border-[#059669] opacity-100"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt=""
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      FALLBACK_GALLERY_IMAGES[0];
                  }}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        {/* Left Column */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Badges & Actions Row */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
                {listing.type}
              </span>
              <span className="rounded-full border border-[#E2E8E5] bg-white px-3 py-1 text-xs font-semibold text-[#4B5563]">
                {listing.occupancy}
              </span>
              {listing.verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Verified
                </span>
              )}
              <span className="rounded-full border border-[#E2E8E5] bg-[#F3F6F4] px-3 py-1 text-xs font-medium text-[#4B5563]">
                Owner listed
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${getGenderBadgeClasses(
                  listing.gender,
                )}`}
              >
                {listing.gender}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share listing"
                className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E2E8E5] bg-white text-[#4B5563] transition-colors hover:border-[#059669]/40 hover:text-[#111827]"
              >
                <Share2 className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={handleToggleShortlist}
                aria-label={isShortlisted ? "Remove shortlist" : "Shortlist"}
                aria-pressed={isShortlisted}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E2E8E5] bg-white text-[#4B5563] transition-colors hover:border-[#FDA4AF] hover:text-[#E11D48]"
              >
                <Heart
                  className={`size-4 ${
                    isShortlisted ? "fill-[#E11D48] text-[#E11D48]" : ""
                  }`}
                  aria-hidden
                />
              </button>
              <button
                type="button"
                onClick={() =>
                  showToast("Thanks — our team will review this listing.")
                }
                aria-label="Report listing"
                className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E2E8E5] bg-white text-[#4B5563] transition-colors hover:border-[#FECACA] hover:text-[#DC2626]"
              >
                <Flag className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          {/* Title & Full Address */}
          <div>
            <h1 className="font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.35rem)] font-bold tracking-tight text-[#111827]">
              {listing.title}
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#4B5563]">
              <MapPin
                className="size-4 shrink-0 text-[#059669]"
                aria-hidden
              />
              <span>
                {listing.fullAddress ??
                  `${listing.locality}, near ${listing.college}`}
              </span>
            </p>

            {/* Compact Meta Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white px-3 py-1 text-xs font-semibold text-[#111827]">
                <Star className="size-3.5 fill-[#F97316] text-[#F97316]" aria-hidden />
                {rating.toFixed(1)} ({reviewCount})
              </span>
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white px-3 py-1 text-xs font-medium text-[#4B5563]">
                <MapPin className="size-3.5 text-[#059669]" aria-hidden />
                {listing.college} • {listing.distanceKm} km
              </span>
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white px-3 py-1 text-xs font-medium text-[#4B5563]">
                <Footprints className="size-3.5 text-[#059669]" aria-hidden />
                {Math.max(4, Math.round(listing.distanceKm * 12))} min walk
              </span>
              <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
                <BedDouble className="size-3.5" aria-hidden />
                {bedsAvailable}/{bedsTotal} beds
              </span>
            </div>
          </div>

          {/* Campus Distance Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-[#111827]">
                How far is your university?
              </h2>
              <p className="tabular-nums mt-1 text-sm text-[#4B5563]">
                Estimated{" "}
                <span className="font-semibold text-[#059669]">
                  {computedDistance} km
                </span>{" "}
                from {selectedCollege}
                {selectedCollege === listing.college
                  ? ` (~${walkMinutes} min walk)`
                  : ` (~${Math.max(10, Math.round(computedDistance * 2.6))} min commute)`}
              </p>
            </div>
            <div className="shrink-0">
              <label htmlFor="campus-distance-select" className="sr-only">
                Select university
              </label>
              <select
                id="campus-distance-select"
                value={selectedCollege}
                onChange={(e) =>
                  setSelectedCollege(e.target.value as ListingCollege)
                }
                className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-4 py-2 text-xs font-semibold text-[#111827] focus:border-[#059669] focus:bg-white focus:outline-none sm:w-auto"
              >
                {COLLEGES_ONLY.map((college) => (
                  <option key={college} value={college}>
                    {college}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section Tabs Pill Bar */}
          <div
            role="tablist"
            aria-label="Property information sections"
            className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border border-[#E2E8E5] bg-white p-1"
          >
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "cost", label: "Cost breakdown" },
                { id: "rules", label: "Rules & Policies" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#059669] text-white"
                      : "text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Overview / Cost / Rules Content */}
          {activeTab === "overview" && (
            <>
              {/* About this property */}
              <div className="rounded-2xl border border-[#E2E8E5] bg-white p-6">
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  About this property
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">
                  {listing.description}
                </p>
              </div>

              {/* Amenities — 3-column grid */}
              <div className="rounded-2xl border border-[#E2E8E5] bg-white p-6">
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  Amenities
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {AMENITY_TILES.map(({ label, icon: Icon }) => {
                    const available = getAmenityStatus(listing.amenities, label);
                    return (
                      <div
                        key={label}
                        className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                          available
                            ? "border-[#A7F3D0]/70 bg-[#ECFDF5]/60"
                            : "border-[#E2E8E5] bg-[#FAFCFB]"
                        }`}
                      >
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                            available
                              ? "bg-[#059669] text-white"
                              : "bg-[#E2E8E5] text-[#6B7280]"
                          }`}
                        >
                          <Icon className="size-4" aria-hidden />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111827]">
                            {label}
                          </p>
                          <p
                            className={`text-[11px] font-medium ${
                              available ? "text-[#047857]" : "text-[#6B7280]"
                            }`}
                          >
                            {available ? "Available" : "Not included"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === "cost" && (
            <div className="rounded-2xl border border-[#E2E8E5] bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Cost breakdown
              </h2>
              <div className="mt-4 divide-y divide-[#E2E8E5] text-sm">
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#4B5563]">Monthly Rent</span>
                  <span className="tabular-nums font-semibold text-[#111827]">
                    {formatINR(listing.rent)} / mo
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#4B5563]">Security Deposit</span>
                  <span className="tabular-nums font-semibold text-[#111827]">
                    {formatINR(listing.deposit)} (refundable)
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#4B5563]">Brokerage Fee</span>
                  <span className="tabular-nums font-semibold text-[#059669]">
                    ₹0 for students
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="font-semibold text-[#111827]">
                    Estimated Move-in Total
                  </span>
                  <span className="tabular-nums font-display text-lg font-bold text-[#059669]">
                    {formatINR(listing.rent + listing.deposit)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Rules & Policies — 2x2 grid of soft #F4F9F6 tiles */}
          <div className="rounded-2xl border border-[#E2E8E5] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Rules &amp; Policies
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F9F6] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                  Gender
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {listing.gender}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F9F6] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                  Curfew
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                  <Clock className="size-3.5 text-[#059669]" aria-hidden />
                  {listing.curfew ?? "10:00 PM"}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F9F6] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                  Visitors
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {listing.visitors ?? "Lounge access daytime"}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F9F6] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                  Gate Timing
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {listing.gateTiming ?? "6:00 AM – 10:00 PM"}
                </p>
              </div>
            </div>

            {listing.houseRules.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 border-t border-[#E2E8E5] pt-4 text-sm text-[#4B5563]">
                {listing.houseRules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span
                      aria-hidden
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#059669]"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right Sticky Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:col-span-1">
          <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-6 shadow-xs">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="tabular-nums font-display text-3xl font-bold tracking-tight text-[#059669]">
                  {formatINR(listing.rent)}
                </span>
                <span className="text-xs font-medium text-[#4B5563]">
                  per month
                </span>
              </div>
              {listing.rentNote && (
                <p className="tabular-nums mt-0.5 text-xs text-[#6B7280]">
                  {listing.rentNote}
                </p>
              )}

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
                <Sparkles className="size-3.5" aria-hidden />
                ₹0 brokerage for students
              </div>

              <p className="tabular-nums mt-3 text-xs font-medium text-[#4B5563]">
                Deposit:{" "}
                <span className="font-semibold text-[#111827]">
                  {formatINR(listing.deposit)}
                </span>
              </p>
            </div>

            {/* Owner Badge Row */}
            <div className="flex items-center gap-3 border-y border-[#E2E8E5] py-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] font-display text-sm font-bold text-[#059669]">
                {ownerInitial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827]">
                  {listing.ownerName}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                  <ShieldCheck className="size-3" aria-hidden />
                  Verified Owner
                </span>
              </div>
            </div>

            {/* CTA Buttons */}
            {isListingOwner ? (
              <div className="flex flex-col gap-2.5">
                <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2.5 text-xs font-medium text-[#9A3412]">
                  You manage this property. Open the owner view to review leads
                  and update beds.
                </div>
                <Link
                  to={`/owner/properties/${listing.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  Open Owner Management View
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const conv = await openOrCreateConversation({
                      type: "owner",
                      listing: {
                        id: listing.id,
                        title: listing.title,
                        rent: listing.rent,
                        ownerName: listing.ownerName,
                      },
                    });
                    navigate(`/chat?tab=messages&conv=${conv.id}`);
                  }}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#059669] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  <MessageSquare className="size-4" aria-hidden />
                  <span>Chat with Owner</span>
                </button>
                <button
                  type="button"
                  disabled={inquiryBusy || interestedSent}
                  onClick={() => void submitInquiry("interest")}
                  className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors disabled:cursor-default ${
                    interestedSent
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#059669]/35 bg-[#ECFDF5]/60 text-[#047857] hover:bg-[#ECFDF5]"
                  }`}
                >
                  <CheckCircle2 className="size-4" aria-hidden />
                  <span>{interestedSent ? "Interest Sent" : "I'm Interested"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!user.isLoggedIn) {
                      navigate("/auth");
                      return;
                    }
                    setInquiryModal("callback");
                  }}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E2E8E5] bg-white px-5 text-sm font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]/40"
                >
                  <Phone className="size-4 text-[#059669]" aria-hidden />
                  <span>Request Callback</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!user.isLoggedIn) {
                      navigate("/auth");
                      return;
                    }
                    setInquiryModal("visit");
                  }}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E2E8E5] bg-white px-5 text-sm font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]/40"
                >
                  <Calendar className="size-4 text-[#059669]" aria-hidden />
                  <span>Schedule a Visit</span>
                </button>
              </div>
            )}

            <p className="text-center text-[11px] leading-relaxed text-[#6B7280]">
              Always verify documents and meet through RoomSync.
            </p>
          </div>
        </aside>
      </div>

      {/* Visit / Callback Inquiry Modal */}
      {inquiryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setInquiryModal(null)}
            className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                {inquiryModal === "visit"
                  ? "Schedule a Visit"
                  : "Request Callback"}
              </h2>
              <button
                type="button"
                onClick={() => setInquiryModal(null)}
                aria-label="Close modal"
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <form
              onSubmit={handleInquiryFormSubmit}
              className="flex flex-col gap-4 px-6 py-5"
            >
              {inquiryModal === "visit" ? (
                <div>
                  <label
                    htmlFor="inq-date"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Preferred Date
                  </label>
                  <input
                    id="inq-date"
                    type="date"
                    required
                    value={inquiryDate}
                    onChange={(e) => setInquiryDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="inq-phone"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Phone Number
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    value={inquiryPhone}
                    onChange={(e) => setInquiryPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="inq-note"
                  className="mb-1 block text-xs font-semibold text-[#111827]"
                >
                  Note (optional)
                </label>
                <textarea
                  id="inq-note"
                  rows={3}
                  value={inquiryNote}
                  onChange={(e) => setInquiryNote(e.target.value)}
                  placeholder="Share preferred timing or any quick question..."
                  className="w-full resize-none rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8E5] pt-4">
                <button
                  type="button"
                  onClick={() => setInquiryModal(null)}
                  className="cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-5 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inquiryBusy}
                  className="cursor-pointer rounded-full bg-[#059669] px-6 py-2 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
                >
                  {inquiryBusy
                    ? "Sending..."
                    : inquiryModal === "visit"
                      ? "Confirm Visit Request"
                      : "Send Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
