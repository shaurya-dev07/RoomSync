import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { io, type Socket } from "socket.io-client";
import {
  ArrowBigUp,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useUser, type UserRole } from "@/context/UserContext";
import { COLLEGES_ONLY, type ListingCollege } from "@/data/listings";
import {
  MATCH_STARTER_CHIPS,
  OWNER_STARTER_CHIPS,
  formatTimeLabel,
  getInitials,
  loadCommunityPosts,
  loadConversations,
  loadMessages,
  normalizeApiCommunityPost,
  normalizeApiConversation,
  normalizeApiMessage,
  saveCommunityPosts,
  saveConversations,
  saveMessages,
  type ApiCommunityPostDoc,
  type ApiConversationDoc,
  type ApiMessageDoc,
  type ChatMessage,
  type CommunityPost,
  type Conversation,
} from "@/data/chat";

type ChatTab = "messages" | "community";
type StudentInboxFilter = "all" | "match" | "owner";
type OwnerInboxFilter = "all" | "owner";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const COMMUNITY_COLLEGES = ["All", ...COLLEGES_ONLY] as const;
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

function isMongoObjectId(value: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(value);
}

export function ChatPage({
  initialTab = "messages",
}: {
  initialTab?: ChatTab;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { user } = useUser();
  const [signedOutMessagesRequested, setSignedOutMessagesRequested] = useState(false);

  const isOwner = user.isLoggedIn && user.role === "owner";
  const currentSenderId =
    user.id || (user.email ? `user-${user.email}` : "current-user");
  const currentSenderName =
    user.name || (isOwner ? "Property Owner" : "Student");
  const currentSenderRole: UserRole = isOwner ? "owner" : "student";

  // Top tab state synced with ?tab= and route default (owners always see Messages only)
  const tabParam = searchParams.get("tab");
  const activeTab: ChatTab = !user.isLoggedIn
    ? signedOutMessagesRequested ? "messages" : "community"
    : isOwner
    ? "messages"
    : tabParam === "community"
      ? "community"
      : tabParam === "messages"
        ? "messages"
        : initialTab;

  const setActiveTab = (next: ChatTab) => {
    if (!user.isLoggedIn) {
      setSignedOutMessagesRequested(next === "messages");
    }
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    setSearchParams(params, { replace: true });
  };

  // Messages state (never seed mock conversations/messages for Property Owners)
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    !user.isLoggedIn || isOwner ? [] : loadConversations(),
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    !user.isLoggedIn || isOwner ? [] : loadMessages(),
  );
  const [selectedConvId, setSelectedConvId] = useState<string>(() => {
    const paramConv = searchParams.get("conv");
    if (!user.isLoggedIn || isOwner) return "";
    const loaded = loadConversations();
    if (paramConv && loaded.some((c) => c.id === paramConv)) return paramConv;
    return loaded[0]?.id ?? "";
  });
  const [convSearch, setConvSearch] = useState("");
  const [studentFilter, setStudentFilter] =
    useState<StudentInboxFilter>("all");
  const [ownerFilter, setOwnerFilter] = useState<OwnerInboxFilter>("all");
  const [composerText, setComposerText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const activeConvIdRef = useRef<string>("");

  // Purge private chat data immediately when auth is absent or expires.
  useEffect(() => {
    if (user.isLoggedIn) return;
    setConversations([]);
    setSelectedConvId("");
    setMessages([]);
    activeConvIdRef.current = "";
  }, [user.isLoggedIn]);

  // Connect Socket.IO on mount, disconnect cleanly on unmount
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const handleConnect = () => {
      if (user.isLoggedIn && activeConvIdRef.current) {
        socket.emit("join_conversation", String(activeConvIdRef.current));
      }
    };

    const handleReceiveMessage = (rawMsg: ApiMessageDoc) => {
      if (!user.isLoggedIn) return;
      if (!rawMsg || !rawMsg.conversationId) return;
      const incoming = normalizeApiMessage(rawMsg);
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.id === incoming.conversationId
            ? { ...c, updatedAt: incoming.createdAt }
            : c,
        ),
      );
    };

    socket.on("connect", handleConnect);
    socket.on("receive_message", handleReceiveMessage);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("receive_message", handleReceiveMessage);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user.isLoggedIn]);

  // Load conversations from backend API when logged in
  useEffect(() => {
    if (!user.isLoggedIn) {
      setConversations([]);
      setSelectedConvId("");
      setMessages([]);
      return;
    }

    let cancelled = false;
    apiClient
      .get("/conversations")
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.conversations)
          ? (res.data.conversations as ApiConversationDoc[])
          : [];
        const normalized = docs.map(normalizeApiConversation);
        if (isOwner) {
          // Owners ONLY ever see real MongoDB conversations (no mock/seed fallback).
          setConversations(normalized);
          const paramConv = searchParams.get("conv");
          if (paramConv && normalized.some((c) => c.id === paramConv)) {
            setSelectedConvId(paramConv);
          } else if (normalized.length > 0) {
            if (!selectedConvId || !normalized.some((c) => c.id === selectedConvId)) {
              setSelectedConvId(normalized[0].id);
            }
          } else {
            setSelectedConvId("");
          }
          return;
        }
        if (docs.length > 0) {
          setConversations(normalized);
          const paramConv = searchParams.get("conv");
          if (paramConv && normalized.some((c) => c.id === paramConv)) {
            setSelectedConvId(paramConv);
          } else if (
            !selectedConvId ||
            !normalized.some((c) => c.id === selectedConvId)
          ) {
            setSelectedConvId(normalized[0].id);
          }
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (isOwner) {
          setConversations([]);
          setSelectedConvId("");
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.isLoggedIn, searchParams.get("conv")]);

  // Filtered conversations
  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return [...conversations]
      .filter((conv) => {
        if (isOwner) {
          if (ownerFilter === "owner" && conv.type !== "owner") return false;
        } else {
          if (studentFilter === "match" && conv.type !== "match") return false;
          if (studentFilter === "owner" && conv.type !== "owner") return false;
        }
        if (q) {
          const hay = `${conv.title} ${conv.subtitle}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }, [conversations, convSearch, isOwner, ownerFilter, studentFilter]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === selectedConvId) ??
      filteredConversations[0] ??
      null,
    [conversations, selectedConvId, filteredConversations],
  );

  // Join active socket room and fetch messages from API
  useEffect(() => {
    const convId = activeConversation?.id;
    activeConvIdRef.current = convId ?? "";
    if (!convId) return;

    if (!user.isLoggedIn) return;
    socketRef.current?.emit("join_conversation", String(convId));
    if (!isMongoObjectId(convId)) return;

    let cancelled = false;
    apiClient
      .get(`/messages/${convId}`)
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.messages)
          ? (res.data.messages as ApiMessageDoc[])
          : [];
        const normalized = docs.map(normalizeApiMessage);
        setMessages((prev) => {
          const others = prev.filter((m) => m.conversationId !== convId);
          return [...others, ...normalized];
        });
      })
      .catch(() => {
        // Keep cached messages on fetch error
      });

    return () => {
      cancelled = true;
    };
  }, [activeConversation?.id, user.isLoggedIn]);

  useEffect(() => {
    if (!isOwner) {
      saveConversations(conversations);
    }
  }, [conversations, isOwner]);

  useEffect(() => {
    if (!isOwner) {
      saveMessages(messages);
    }
  }, [messages, isOwner]);

  // Community state
  const [posts, setPosts] = useState<CommunityPost[]>(loadCommunityPosts);
  const [collegeFilter, setCollegeFilter] =
    useState<(typeof COMMUNITY_COLLEGES)[number]>("All");
  const [expandedPostIds, setExpandedPostIds] = useState<string[]>([
    "post-abes-girls-pg",
  ]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [isAskOpen, setIsAskOpen] = useState(false);
  const [askCollege, setAskCollege] = useState<ListingCollege>("ABES EC");
  const [askTitle, setAskTitle] = useState("");
  const [askBody, setAskBody] = useState("");
  const [askError, setAskError] = useState<string | null>(null);

  // Load community posts from backend API whenever college filter changes
  useEffect(() => {
    let cancelled = false;
    const params: Record<string, string> = {};
    if (collegeFilter !== "All") {
      params.college = collegeFilter;
    }

    apiClient
      .get("/community", { params })
      .then((res) => {
        if (cancelled) return;
        const docs = Array.isArray(res.data?.posts)
          ? (res.data.posts as ApiCommunityPostDoc[])
          : [];
        if (docs.length > 0) {
          const normalized = docs.map((d) =>
            normalizeApiCommunityPost(d, currentSenderId),
          );
          setPosts(normalized);
          setExpandedPostIds((prev) =>
            prev.length === 0 && normalized[0] ? [normalized[0].id] : prev,
          );
        } else if (collegeFilter !== "All") {
          setPosts([]);
        }
      })
      .catch(() => {
        // Keep cached/seed posts if backend is unavailable
      });

    return () => {
      cancelled = true;
    };
  }, [collegeFilter, currentSenderId]);

  useEffect(() => {
    saveCommunityPosts(posts);
  }, [posts]);

  const activeMessages = useMemo(
    () =>
      activeConversation
        ? messages
            .filter((m) => m.conversationId === activeConversation.id)
            .sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime(),
            )
        : [],
    [messages, activeConversation],
  );

  useEffect(() => {
    if (activeTab === "messages") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeMessages.length, activeTab, activeConversation?.id]);

  const getLastMessage = (convId: string): ChatMessage | undefined => {
    const thread = messages.filter((m) => m.conversationId === convId);
    return thread[thread.length - 1];
  };

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !activeConversation) return;
    setComposerText("");

    if (user.isLoggedIn && isMongoObjectId(activeConversation.id)) {
      try {
        const res = await apiClient.post(
          `/messages/${activeConversation.id}`,
          { text: trimmed },
        );
        const savedDoc = res.data?.message as ApiMessageDoc | undefined;
        if (savedDoc) {
          const saved = normalizeApiMessage(savedDoc);
          setMessages((prev) =>
            prev.some((m) => m.id === saved.id) ? prev : [...prev, saved],
          );
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConversation.id
                ? { ...c, updatedAt: saved.createdAt }
                : c,
            ),
          );
          socketRef.current?.emit("send_message", savedDoc);
          return;
        }
      } catch {
        // Fall through to local message append if API fails
      }
    }

    const nowIso = new Date().toISOString();
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      conversationId: activeConversation.id,
      senderId: currentSenderId,
      senderName: currentSenderName,
      senderRole: currentSenderRole,
      text: trimmed,
      createdAt: nowIso,
    };

    setMessages((prev) => [...prev, newMsg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id ? { ...c, updatedAt: nowIso } : c,
      ),
    );
    socketRef.current?.emit("send_message", newMsg);
  };

  const handleSendSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessageText(composerText);
  };

  // Community actions
  const filteredPosts = useMemo(() => {
    if (collegeFilter === "All") return posts;
    return posts.filter((p) => p.college === collegeFilter);
  }, [posts, collegeFilter]);

  const toggleUpvote = async (postId: string) => {
    if (user.isLoggedIn && isMongoObjectId(postId)) {
      try {
        const res = await apiClient.put(`/community/${postId}/upvote`);
        const updatedDoc = res.data?.post as ApiCommunityPostDoc | undefined;
        if (updatedDoc) {
          const normalized = normalizeApiCommunityPost(
            updatedDoc,
            currentSenderId,
          );
          setPosts((prev) =>
            prev.map((post) => (post.id === postId ? normalized : post)),
          );
          return;
        }
      } catch {
        // Fall through to local toggle
      }
    }

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextVoted = !post.upvotedByMe;
        return {
          ...post,
          upvotedByMe: nextVoted,
          upvotes: nextVoted ? post.upvotes + 1 : Math.max(0, post.upvotes - 1),
        };
      }),
    );
  };

  const toggleExpandPost = (postId: string) => {
    setExpandedPostIds((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId],
    );
  };

  const handleReplySubmit = async (
    event: FormEvent<HTMLFormElement>,
    postId: string,
  ) => {
    event.preventDefault();
    const text = (replyDrafts[postId] ?? "").trim();
    if (!text) return;

    if (user.isLoggedIn && isMongoObjectId(postId)) {
      try {
        const res = await apiClient.post(`/community/${postId}/reply`, {
          text,
        });
        const updatedDoc = res.data?.post as ApiCommunityPostDoc | undefined;
        if (updatedDoc) {
          const normalized = normalizeApiCommunityPost(
            updatedDoc,
            currentSenderId,
          );
          setPosts((prev) =>
            prev.map((post) => (post.id === postId ? normalized : post)),
          );
          setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
          setExpandedPostIds((prev) =>
            prev.includes(postId) ? prev : [...prev, postId],
          );
          return;
        }
      } catch {
        // Fall through to local reply append
      }
    }

    const reply = {
      id: `rep-${Date.now()}`,
      postId,
      senderName: currentSenderName,
      senderRole: currentSenderRole,
      text,
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, replies: [...post.replies, reply] }
          : post,
      ),
    );
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    setExpandedPostIds((prev) =>
      prev.includes(postId) ? prev : [...prev, postId],
    );
  };

  const handleAskSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAskError(null);
    const title = askTitle.trim();
    const body = askBody.trim();
    if (!title) {
      setAskError("Please enter a short question or title.");
      return;
    }
    if (!body) {
      setAskError("Please add a bit of detail so others can help.");
      return;
    }

    if (user.isLoggedIn) {
      try {
        const res = await apiClient.post("/community", {
          college: askCollege,
          question: title,
          details: body,
        });
        const createdDoc = res.data?.post as ApiCommunityPostDoc | undefined;
        if (createdDoc) {
          const normalized = normalizeApiCommunityPost(
            createdDoc,
            currentSenderId,
          );
          setPosts((prev) => [normalized, ...prev]);
          setExpandedPostIds((prev) => [normalized.id, ...prev]);
          setAskTitle("");
          setAskBody("");
          setIsAskOpen(false);
          return;
        }
      } catch {
        // Fall through to local post creation
      }
    }

    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      college: askCollege,
      title,
      body,
      authorName: currentSenderName,
      authorRole: currentSenderRole,
      upvotes: 1,
      upvotedByMe: true,
      createdAt: new Date().toISOString(),
      replies: [],
    };

    setPosts((prev) => [newPost, ...prev]);
    setExpandedPostIds((prev) => [newPost.id, ...prev]);
    setAskTitle("");
    setAskBody("");
    setIsAskOpen(false);
  };

  const starterChips =
    activeConversation?.type === "owner"
      ? OWNER_STARTER_CHIPS
      : MATCH_STARTER_CHIPS;

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Top Header / Segmented Pill Switcher */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        {isOwner ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#059669]">
              Owner Inbox
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
              Student Inquiries
            </h1>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Chat and Community switcher"
            className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "messages"}
              onClick={() => setActiveTab("messages")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === "messages"
                  ? "bg-[#059669] text-white"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              <MessageSquare className="size-3.5" aria-hidden />
              <span>Messages</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "community"}
              onClick={() => setActiveTab("community")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === "community"
                  ? "bg-[#059669] text-white"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              <Users className="size-3.5" aria-hidden />
              <span>Campus Community</span>
            </button>
          </div>
        )}

        {activeTab === "community" && (
          <button
            type="button"
            onClick={() => setIsAskOpen(true)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-5 text-sm font-semibold text-white shadow-sm shadow-[#059669]/20 transition-colors hover:bg-[#047857]"
          >
            <Plus className="size-4" aria-hidden />
            <span>Ask Community</span>
          </button>
        )}
      </div>

      {/* MESSAGES VIEW (Two-Pane Inbox) */}
      {activeTab === "messages" && (
        !user.isLoggedIn ? (
          <div className="flex min-h-[540px] items-center justify-center rounded-2xl border border-[#E2E8E5] bg-white px-6 py-12 text-center">
            <div className="max-w-md">
              <h2 className="font-display text-xl font-bold text-[#111827]">Sign in to view your messages</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">Private conversations with roommates and property owners are only visible after you sign in.</p>
              <Link to="/login" className="mt-6 inline-flex min-h-10 items-center justify-center rounded-full bg-[#059669] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#047857]">Sign in</Link>
            </div>
          </div>
        ) : (
        <div className="grid h-[calc(100vh-140px)] min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white md:grid-cols-12">
          {/* Left Sidebar */}
          <aside className="flex flex-col border-b border-[#E2E8E5] md:col-span-4 md:border-b-0 md:border-r">
            <div className="flex flex-col gap-3 border-b border-[#E2E8E5] p-4">
              <div className="relative">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#6B7280]"
                />
                <input
                  type="search"
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  placeholder="Search conversations..."
                  aria-label="Search conversations"
                  className="w-full rounded-full border border-[#E2E8E5] bg-[#FAFCFB] py-2 pl-10 pr-4 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {isOwner ? (
                  <>
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "owner", label: "Student Inquiries" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOwnerFilter(f.id)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          ownerFilter === f.id
                            ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                            : "border-[#E2E8E5] bg-white text-[#4B5563] hover:text-[#111827]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "match", label: "Roommates" },
                        { id: "owner", label: "Owners" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStudentFilter(f.id)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          studentFilter === f.id
                            ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                            : "border-[#E2E8E5] bg-white text-[#4B5563] hover:text-[#111827]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Conversation Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8E5]/70">
              {filteredConversations.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-[#6B7280]">
                  No conversations match your filter.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = activeConversation?.id === conv.id;
                  const lastMsg = getLastMessage(conv.id);
                  const roleLabel =
                    conv.type === "match"
                      ? "Match"
                      : isOwner
                        ? "Student"
                        : "Owner";
                  const roleBadge =
                    conv.type === "match"
                      ? "bg-[#ECFDF5] text-[#047857]"
                      : "bg-[#FFF7ED] text-[#C2410C]";

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedConvId(conv.id)}
                      className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        isActive
                          ? "bg-[#ECFDF5]/55"
                          : "bg-white hover:bg-[#FAFCFB]"
                      }`}
                    >
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                          conv.type === "match"
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-[#FFF7ED] text-[#F97316]"
                        }`}
                      >
                        {getInitials(conv.title)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-[#111827]">
                            {conv.title}
                          </span>
                          <span className="tabular-nums shrink-0 text-[11px] text-[#6B7280]">
                            {formatTimeLabel(lastMsg?.createdAt ?? conv.updatedAt)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleBadge}`}
                          >
                            {roleLabel}
                          </span>
                          <span className="truncate text-xs text-[#6B7280]">
                            {lastMsg?.text ?? conv.subtitle}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Chat Window */}
          <section className="flex min-h-0 flex-col md:col-span-8">
            {activeConversation ? (
              <>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-[#E2E8E5] px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                        activeConversation.type === "match"
                          ? "bg-[#ECFDF5] text-[#059669]"
                          : "bg-[#FFF7ED] text-[#F97316]"
                      }`}
                    >
                      {getInitials(activeConversation.title)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-sm font-bold text-[#111827]">
                        {activeConversation.title}
                      </h2>
                      <p className="tabular-nums truncate text-xs text-[#4B5563]">
                        {activeConversation.subtitle}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={
                      activeConversation.type === "owner" &&
                      activeConversation.listingId
                        ? `/listings/${activeConversation.listingId}`
                        : "/matches"
                    }
                    className="shrink-0 rounded-full border border-[#E2E8E5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111827] transition-colors hover:border-[#059669]/40 hover:bg-[#ECFDF5]"
                  >
                    {activeConversation.type === "owner" &&
                    activeConversation.listingId
                      ? "View Listing"
                      : "View Profile"}
                  </Link>
                </div>

                {/* Scrollable Message Area */}
                <div className="flex-1 overflow-y-auto bg-[#FAFCFB]/55 px-5 py-5">
                  {activeMessages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <p className="font-display text-sm font-bold text-[#111827]">
                        Start your conversation
                      </p>
                      <p className="mt-1 max-w-[36ch] text-xs text-[#6B7280]">
                        Pick a quick prompt below or type a message to break the
                        ice.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3.5">
                      {activeMessages.map((msg) => {
                        const isMine =
                          msg.senderId === currentSenderId ||
                          msg.senderId === "current-user";
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${
                              isMine ? "items-end" : "items-start"
                            }`}
                          >
                            <div
                              className={`max-w-[78%] px-4 py-2.5 text-sm leading-relaxed ${
                                isMine
                                  ? "rounded-2xl rounded-br-sm bg-[#059669] text-white"
                                  : "rounded-2xl rounded-bl-sm bg-[#F3F4F6] text-[#111827]"
                              }`}
                            >
                              {msg.text}
                            </div>
                            <span className="tabular-nums mt-1 px-1 text-[10px] text-[#6B7280]">
                              {isMine ? "You" : msg.senderName} •{" "}
                              {formatTimeLabel(msg.createdAt)}
                            </span>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Quick Starter Chips */}
                {activeMessages.length < 2 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8E5] bg-white px-5 pt-3">
                    {starterChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendMessageText(chip)}
                        className="cursor-pointer rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#059669]/50 hover:bg-[#ECFDF5] hover:text-[#047857]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {/* Composer */}
                <form
                  onSubmit={handleSendSubmit}
                  className="flex items-center gap-2.5 border-t border-[#E2E8E5] bg-white p-4"
                >
                  <input
                    type="text"
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="Write a message..."
                    aria-label="Write a message"
                    className="flex-1 rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!composerText.trim()}
                    aria-label="Send message"
                    className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#059669] text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="size-4" aria-hidden />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <MessageSquare
                  className="size-8 text-[#059669]/60"
                  aria-hidden
                />
                <p className="mt-3 font-display text-base font-bold text-[#111827]">
                  Select a conversation
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Choose a thread from the inbox to start messaging.
                </p>
              </div>
            )}
          </section>
        </div>
        )
      )}

      {/* CAMPUS COMMUNITY VIEW */}
      {activeTab === "community" && (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {/* College Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {COMMUNITY_COLLEGES.map((college) => {
              const active = collegeFilter === college;
              return (
                <button
                  key={college}
                  type="button"
                  onClick={() => setCollegeFilter(college)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#E2E8E5] bg-white text-[#4B5563] hover:border-[#059669]/40 hover:text-[#111827]"
                  }`}
                >
                  {college}
                </button>
              );
            })}
          </div>

          {/* Posts Feed */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8E5] bg-white px-6 py-14 text-center">
              <p className="font-display text-base font-bold text-[#111827]">
                No discussions for {collegeFilter} yet
              </p>
              <p className="mt-1 text-sm text-[#4B5563]">
                Start the first thread for this campus.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredPosts.map((post) => {
                const expanded = expandedPostIds.includes(post.id);
                return (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-[#E2E8E5] bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                          {post.college}
                        </span>
                        <span className="text-xs font-semibold text-[#111827]">
                          {post.authorName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            post.authorRole === "owner"
                              ? "bg-[#FFF7ED] text-[#C2410C]"
                              : "bg-[#F3F4F6] text-[#4B5563]"
                          }`}
                        >
                          {post.authorRole === "owner" ? "Owner" : "Student"}
                        </span>
                      </div>
                      <span className="tabular-nums text-xs text-[#6B7280]">
                        {formatTimeLabel(post.createdAt)}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-[#111827]">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                      {post.body}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#E2E8E5] pt-3.5">
                      <button
                        type="button"
                        onClick={() => void toggleUpvote(post.id)}
                        aria-pressed={!!post.upvotedByMe}
                        className={`tabular-nums inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          post.upvotedByMe
                            ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                            : "border-[#E2E8E5] bg-[#FAFCFB] text-[#4B5563] hover:border-[#059669]/40"
                        }`}
                      >
                        <ArrowBigUp className="size-4" aria-hidden />
                        <span>{post.upvotes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleExpandPost(post.id)}
                        className="tabular-nums inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-[#FAFCFB] px-3 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:border-[#059669]/40 hover:text-[#111827]"
                      >
                        <MessageCircle className="size-3.5" aria-hidden />
                        <span>
                          {post.replies.length}{" "}
                          {post.replies.length === 1 ? "Reply" : "Replies"}
                        </span>
                        {expanded ? (
                          <ChevronUp className="size-3.5" aria-hidden />
                        ) : (
                          <ChevronDown className="size-3.5" aria-hidden />
                        )}
                      </button>
                    </div>

                    {/* Expandable Inline Reply Thread */}
                    {expanded && (
                      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E2E8E5] bg-[#FAFCFB] p-4">
                        {post.replies.length > 0 && (
                          <div className="flex flex-col gap-2.5">
                            {post.replies.map((reply) => (
                              <div
                                key={reply.id}
                                className="rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-[#111827]">
                                      {reply.senderName}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        reply.senderRole === "owner"
                                          ? "bg-[#FFF7ED] text-[#C2410C]"
                                          : "bg-[#ECFDF5] text-[#047857]"
                                      }`}
                                    >
                                      {reply.senderRole === "owner"
                                        ? "Owner"
                                        : "Student"}
                                    </span>
                                  </div>
                                  <span className="tabular-nums text-[10px] text-[#6B7280]">
                                    {formatTimeLabel(reply.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                                  {reply.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {user.isLoggedIn ? <form
                          onSubmit={(e) => void handleReplySubmit(e, post.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={replyDrafts[post.id] ?? ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Write a helpful reply..."
                            aria-label="Write a reply"
                            className="flex-1 rounded-full border border-[#E2E8E5] bg-white px-4 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="cursor-pointer rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
                          >
                            Reply
                          </button>
                        </form> : <Link to="/login" className="inline-flex rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white">Sign in to reply</Link>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Ask Community Modal */}
      <AnimatePresence>
        {isAskOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsAskOpen(false)}
              className="fixed inset-0 bg-[#111827]/45 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ask-community-heading"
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
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8E5] px-6 py-4">
                <h2
                  id="ask-community-heading"
                  className="font-display text-lg font-bold text-[#111827]"
                >
                  Ask Campus Community
                </h2>
                <button
                  type="button"
                  onClick={() => setIsAskOpen(false)}
                  aria-label="Close modal"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              {!user.isLoggedIn ? (
                <div className="px-6 py-5 text-center">
                  <p className="text-sm text-[#4B5563]">Sign in to post to the Campus Community.</p>
                  <Link to="/login" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-[#059669] px-6 text-sm font-semibold text-white">Sign in</Link>
                </div>
              ) : <form
                onSubmit={handleAskSubmit}
                className="flex flex-col gap-4 px-6 py-5"
              >
                <div>
                  <label
                    htmlFor="ask-college"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Campus
                  </label>
                  <select
                    id="ask-college"
                    value={askCollege}
                    onChange={(e) =>
                      setAskCollege(e.target.value as ListingCollege)
                    }
                    className="w-full rounded-xl border border-[#E2E8E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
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
                    htmlFor="ask-title"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Question / Title
                  </label>
                  <input
                    id="ask-title"
                    type="text"
                    value={askTitle}
                    onChange={(e) => setAskTitle(e.target.value)}
                    placeholder="e.g. Any honest reviews on PGs near Muradnagar gate?"
                    className="w-full rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ask-body"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Details
                  </label>
                  <textarea
                    id="ask-body"
                    rows={3}
                    value={askBody}
                    onChange={(e) => setAskBody(e.target.value)}
                    placeholder="Share budget, move-in timing, or specific questions..."
                    className="w-full resize-none rounded-xl border border-[#E2E8E5] px-3.5 py-2.5 text-sm placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                  />
                </div>

                {askError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700"
                  >
                    {askError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8E5] pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAskOpen(false)}
                    className="cursor-pointer rounded-full border border-[#E2E8E5] bg-white px-5 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#059669] px-6 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
                  >
                    Post Question
                  </button>
                </div>
              </form>}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
