import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import axios from "axios";
import { apiClient } from "@/api/client";
import { useUser } from "@/context/UserContext";
import {
  AMENITY_OPTIONS,
  COLLEGES_ONLY,
  FALLBACK_GALLERY_IMAGES,
  formatINR,
  normalizeApiListing,
  type ApiListingDoc,
  type Listing,
  type ListingCollege,
  type ListingGender,
  type ListingType,
  type OccupancyOption,
} from "@/data/listings";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getGenderBadgeClasses(gender: ListingGender): string {
  if (gender === "Girls Only") return "bg-[#FFE4E6] text-[#9F1239]";
  if (gender === "Boys Only") return "bg-[#DBEAFE] text-[#1E40AF]";
  return "bg-[#D1FAE5] text-[#065F46]";
}

export function OwnerDashboardPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthLoading } = useUser();

  const [publishedListings, setPublishedListings] = useState<Listing[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Structured publish form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ListingType>("PG");
  const [occupancy, setOccupancy] = useState<OccupancyOption>("Double");
  const [bedsTotal, setBedsTotal] = useState("6");
  const [bedsAvailable, setBedsAvailable] = useState("3");
  const [address, setAddress] = useState("");
  const [college, setCollege] = useState<ListingCollege>("ABES EC");
  const [distanceKm, setDistanceKm] = useState("0.7");
  const [rent, setRent] = useState("7500");
  const [deposit, setDeposit] = useState("7500");
  const [gender, setGender] = useState<ListingGender>("Girls Only");
  const [curfew, setCurfew] = useState("10:00 PM");
  const [visitors, setVisitors] = useState("Lounge only until 7 PM");
  const [gateTiming, setGateTiming] = useState("6:00 AM – 10:00 PM");
  const [amenities, setAmenities] = useState<string[]>([
    "WiFi",
    "AC",
    "Food",
    "Power Backup",
  ]);
  const [photo1, setPhoto1] = useState("");
  const [photo2, setPhoto2] = useState("");
  const [photo3, setPhoto3] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFormOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!user.isLoggedIn || user.role !== "owner") return;
    let cancelled = false;
    apiClient
      .get("/listings/owner/mine")
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.listings)
          ? (res.data.listings as ApiListingDoc[])
          : [];
        setPublishedListings(docs.map(normalizeApiListing));
      })
      .catch(() => {
        // Keep empty state on fetch error
      });
    return () => {
      cancelled = true;
    };
  }, [user.isLoggedIn, user.role]);

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-sm text-[#4B5563]">
        Checking account session...
      </div>
    );
  }

  if (!user.isLoggedIn || user.role !== "owner") {
    return <Navigate to="/auth" replace />;
  }

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item],
    );
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setType("PG");
    setOccupancy("Double");
    setBedsTotal("6");
    setBedsAvailable("3");
    setAddress("");
    setCollege("ABES EC");
    setDistanceKm("0.7");
    setRent("7500");
    setDeposit("7500");
    setGender("Girls Only");
    setCurfew("10:00 PM");
    setVisitors("Lounge only until 7 PM");
    setGateTiming("6:00 AM – 10:00 PM");
    setAmenities(["WiFi", "AC", "Food", "Power Backup"]);
    setPhoto1("");
    setPhoto2("");
    setPhoto3("");
    setFormError(null);
  };

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedAddress = address.trim();
    const rentNum = Number(rent);
    const depositNum = Number(deposit);
    const distNum = Number(distanceKm);
    const totalBedsNum = Math.max(1, Number(bedsTotal) || 1);
    const availBedsNum = Math.min(
      totalBedsNum,
      Math.max(0, Number(bedsAvailable) || 0),
    );

    if (!trimmedTitle) {
      setFormError("Please enter a property title.");
      return;
    }
    if (!trimmedAddress) {
      setFormError("Please enter the property address or locality.");
      return;
    }
    if (!Number.isFinite(rentNum) || rentNum <= 0) {
      setFormError("Please enter a valid monthly rent.");
      return;
    }

    const enteredPhotos = [photo1.trim(), photo2.trim(), photo3.trim()].filter(
      Boolean,
    );
    const galleryImages =
      enteredPhotos.length > 0 ? enteredPhotos : FALLBACK_GALLERY_IMAGES;

    setIsPublishing(true);
    try {
      const res = await apiClient.post("/listings", {
        title: trimmedTitle,
        description:
          description.trim() ||
          `Well-maintained student ${type.toLowerCase()} near ${college} with transparent rent and essential amenities.`,
        type,
        gender,
        college,
        area: trimmedAddress.split(",")[0]?.trim() || trimmedAddress,
        address: trimmedAddress,
        distanceFromCampus: Number(
          (Number.isFinite(distNum) ? distNum : 0.7).toFixed(1),
        ),
        occupancy,
        totalBeds: totalBedsNum,
        availableBeds: availBedsNum,
        rent: rentNum,
        deposit: Number.isFinite(depositNum) ? depositNum : rentNum,
        amenities: amenities.length > 0 ? amenities : ["WiFi"],
        rules: {
          curfew: curfew.trim() || "10:00 PM",
          visitors: visitors.trim() || "Lounge only",
          gateTiming: gateTiming.trim() || "6:00 AM – 10:00 PM",
        },
        images: galleryImages,
      });

      const created = normalizeApiListing(res.data.listing as ApiListingDoc);
      setPublishedListings((prev) => [created, ...prev]);
      setIsFormOpen(false);
      resetForm();
      navigate(`/listings/${created.id}`);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: string } | undefined;
        setFormError(data?.message || "Failed to publish property.");
      } else {
        setFormError("Failed to publish property.");
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/listings/${id}`);
      setPublishedListings((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Ignore delete error gracefully
    }
  };

  const totalBedsCount = publishedListings.reduce(
    (sum, item) => sum + (item.bedsAvailable ?? 0),
    0,
  );

  return (
    <div className="flex w-full flex-col gap-7">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-[11px] font-semibold text-[#C2410C]">
            <ShieldCheck className="size-3.5" aria-hidden />
            Owner Portal
          </div>
          <h1 className="mt-2 font-display text-[clamp(1.85rem,1.4rem+1.6vw,2.5rem)] font-bold tracking-tight text-[#111827]">
            Owner Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Welcome back{user.name ? `, ${user.name}` : ""}. Publish stays and
            manage your active campus listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/chat?tab=messages"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#E2E8E5] bg-white px-5 text-sm font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]"
          >
            <MessageSquare className="size-4 text-[#059669]" aria-hidden />
            <span>Messages</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#059669] px-6 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <Plus className="size-4" aria-hidden />
            <span>Publish New Property</span>
          </button>
        </div>
      </header>

      {/* Summary Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            Published Listings
          </p>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#111827]">
            {publishedListings.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            Available Beds
          </p>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#059669]">
            {totalBedsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            Listing Status
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#059669]">
            <CheckCircle2 className="size-4" aria-hidden />
            Live on Student Directory
          </p>
        </div>
      </section>

      {/* Published Listings List */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            Your Published Properties
          </h2>
          <Link
            to="/listings"
            className="text-xs font-semibold text-[#059669] transition-colors hover:text-[#047857]"
          >
            View Student Directory →
          </Link>
        </div>

        {publishedListings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5D0] bg-white px-6 py-16 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
              <Building2 className="size-6" aria-hidden />
            </span>
            <p className="mt-4 font-display text-base font-bold text-[#111827]">
              No properties published yet
            </p>
            <p className="mt-1 max-w-[40ch] text-sm text-[#4B5563]">
              Publish your first PG or flat so students near NCR campuses can
              discover it immediately.
            </p>
            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857]"
            >
              <Plus className="size-4" aria-hidden />
              <span>Publish New Property</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {publishedListings.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-4 transition-colors hover:border-[#059669]/40 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/owner/properties/${item.id}`}
                  className="flex min-w-0 flex-1 items-center gap-4"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        FALLBACK_GALLERY_IMAGES[0];
                    }}
                    className="h-20 w-28 shrink-0 rounded-xl border border-[#E2E8E5] object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-display text-base font-bold text-[#111827]">
                        {item.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getGenderBadgeClasses(
                          item.gender,
                        )}`}
                      >
                        {item.gender}
                      </span>
                    </div>
                    <p className="tabular-nums mt-1 flex items-center gap-1 text-xs text-[#4B5563]">
                      <MapPin className="size-3.5 text-[#059669]" aria-hidden />
                      <span className="truncate">
                        {item.distanceKm} km from {item.college} •{" "}
                        {item.locality}
                      </span>
                    </p>
                    <p className="tabular-nums mt-1.5 flex items-center gap-3 text-xs font-semibold text-[#111827]">
                      <span className="text-[#059669]">
                        {formatINR(item.rent)}/mo
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#4B5563]">
                        <BedDouble className="size-3.5" aria-hidden />
                        {item.bedsAvailable ?? 0}/{item.bedsTotal ?? 0} beds
                      </span>
                    </p>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    to={`/owner/properties/${item.id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]"
                  >
                    <span>Manage</span>
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E2E8E5] bg-white text-[#6B7280] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Publish New Property Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="publish-property-heading"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 12 }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4">
                <div>
                  <h2
                    id="publish-property-heading"
                    className="font-display text-lg font-bold text-[#111827]"
                  >
                    Publish New Property
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  aria-label="Close publish form"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F6F4] hover:text-[#111827]"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              <form
                onSubmit={handlePublish}
                className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5"
              >
                {/* Basic */}
                <fieldset className="flex flex-col gap-3.5">
                  <legend className="text-xs font-semibold uppercase tracking-[0.08em] text-[#059669]">
                    Basic Details
                  </legend>
                  <div>
                    <label
                      htmlFor="od-title"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Property Title
                    </label>
                    <input
                      id="od-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Emerald Residency Girls PG"
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="od-desc"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Description
                    </label>
                    <textarea
                      id="od-desc"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Highlight room comfort, food, neighborhood, and safety..."
                      className="w-full resize-none rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label
                        htmlFor="od-type"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Type
                      </label>
                      <select
                        id="od-type"
                        value={type}
                        onChange={(e) => setType(e.target.value as ListingType)}
                        className="w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      >
                        <option value="PG">PG</option>
                        <option value="Flat">Flat</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="od-occ"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Occupancy
                      </label>
                      <select
                        id="od-occ"
                        value={occupancy}
                        onChange={(e) =>
                          setOccupancy(e.target.value as OccupancyOption)
                        }
                        className="w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      >
                        <option value="Single">Single</option>
                        <option value="Double">Double</option>
                        <option value="Triple">Triple</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="od-beds-total"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Total Beds
                      </label>
                      <input
                        id="od-beds-total"
                        type="number"
                        min="1"
                        value={bedsTotal}
                        onChange={(e) => setBedsTotal(e.target.value)}
                        className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="od-beds-avail"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Available Beds
                      </label>
                      <input
                        id="od-beds-avail"
                        type="number"
                        min="0"
                        value={bedsAvailable}
                        onChange={(e) => setBedsAvailable(e.target.value)}
                        className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-3">
                      <label
                        htmlFor="od-address"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Full Address / Locality
                      </label>
                      <input
                        id="od-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g. Plot 22, Crossings Republik, Ghaziabad"
                        className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="od-college"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Target College
                      </label>
                      <select
                        id="od-college"
                        value={college}
                        onChange={(e) =>
                          setCollege(e.target.value as ListingCollege)
                        }
                        className="w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      >
                        {COLLEGES_ONLY.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="od-distance"
                        className="mb-1 block text-xs font-semibold text-[#111827]"
                      >
                        Distance (km)
                      </label>
                      <input
                        id="od-distance"
                        type="number"
                        min="0"
                        step="0.1"
                        value={distanceKm}
                        onChange={(e) => setDistanceKm(e.target.value)}
                        className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                      />
                    </div>
                  </div>
                </fieldset>

                {/* Pricing */}
                <fieldset className="grid grid-cols-2 gap-3 border-t border-[#E2E8E5] pt-4">
                  <legend className="text-xs font-semibold uppercase tracking-[0.08em] text-[#059669]">
                    Pricing
                  </legend>
                  <div>
                    <label
                      htmlFor="od-rent"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Monthly Rent (₹)
                    </label>
                    <input
                      id="od-rent"
                      type="number"
                      min="0"
                      step="100"
                      value={rent}
                      onChange={(e) => setRent(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="od-deposit"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Security Deposit (₹)
                    </label>
                    <input
                      id="od-deposit"
                      type="number"
                      min="0"
                      step="100"
                      value={deposit}
                      onChange={(e) => setDeposit(e.target.value)}
                      className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </fieldset>

                {/* Rules & Policies */}
                <fieldset className="grid grid-cols-1 gap-3 border-t border-[#E2E8E5] pt-4 sm:grid-cols-2">
                  <legend className="text-xs font-semibold uppercase tracking-[0.08em] text-[#059669]">
                    Rules &amp; Policies
                  </legend>
                  <div>
                    <label
                      htmlFor="od-gender"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Gender Eligibility
                    </label>
                    <select
                      id="od-gender"
                      value={gender}
                      onChange={(e) =>
                        setGender(e.target.value as ListingGender)
                      }
                      className="w-full rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    >
                      <option value="Girls Only">Girls Only</option>
                      <option value="Boys Only">Boys Only</option>
                      <option value="Co-ed">Co-ed</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="od-curfew"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Curfew
                    </label>
                    <input
                      id="od-curfew"
                      type="text"
                      value={curfew}
                      onChange={(e) => setCurfew(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="od-visitors"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Visitors
                    </label>
                    <input
                      id="od-visitors"
                      type="text"
                      value={visitors}
                      onChange={(e) => setVisitors(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="od-gate"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Gate Timing
                    </label>
                    <input
                      id="od-gate"
                      type="text"
                      value={gateTiming}
                      onChange={(e) => setGateTiming(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </fieldset>

                {/* Amenities */}
                <fieldset className="border-t border-[#E2E8E5] pt-4">
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#059669]">
                    Amenities
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {AMENITY_OPTIONS.map((amenity) => {
                      const selected = amenities.includes(amenity);
                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() => toggleAmenity(amenity)}
                          aria-pressed={selected}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            selected
                              ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                              : "border-[#E2E8E5] bg-[#FAFCFB] text-[#4B5563] hover:border-[#059669]/40"
                          }`}
                        >
                          {selected && <Check className="size-3.5" aria-hidden />}
                          {amenity}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Photos */}
                <fieldset className="flex flex-col gap-2.5 border-t border-[#E2E8E5] pt-4">
                  <legend className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#059669]">
                    Photos (1–3 optional URLs)
                  </legend>
                  <input
                    type="url"
                    value={photo1}
                    onChange={(e) => setPhoto1(e.target.value)}
                    placeholder="Photo 1 URL (optional — uses default room photo if blank)"
                    className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                  />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="url"
                      value={photo2}
                      onChange={(e) => setPhoto2(e.target.value)}
                      placeholder="Photo 2 URL (optional)"
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                    />
                    <input
                      type="url"
                      value={photo3}
                      onChange={(e) => setPhoto3(e.target.value)}
                      placeholder="Photo 3 URL (optional)"
                      className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </fieldset>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-medium text-[#B91C1C]"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8E5] pt-4">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F6F4]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPublishing}
                    className="cursor-pointer rounded-full bg-[#059669] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isPublishing ? "Publishing..." : "Publish Property"}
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
