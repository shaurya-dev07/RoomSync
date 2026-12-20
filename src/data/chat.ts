import type { UserRole } from "@/context/UserContext";
import type { Listing, ListingCollege } from "@/data/listings";

export type ConversationType = "match" | "owner";

export interface Conversation {
  id: string;
  type: ConversationType;
  title: string;
  subtitle: string;
  participantIds: string[];
  listingId?: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
}

export interface CommunityReply {
  id: string;
  postId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  college: ListingCollege;
  title: string;
  body: string;
  authorName: string;
  authorRole: UserRole;
  upvotes: number;
  upvotedByMe?: boolean;
  createdAt: string;
  replies: CommunityReply[];
}

export const CONVERSATIONS_STORAGE_KEY = "roomsync_conversations";
export const MESSAGES_STORAGE_KEY = "roomsync_messages";
export const COMMUNITY_STORAGE_KEY = "roomsync_community_posts";

const NOW = Date.now();
const minsAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000).toISOString();

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: "conv-match-ananya",
    type: "match",
    title: "Ananya Kulkarni",
    subtitle: "94% Match • ABES EC",
    participantIds: ["current-user", "student-ananya"],
    updatedAt: minsAgo(18),
  },
  {
    id: "conv-match-rohan",
    type: "match",
    title: "Rohan Mehta",
    subtitle: "91% Match • KIET",
    participantIds: ["current-user", "student-rohan"],
    updatedAt: hoursAgo(3),
  },
  {
    id: "conv-owner-shashi",
    type: "owner",
    title: "Shashi Girls PG",
    subtitle: "Shashi Girls PG • ₹7,000/mo",
    participantIds: ["current-user", "owner-shashi"],
    listingId: "shashi-girls-pg",
    updatedAt: hoursAgo(5),
  },
];

export const SEED_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    conversationId: "conv-match-ananya",
    senderId: "student-ananya",
    senderName: "Ananya Kulkarni",
    senderRole: "student",
    text: "Hey! Saw we both prefer quiet study hours and Crossings Republik near ABES EC. Have you shortlisted any 2 BHKs yet?",
    createdAt: minsAgo(42),
  },
  {
    id: "msg-2",
    conversationId: "conv-match-ananya",
    senderId: "student-ananya",
    senderName: "Ananya Kulkarni",
    senderRole: "student",
    text: "I was thinking of visiting Ajnara Gen X this weekend if you're free.",
    createdAt: minsAgo(18),
  },
  {
    id: "msg-3",
    conversationId: "conv-match-rohan",
    senderId: "student-rohan",
    senderName: "Rohan Mehta",
    senderRole: "student",
    text: "Hi! Are you looking to move in next month around Muradnagar? My budget is around ₹6,000/mo.",
    createdAt: hoursAgo(3),
  },
  {
    id: "msg-4",
    conversationId: "conv-owner-shashi",
    senderId: "owner-shashi",
    senderName: "Shashi Bala",
    senderRole: "owner",
    text: "Hello! Thanks for checking Shashi Girls PG. We have 2 double-sharing beds available for this semester with food and WiFi included.",
    createdAt: hoursAgo(5),
  },
];

export const SEED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "post-abes-girls-pg",
    college: "ABES EC",
    title: "Safe girls-only PGs near Crossings Republik under ₹8,000?",
    body: "Moving to Ghaziabad for 2nd year next month. Looking for recommendations within walking distance of ABES EC with reliable WiFi and decent home-style food.",
    authorName: "Megha Verma",
    authorRole: "student",
    upvotes: 18,
    upvotedByMe: false,
    createdAt: hoursAgo(4),
    replies: [
      {
        id: "rep-1",
        postId: "post-abes-girls-pg",
        senderName: "Ananya Kulkarni",
        senderRole: "student",
        text: "Shashi Girls PG on Crossings Republik Road is solid — 10 min walk and the food is actually good.",
        createdAt: hoursAgo(3),
      },
      {
        id: "rep-2",
        postId: "post-abes-girls-pg",
        senderName: "Shashi Bala",
        senderRole: "owner",
        text: "We currently have 2 double-sharing seats open. Feel free to message me directly for a weekend visit!",
        createdAt: hoursAgo(2),
      },
    ],
  },
  {
    id: "post-niet-electricity",
    college: "NIET",
    title: "What's the usual electricity unit rate in Knowledge Park 2?",
    body: "A couple of PGs I visited quote ₹10–₹12/unit for AC usage. Is that normal around KP-2 or should I look for all-inclusive rent?",
    authorName: "Aditya Raj",
    authorRole: "student",
    upvotes: 14,
    upvotedByMe: false,
    createdAt: hoursAgo(9),
    replies: [
      {
        id: "rep-3",
        postId: "post-niet-electricity",
        senderName: "Rohan Khanna",
        senderRole: "owner",
        text: "₹10/unit with a separate sub-meter is standard in KP-2 during summer months.",
        createdAt: hoursAgo(7),
      },
    ],
  },
  {
    id: "post-jss-commute",
    college: "JSS Noida",
    title: "Best commute option from Sector 62 PGs to JSS gate?",
    body: "For morning 8:30 AM classes, is e-rickshaw easily available near NH-24 or is it better to stay inside walking distance?",
    authorName: "Sneha Gupta",
    authorRole: "student",
    upvotes: 9,
    upvotedByMe: false,
    createdAt: hoursAgo(19),
    replies: [
      {
        id: "rep-4",
        postId: "post-jss-commute",
        senderName: "Kabir Malhotra",
        senderRole: "student",
        text: "E-rickshaws are everywhere from 7:45 AM, usually ₹10–₹20. Still worth staying within 1 km if you have labs.",
        createdAt: hoursAgo(14),
      },
    ],
  },
  {
    id: "post-akgec-tiffin",
    college: "AKGEC",
    title: "Reliable veg tiffin services near Avantika Colony / Shastri Nagar?",
    body: "Sharing a flat with two classmates near AKGEC and we're looking for a clean lunch + dinner tiffin service under ₹3,000/month.",
    authorName: "Harsh Tiwari",
    authorRole: "student",
    upvotes: 22,
    upvotedByMe: false,
    createdAt: hoursAgo(27),
    replies: [],
  },
];

export const MATCH_STARTER_CHIPS = [
  "Still looking near campus?",
  "What's your budget?",
  "Want to visit a flat together?",
] as const;

export const OWNER_STARTER_CHIPS = [
  "Is this room still available?",
  "What's included in rent?",
  "Can we schedule a visit?",
] as const;

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return SEED_CONVERSATIONS;
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        CONVERSATIONS_STORAGE_KEY,
        JSON.stringify(SEED_CONVERSATIONS),
      );
      return SEED_CONVERSATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as Conversation[])
      : SEED_CONVERSATIONS;
  } catch {
    return SEED_CONVERSATIONS;
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CONVERSATIONS_STORAGE_KEY,
      JSON.stringify(conversations),
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadMessages(): ChatMessage[] {
  if (typeof window === "undefined") return SEED_MESSAGES;
  try {
    const raw = window.localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        MESSAGES_STORAGE_KEY,
        JSON.stringify(SEED_MESSAGES),
      );
      return SEED_MESSAGES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : SEED_MESSAGES;
  } catch {
    return SEED_MESSAGES;
  }
}

export function saveMessages(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Ignore storage errors
  }
}

export function loadCommunityPosts(): CommunityPost[] {
  if (typeof window === "undefined") return SEED_COMMUNITY_POSTS;
  try {
    const raw = window.localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        COMMUNITY_STORAGE_KEY,
        JSON.stringify(SEED_COMMUNITY_POSTS),
      );
      return SEED_COMMUNITY_POSTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as CommunityPost[])
      : SEED_COMMUNITY_POSTS;
  } catch {
    return SEED_COMMUNITY_POSTS;
  }
}

export function saveCommunityPosts(posts: CommunityPost[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Ignore storage errors
  }
}

export interface OpenConversationInput {
  type: ConversationType;
  targetUser?: {
    id: string;
    name: string;
    subtitle?: string;
  };
  listing?: Pick<Listing, "id" | "title" | "rent" | "ownerName">;
}

export function openOrCreateConversationInStorage(
  input: OpenConversationInput,
  currentUserId = "current-user",
): Conversation {
  const existingList = loadConversations();

  if (input.type === "owner" && input.listing) {
    const found = existingList.find(
      (c) => c.type === "owner" && c.listingId === input.listing?.id,
    );
    if (found) return found;

    const created: Conversation = {
      id: `conv-owner-${input.listing.id}`,
      type: "owner",
      title: input.listing.title,
      subtitle: `${input.listing.title} • ₹${input.listing.rent.toLocaleString("en-IN")}/mo`,
      participantIds: [currentUserId, `owner-${input.listing.id}`],
      listingId: input.listing.id,
      updatedAt: new Date().toISOString(),
    };
    saveConversations([created, ...existingList]);
    return created;
  }

  const targetId = input.targetUser?.id ?? `match-${Date.now()}`;
  const found = existingList.find(
    (c) => c.type === "match" && c.participantIds.includes(targetId),
  );
  if (found) return found;

  const created: Conversation = {
    id: `conv-match-${targetId}`,
    type: "match",
    title: input.targetUser?.name ?? "Roommate Match",
    subtitle: input.targetUser?.subtitle ?? "Compatible Match",
    participantIds: [currentUserId, targetId],
    updatedAt: new Date().toISOString(),
  };
  saveConversations([created, ...existingList]);
  return created;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatTimeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Now";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export interface ApiConversationDoc {
  _id?: string;
  id?: string;
  type: ConversationType;
  title: string;
  subtitle?: string;
  participantIds?: Array<string | { _id?: string }>;
  listingId?: string | { _id?: string } | null;
  updatedAt?: string;
}

export interface ApiMessageDoc {
  _id?: string;
  id?: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt?: string;
}

export interface ApiCommunityReplyDoc {
  _id?: string;
  id?: string;
  authorId?: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt?: string;
}

export interface ApiCommunityPostDoc {
  _id?: string;
  id?: string;
  college: ListingCollege;
  question: string;
  details?: string;
  authorName: string;
  authorRole: UserRole;
  upvotes?: Array<string | { _id?: string }>;
  createdAt?: string;
  replies?: ApiCommunityReplyDoc[];
}

export function normalizeApiConversation(doc: ApiConversationDoc): Conversation {
  const participants = Array.isArray(doc.participantIds)
    ? doc.participantIds.map((p) => (typeof p === "string" ? p : String(p?._id || "")))
    : [];
  const listingId =
    typeof doc.listingId === "string"
      ? doc.listingId
      : doc.listingId && typeof doc.listingId === "object"
        ? String(doc.listingId._id || "")
        : undefined;

  return {
    id: String(doc._id || doc.id || ""),
    type: doc.type === "owner" ? "owner" : "match",
    title: doc.title || "Conversation",
    subtitle: doc.subtitle || "",
    participantIds: participants,
    listingId: listingId || undefined,
    updatedAt: doc.updatedAt || new Date().toISOString(),
  };
}

export function normalizeApiMessage(doc: ApiMessageDoc): ChatMessage {
  return {
    id: String(doc._id || doc.id || `msg-${Date.now()}`),
    conversationId: String(doc.conversationId),
    senderId: String(doc.senderId),
    senderName: doc.senderName || "Member",
    senderRole: doc.senderRole === "owner" ? "owner" : "student",
    text: doc.text,
    createdAt: doc.createdAt || new Date().toISOString(),
  };
}

export function normalizeApiCommunityPost(
  doc: ApiCommunityPostDoc,
  currentUserId: string,
): CommunityPost {
  const postId = String(doc._id || doc.id || "");
  const upvoteList = Array.isArray(doc.upvotes)
    ? doc.upvotes.map((u) => (typeof u === "string" ? u : String(u?._id || "")))
    : [];

  return {
    id: postId,
    college: doc.college,
    title: doc.question,
    body: doc.details || "",
    authorName: doc.authorName || "Member",
    authorRole: doc.authorRole === "owner" ? "owner" : "student",
    upvotes: upvoteList.length,
    upvotedByMe: Boolean(currentUserId && upvoteList.includes(currentUserId)),
    createdAt: doc.createdAt || new Date().toISOString(),
    replies: Array.isArray(doc.replies)
      ? doc.replies.map((r) => ({
          id: String(r._id || r.id || `rep-${Date.now()}`),
          postId,
          senderName: r.authorName || "Member",
          senderRole: r.authorRole === "owner" ? "owner" : "student",
          text: r.text,
          createdAt: r.createdAt || new Date().toISOString(),
        }))
      : [],
  };
}
