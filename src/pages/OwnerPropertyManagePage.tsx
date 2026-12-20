import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  Heart,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Trash2,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser } from "@/context/UserContext";
import { formatTimeLabel } from "@/data/chat";
import {
  formatINR,
  normalizeApiListing,
  type ApiListingDoc,
  type Listing,
} from "@/data/listings";

type InquiryType = "interest" | "visit" | "callback";
type InquiryStatus = "new" | "contacted" | "scheduled" | "closed";
type LeadFilter = "all" | InquiryType;

interface InquiryDoc {
  _id: string;
  listingId: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  type: InquiryType;
  preferredDate?: string;
  note?: string;
  status: InquiryStatus;
  createdAt: string;
}

const LEAD_FILTERS: { id: LeadFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "interest", label: "Interested" },
  { id: "visit", label: "Visits" },
  { id: "callback", label: "Callbacks" },
];

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "scheduled", label: "Scheduled" },
  { value: "closed", label: "Closed" },
];

function getTypeBadge(type: InquiryType) {
  if (type === "interest")
    return {
      label: "Interested",
      cls: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    };
  if (type === "visit")
    return {
      label: "Visit",
      cls: "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]",
    };
  return {
    label: "Callback",
    cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
  };
}

export function OwnerPropertyManagePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthLoading, openOrCreateConversation } = useUser();

  const [listing, setListing] = useState<Listing | null>(null);
  const [inquiries, setInquiries] = useState<InquiryDoc[]>([]);
  const [counts, setCounts] = useState({
    interestedCount: 0,
    visitCount: 0,
    callbackCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [leadFilter, setLeadFilter] = useState<LeadFilter>("all");

  // Edit modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editRent, setEditRent] = useState("");
  const [editBeds, setEditBeds] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  useEffect(() => {
    if (!user.isLoggedIn || user.role !== "owner" || !id) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([
      apiClient.get(`/listings/${id}`),
      apiClient.get(`/inquiries/listing/${id}`),
    ])
      .then(([listingRes, inqRes]) => {
        if (cancelled) return;
        const doc = listingRes.data?.listing as ApiListingDoc | undefined;
        if (doc) {
          const normalized = normalizeApiListing(doc);
          setListing(normalized);
          setEditRent(String(normalized.rent));
          setEditBeds(String(normalized.bedsAvailable ?? 0));
        }
        const inqDocs = Array.isArray(inqRes.data?.inquiries)
          ? (inqRes.data.inquiries as InquiryDoc[])
          : [];
        setInquiries(inqDocs);
        if (inqRes.data?.counts) {
          setCounts(inqRes.data.counts);
        }
      })
      .catch(() => {
        if (!cancelled) setListing(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, user.isLoggedIn, user.role]);

  const filteredInquiries = useMemo(() => {
    if (leadFilter === "all") return inquiries;
    return inquiries.filter((i) => i.type === leadFilter);
  }, [inquiries, leadFilter]);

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

  if (loading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center text-sm text-[#4B5563]">
        Loading property &amp; student inquiries...
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-[#E2E8E5] bg-white px-6 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-[#111827]">
          Property not found
        </h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          We couldn&apos;t load this listing or you don&apos;t have permission
          to manage it.
        </p>
        <Link
          to="/owner/dashboard"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857]"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const handleStatusChange = async (
    inquiryId: string,
    nextStatus: InquiryStatus,
  ) => {
    setInquiries((prev) =>
      prev.map((item) =>
        item._id === inquiryId ? { ...item, status: nextStatus } : item,
      ),
    );
    try {
      await apiClient.put(`/inquiries/${inquiryId}/status`, {
        status: nextStatus,
      });
    } catch {
      // Revert would happen on next refresh if failed
    }
  };

  const handleMessageStudent = async (inq: InquiryDoc) => {
    const conv = await openOrCreateConversation({
      type: "owner",
      targetUser: {
        id: inq.studentId,
        name: inq.studentName || "Student",
        subtitle: `${listing.title} • ${inq.type}`,
      },
      listing: {
        id: listing.id,
        title: listing.title,
        rent: listing.rent,
        ownerName: listing.ownerName,
      },
    });
    navigate(`/chat?tab=messages&conv=${conv.id}`);
  };

  const handleEditSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rentNum = Number(editRent);
    const bedsNum = Math.max(0, Number(editBeds) || 0);
    if (!Number.isFinite(rentNum) || rentNum <= 0) return;

    setEditBusy(true);
    try {
      const res = await apiClient.put(`/listings/${listing.id}`, {
        rent: rentNum,
        availableBeds: bedsNum,
      });
      if (res.data?.listing) {
        setListing(normalizeApiListing(res.data.listing as ApiListingDoc));
      }
      setIsEditOpen(false);
    } finally {
      setEditBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${listing.title}" permanently?`)) return;
    try {
      await apiClient.delete(`/listings/${listing.id}`);
      navigate("/owner/dashboard");
    } catch {
      // Ignore error gracefully
    }
  };

  return (
    <div className="flex w-full flex-col gap-7">
      {/* Back link & Header */}
      <div className="flex flex-col gap-4">
        <Link
          to="/owner/dashboard"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:text-[#111827]"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to Owner Dashboard
        </Link>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
              Property Management
            </p>
            <h1 className="mt-1 font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.35rem)] font-bold tracking-tight text-[#111827]">
              {listing.title}
            </h1>
            <p className="tabular-nums mt-1 flex flex-wrap items-center gap-2 text-sm text-[#4B5563]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5 text-[#059669]" aria-hidden />
                {listing.locality} • {listing.college}
              </span>
              <span className="font-semibold text-[#059669]">
                • {formatINR(listing.rent)}/mo
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white px-4 text-xs font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]"
            >
              <Pencil className="size-3.5 text-[#059669]" aria-hidden />
              Edit Rent &amp; Beds
            </button>
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#FECACA] bg-white px-4 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2]"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Delete Listing
            </button>
          </div>
        </header>
      </div>

      {/* Top Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            <Heart className="size-3.5 text-[#059669]" aria-hidden />
            Interested Students
          </div>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#111827]">
            {counts.interestedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            <Calendar className="size-3.5 text-[#F97316]" aria-hidden />
            Scheduled Visits
          </div>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#111827]">
            {counts.visitCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            <Phone className="size-3.5 text-[#0284C7]" aria-hidden />
            Callback Requests
          </div>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#111827]">
            {counts.callbackCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
            <BedDouble className="size-3.5 text-[#059669]" aria-hidden />
            Available Beds
          </div>
          <p className="tabular-nums mt-2 font-display text-3xl font-bold text-[#059669]">
            {listing.bedsAvailable ?? 0}
          </p>
        </div>
      </section>

      {/* Leads & Inquiries Table */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            Leads &amp; Inquiries
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {LEAD_FILTERS.map((f) => {
              const active = leadFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLeadFilter(f.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#E2E8E5] bg-[#FAFCFB] text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredInquiries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5D0] bg-[#FAFCFB] px-6 py-12 text-center">
            <p className="font-display text-sm font-bold text-[#111827]">
              No inquiries in this view yet
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              When students express interest, schedule a visit, or request a
              callback, they will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8E5] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Phone</th>
                  <th className="py-3 pr-4">Preferred Date / Note</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5]">
                {filteredInquiries.map((inq) => {
                  const badge = getTypeBadge(inq.type);
                  return (
                    <tr key={inq._id} className="align-middle">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#111827]">
                          {inq.studentName || "Student"}
                        </p>
                        <p className="tabular-nums text-[11px] text-[#6B7280]">
                          {formatTimeLabel(inq.createdAt)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="tabular-nums py-3.5 pr-4 text-xs text-[#4B5563]">
                        {inq.studentPhone || "—"}
                      </td>
                      <td className="max-w-[240px] py-3.5 pr-4 text-xs text-[#4B5563]">
                        {inq.preferredDate && (
                          <p className="tabular-nums font-semibold text-[#111827]">
                            {inq.preferredDate}
                          </p>
                        )}
                        <p className="truncate">{inq.note || "—"}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <select
                          aria-label={`Status for ${inq.studentName}`}
                          value={inq.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              inq._id,
                              e.target.value as InquiryStatus,
                            )
                          }
                          className="rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3 py-1 text-xs font-semibold text-[#111827] focus:border-[#059669] focus:outline-none"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleMessageStudent(inq)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
                        >
                          <MessageSquare className="size-3.5" aria-hidden />
                          Message Student
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Edit Rent & Beds Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsEditOpen(false)}
            className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#111827]">
                Edit Rent &amp; Available Beds
              </h2>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="Close modal"
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <form
              onSubmit={handleEditSave}
              className="flex flex-col gap-4 px-6 py-5"
            >
              <div>
                <label
                  htmlFor="edit-rent"
                  className="mb-1 block text-xs font-semibold text-[#111827]"
                >
                  Monthly Rent (₹)
                </label>
                <input
                  id="edit-rent"
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={editRent}
                  onChange={(e) => setEditRent(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-beds"
                  className="mb-1 block text-xs font-semibold text-[#111827]"
                >
                  Available Beds
                </label>
                <input
                  id="edit-beds"
                  type="number"
                  min="0"
                  required
                  value={editBeds}
                  onChange={(e) => setEditBeds(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[#E2E8E5] pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#111827]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="cursor-pointer rounded-full bg-[#059669] px-5 py-2 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
                >
                  {editBusy ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
