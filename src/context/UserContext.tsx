import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { apiClient, TOKEN_STORAGE_KEY } from "@/api/client";
import {
  normalizeApiConversation,
  openOrCreateConversationInStorage,
  type ApiConversationDoc,
  type Conversation,
  type OpenConversationInput,
} from "@/data/chat";

export type UserRole = "student" | "owner";

export interface UserProfile {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  college: string;
  phone: string;
  role: UserRole;
  verified?: boolean;
  isLoggedIn: boolean;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  college?: string;
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  role: UserRole;
}

export type AuthResult =
  | { ok: true; user: UserProfile }
  | { ok: false; error: string };

export interface UserPreferences {
  city: string;
  campusArea: string;
  budget: number;
  moveInMonth: string;
  sleepSchedule: string;
  studyVibe: string;
  foodHabit: string;
  cleanliness: number;
  smokingDrinking: string;
  lookingFor: string;
  bio: string;
}

export const DEFAULT_USER: UserProfile = {
  name: "",
  email: "",
  college: "",
  phone: "",
  role: "student",
  isLoggedIn: false,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  city: "Ghaziabad",
  campusArea: "",
  budget: 8500,
  moveInMonth: "Next Month",
  sleepSchedule: "Early Bird",
  studyVibe: "Quiet Room",
  foodHabit: "Veg",
  cleanliness: 4,
  smokingDrinking: "Non-smoker / Non-drinker",
  lookingFor: "Either",
  bio: "",
};

const PREFERENCES_STORAGE_KEY = "roomsync_preferences";

function readPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    if (!parsed || typeof parsed !== "object") return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function toSessionUser(raw: Record<string, unknown>): UserProfile {
  return {
    id: String(raw.id || raw._id || ""),
    _id: String(raw._id || raw.id || ""),
    name: String(raw.name || ""),
    email: String(raw.email || ""),
    college: String(raw.college || ""),
    phone: String(raw.phone || ""),
    role: raw.role === "owner" ? "owner" : "student",
    verified: Boolean(raw.verified),
    isLoggedIn: true,
  };
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
}

interface UserContextValue {
  user: UserProfile;
  isAuthLoading: boolean;
  preferences: UserPreferences;
  setUser: (next: UserProfile) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  registerUser: (newUser: RegisterInput) => Promise<AuthResult>;
  loginUser: (credentials: LoginInput) => Promise<AuthResult>;
  logout: () => void;
  openOrCreateConversation: (input: OpenConversationInput) => Promise<Conversation>;
  setPreferences: (next: UserPreferences) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserProfile>(DEFAULT_USER);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));
  });
  const [preferences, setPreferencesState] =
    useState<UserPreferences>(readPreferences);

  // Restore session from JWT token on app load
  useEffect(() => {
    const token =
      typeof window !== "undefined"
        ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
        : null;
    if (!token) {
      setIsAuthLoading(false);
      return;
    }

    let cancelled = false;
    apiClient
      .get("/auth/me")
      .then((res) => {
        if (cancelled) return;
        const rawUser = res.data?.user;
        if (rawUser) {
          setUserState(toSessionUser(rawUser));
        } else {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          setUserState(DEFAULT_USER);
        }
      })
      .catch(() => {
        if (cancelled) return;
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUserState(DEFAULT_USER);
      })
      .finally(() => {
        if (!cancelled) setIsAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify(preferences),
      );
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [preferences]);

  const setUser = useCallback((next: UserProfile) => {
    setUserState(next);
  }, []);

  const updateUser = useCallback((patch: Partial<UserProfile>) => {
    setUserState((prev) => ({ ...prev, ...patch }));
  }, []);

  const registerUser = useCallback(
    async (newUser: RegisterInput): Promise<AuthResult> => {
      try {
        const res = await apiClient.post("/auth/register", {
          name: newUser.name.trim(),
          email: newUser.email.trim().toLowerCase(),
          password: newUser.password,
          role: newUser.role,
          college: newUser.college?.trim() ?? "",
          phone: newUser.phone?.trim() ?? "",
        });

        const token = res.data?.token;
        const rawUser = res.data?.user;
        if (token) {
          window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
        }
        const sessionUser = toSessionUser(rawUser);
        setUserState(sessionUser);
        return { ok: true, user: sessionUser };
      } catch (error) {
        return {
          ok: false,
          error: extractApiError(
            error,
            "Registration failed. Please check your details and try again.",
          ),
        };
      }
    },
    [],
  );

  const loginUser = useCallback(
    async ({ email, password, role }: LoginInput): Promise<AuthResult> => {
      try {
        const res = await apiClient.post("/auth/login", {
          email: email.trim().toLowerCase(),
          password,
          role,
        });

        const token = res.data?.token;
        const rawUser = res.data?.user;
        if (token) {
          window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
        }
        const sessionUser = toSessionUser(rawUser);
        setUserState(sessionUser);
        return { ok: true, user: sessionUser };
      } catch (error) {
        return {
          ok: false,
          error: extractApiError(
            error,
            "Login failed. Please check your credentials and try again.",
          ),
        };
      }
    },
    [],
  );

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setUserState(DEFAULT_USER);
  }, []);

  const openOrCreateConversation = useCallback(
    async (input: OpenConversationInput): Promise<Conversation> => {
      const currentUserId =
        user.id || (user.email ? `user-${user.email}` : "current-user");

      if (user.isLoggedIn) {
        try {
          const participantIds: string[] = [];
          let title = "Conversation";
          let subtitle = "";
          let listingId: string | undefined;

          if (input.type === "owner" && input.listing) {
            title = input.listing.title;
            subtitle = `${input.listing.title} • ₹${input.listing.rent.toLocaleString("en-IN")}/mo`;
            if (/^[0-9a-fA-F]{24}$/.test(input.listing.id)) {
              listingId = input.listing.id;
            }
          } else if (input.targetUser) {
            title = input.targetUser.name;
            subtitle = input.targetUser.subtitle ?? "Compatible Match";
            if (/^[0-9a-fA-F]{24}$/.test(input.targetUser.id)) {
              participantIds.push(input.targetUser.id);
            }
          }

          const res = await apiClient.post("/conversations", {
            type: input.type,
            title,
            subtitle,
            participantIds,
            listingId,
          });
          if (res.data?.conversation) {
            return normalizeApiConversation(
              res.data.conversation as ApiConversationDoc,
            );
          }
        } catch {
          // Fallback to localStorage conversation store if backend is unavailable.
        }
      }

      return openOrCreateConversationInStorage(input, currentUserId);
    },
    [user.id, user.email, user.isLoggedIn],
  );

  const setPreferences = useCallback((next: UserPreferences) => {
    setPreferencesState(next);
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferencesState((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<UserContextValue>(
    () => ({
      user,
      isAuthLoading,
      preferences,
      setUser,
      updateUser,
      registerUser,
      loginUser,
      logout,
      openOrCreateConversation,
      setPreferences,
      updatePreferences,
    }),
    [
      user,
      isAuthLoading,
      preferences,
      setUser,
      updateUser,
      registerUser,
      loginUser,
      logout,
      openOrCreateConversation,
      setPreferences,
      updatePreferences,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextValue {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
