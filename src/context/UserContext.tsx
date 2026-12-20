import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type UserRole = "student" | "owner";

export interface UserProfile {
  name: string;
  email: string;
  college: string;
  phone: string;
  role: UserRole;
  isLoggedIn: boolean;
}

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

interface UserContextValue {
  user: UserProfile;
  preferences: UserPreferences;
  setUser: (next: UserProfile) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  logout: () => void;
  setPreferences: (next: UserPreferences) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserProfile>(() =>
    readStorage<UserProfile>(USER_STORAGE_KEY, DEFAULT_USER),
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

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setUserState(DEFAULT_USER);
  }, []);

  const setPreferences = useCallback((next: UserPreferences) => {
    setPreferencesState(next);
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferencesState((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<UserContextValue>(
    () => ({
      user,
      preferences,
      setUser,
      updateUser,
      logout,
      setPreferences,
      updatePreferences,
    }),
    [user, preferences, setUser, updateUser, logout, setPreferences, updatePreferences],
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
