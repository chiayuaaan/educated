"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  getRecommendationEntry,
  recommendationForPath,
  recommendationInterests,
  type InterestId,
} from "@/content/recommendations";
import {
  RECOMMENDATIONS_KEY,
  emptyRecommendationProfile,
  importLearningSignals,
  readRecommendationProfile,
  recordRecommendationVisit,
  type RecommendationProfile,
} from "@/lib/recommendations";
import { recommendationDestination } from "@/lib/recommendations";
import { useLearning } from "./LearningProvider";

type ContextValue = {
  profile: RecommendationProfile;
  ready: boolean;
  storageAvailable: boolean;
  setInterests: (ids: InterestId[]) => void;
  setTracking: (enabled: boolean) => void;
  visit: (id: string) => void;
  toggleSaved: (id: string) => void;
  dismiss: (id: string) => void;
  restore: (id?: string) => void;
  reset: () => void;
};
const Context = createContext<ContextValue | null>(null);
export function RecommendationsProvider({ children }: { children: ReactNode }) {
  const learning = useLearning();
  const pathname = usePathname();
  const [profile, setProfile] = useState(emptyRecommendationProfile),
    [ready, setReady] = useState(false),
    [storageAvailable, setStorageAvailable] = useState(true);
  const snapshot = useRef(profile);
  const update = useCallback(
    (change: (p: RecommendationProfile) => RecommendationProfile) => {
      const current = snapshot.current,
        next = change(current);
      if (next === current) return;
      snapshot.current = next;
      setProfile(next);
      try {
        localStorage.setItem(RECOMMENDATIONS_KEY, JSON.stringify(next));
      } catch {
        setStorageAvailable(false);
      }
    },
    [],
  );
  useEffect(() => {
    try {
      const p = readRecommendationProfile(
        localStorage.getItem(RECOMMENDATIONS_KEY),
      );
      snapshot.current = p;
      setProfile(p);
    } catch {
      setStorageAvailable(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== RECOMMENDATIONS_KEY && event.key !== null) return;
      const p = readRecommendationProfile(event.newValue);
      snapshot.current = p;
      setProfile(p);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (ready && learning.ready)
      update((p) => importLearningSignals(p, learning.state));
  }, [ready, learning.ready, learning.state, profile.tracking, update]);
  const visit = useCallback(
    (id: string) => {
      const e = getRecommendationEntry(id);
      if (!e || recommendationDestination(e, learning.state).locked) return;
      update((p) => recordRecommendationVisit(p, id));
    },
    [update, learning.state],
  );
  useEffect(() => {
    if (!ready || !learning.ready || !profile.tracking || !pathname) return;
    const entry = recommendationForPath(pathname);
    if (!entry) return;
    // Observe a visible visit, not link prefetches or an accidental immediate bounce.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      if (document.visibilityState !== "hidden")
        timer = setTimeout(() => visit(entry.id), 1500);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [pathname, ready, learning.ready, profile.tracking, visit]);
  const setInterests = useCallback(
    (ids: InterestId[]) =>
      update((p) => ({
        ...p,
        interests: recommendationInterests
          .filter((i) => ids.includes(i.id))
          .map((i) => i.id),
      })),
    [update],
  );
  const setTracking = useCallback(
    (enabled: boolean) =>
      update((p) => ({
        ...p,
        tracking: enabled,
        // Resuming starts now: activity done during a pause is not silently backfilled.
        resetAt: enabled ? Date.now() : p.resetAt,
        baselineImported: true,
      })),
    [update],
  );
  const toggleSaved = useCallback(
    (id: string) => {
      if (!getRecommendationEntry(id)) return;
      update((p) => ({
        ...p,
        saved: p.saved.includes(id)
          ? p.saved.filter((v) => v !== id)
          : [...p.saved, id].slice(-80),
      }));
    },
    [update],
  );
  const dismiss = useCallback(
    (id: string) => {
      if (!getRecommendationEntry(id)) return;
      update((p) => ({
        ...p,
        dismissed: [...new Set([...p.dismissed, id])].slice(-80),
      }));
    },
    [update],
  );
  const restore = useCallback(
    (id?: string) =>
      update((p) => ({
        ...p,
        dismissed: id ? p.dismissed.filter((v) => v !== id) : [],
      })),
    [update],
  );
  const reset = useCallback(
    () =>
      update((p) => ({
        ...emptyRecommendationProfile(),
        tracking: p.tracking,
        resetAt: Date.now(),
        baselineImported: true,
      })),
    [update],
  );
  return (
    <Context.Provider
      value={{
        profile,
        ready,
        storageAvailable,
        setInterests,
        setTracking,
        visit,
        toggleSaved,
        dismiss,
        restore,
        reset,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useRecommendations() {
  const context = useContext(Context);
  if (!context) throw new Error("Recommendations need RecommendationsProvider");
  return context;
}

// Explicitly selected room members are content visits; conversation text is never read.
export function useRecommendationVisits(ids: string[], enabled: boolean) {
  const context = useContext(Context);
  const signature = ids.join("|");
  useEffect(() => {
    if (!context?.ready || !context.profile.tracking || !enabled) return;
    const timer = setTimeout(() => {
      if (document.visibilityState !== "hidden")
        signature.split("|").filter(Boolean).forEach(context.visit);
    }, 1500);
    return () => clearTimeout(timer);
  }, [
    context?.ready,
    context?.profile.tracking,
    context?.visit,
    signature,
    enabled,
  ]);
}
