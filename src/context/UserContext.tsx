import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  openOrCreateConversationInStorage,
  type Conversation,
  type OpenConversationInput,
} from "@/data/chat";

export type UserRole = "student" | "owner";

export interface UserProfile {
  name: string;
  email: string;
  college: string;
  phone: string;
  role: UserRole;
  isLoggedIn: boolean;
}

export interface RegisteredAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  college: string;
  phone: string;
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

const USER_STORAGE_KEY = "roomsync_user";
const ACCOUNTS_STORAGE_KEY = "roomsync_accounts";
const PREFERENCES_STORAGE_KEY = "roomsync_preferences";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    if (!parsed || typeof parsed !== "object") return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function readAccounts(): RegisteredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RegisteredAccount[]) : [];
  } catch {
    return [];
  }
}

interface UserContextValue {
  user: UserProfile;
  registeredUsers: RegisteredAccount[];
  preferences: UserPreferences;
  setUser: (next: UserProfile) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  registerUser: (newUser: RegisterInput) => AuthResult;
  loginUser: (credentials: LoginInput) => AuthResult;
  logout: () => void;
  openOrCreateConversation: (input: OpenConversationInput) => Conversation;
  setPreferences: (next: UserPreferences) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserProfile>(() =>
    readStorage<UserProfile>(USER_STORAGE_KEY, DEFAULT_USER),
  );
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredAccount[]>(
    readAccounts,
  );
  const [preferences, setPreferencesState] = useState<UserPreferences>(() =>
    readStorage<UserPreferences>(PREFERENCES_STORAGE_KEY, DEFAULT_PREFERENCES),
  );

  useEffect(() => {
    try {
      if (user.isLoggedIn) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ACCOUNTS_STORAGE_KEY,
        JSON.stringify(registeredUsers),
      );
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [registeredUsers]);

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
    (newUser: RegisterInput): AuthResult => {
      const normalizedEmail = newUser.email.trim().toLowerCase();
      const existing = registeredUsers.find(
        (acc) => acc.email.trim().toLowerCase() === normalizedEmail,
      );

      if (existing) {
        return {
          ok: false,
          error: "An account with this email already exists. Please sign in.",
        };
      }

      const account: RegisteredAccount = {
        id: `acc-${Date.now()}`,
        name: newUser.name.trim(),
        email: normalizedEmail,
        password: newUser.password,
        role: newUser.role,
        college: newUser.college?.trim() ?? "",
        phone: newUser.phone?.trim() ?? "",
      };

      const nextAccounts = [...registeredUsers, account];
      setRegisteredUsers(nextAccounts);
      try {
        window.localStorage.setItem(
          ACCOUNTS_STORAGE_KEY,
          JSON.stringify(nextAccounts),
        );
      } catch {
        // Ignore storage errors.
      }

      const sessionUser: UserProfile = {
        name: account.name,
        email: account.email,
        college: account.college,
        phone: account.phone,
        role: account.role,
        isLoggedIn: true,
      };
      setUserState(sessionUser);

      return { ok: true, user: sessionUser };
    },
    [registeredUsers],
  );

  const loginUser = useCallback(
    ({ email, password, role }: LoginInput): AuthResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const account = registeredUsers.find(
        (acc) => acc.email.trim().toLowerCase() === normalizedEmail,
      );

      if (!account) {
        return {
          ok: false,
          error: "No account found with this email. Please sign up first.",
        };
      }

      if (account.password !== password) {
        return {
          ok: false,
          error: "Incorrect password. Please try again.",
        };
      }

      if (account.role !== role) {
        const registeredLabel =
          account.role === "owner" ? "Property Owner" : "Student";
        return {
          ok: false,
          error: `This email is registered as a ${registeredLabel}. Please switch tabs.`,
        };
      }

      const sessionUser: UserProfile = {
        name: account.name,
        email: account.email,
        college: account.college,
        phone: account.phone,
        role: account.role,
        isLoggedIn: true,
      };
      setUserState(sessionUser);

      return { ok: true, user: sessionUser };
    },
    [registeredUsers],
  );

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setUserState(DEFAULT_USER);
  }, []);

  const openOrCreateConversation = useCallback(
    (input: OpenConversationInput): Conversation => {
      const currentUserId = user.email ? `user-${user.email}` : "current-user";
      return openOrCreateConversationInStorage(input, currentUserId);
    },
    [user.email],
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
      registeredUsers,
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
      registeredUsers,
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
