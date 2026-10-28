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
import {
  buyLearningReward,
  completeLearning,
  emptyLearningState,
  learningStorageKey,
  mergeLearningState,
  readLearningState,
  topicAccessible,
  type LearningState,
} from "@/lib/learning";
type LearningContext = {
  ready: boolean;
  state: LearningState;
  storageAvailable: boolean;
  explore: (id: string) => void;
  complete: (
    id: string,
    kind: "quiz" | "cards",
    payload: unknown,
  ) => { ok: boolean; earned: number };
  purchase: (id: string) => string;
  saveNote: (id: string, text: string) => void;
};
const empty = emptyLearningState();
const Context = createContext<LearningContext>({
  ready: true,
  state: empty,
  storageAvailable: true,
  explore: () => {},
  complete: () => ({ ok: false, earned: 0 }),
  purchase: () => "Open the learning hub to unlock this discovery.",
  saveNote: () => {},
});
export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(emptyLearningState),
    [ready, setReady] = useState(false),
    [storageAvailable, setStorageAvailable] = useState(true);
  const snapshot = useRef(state);
  const persist = useCallback((next: LearningState) => {
    snapshot.current = next;
    setState(next);
    try {
      localStorage.setItem(learningStorageKey, JSON.stringify(next));
    } catch {
      setStorageAvailable(false);
    }
  }, []);
  const latest = useCallback(() => {
    try {
      return mergeLearningState(
        snapshot.current,
        readLearningState(localStorage.getItem(learningStorageKey)),
      );
    } catch {
      return snapshot.current;
    }
  }, []);
  useEffect(() => {
    try {
      const restored = readLearningState(
        localStorage.getItem(learningStorageKey),
      );
      snapshot.current = restored;
      setState(restored);
      localStorage.setItem(learningStorageKey, JSON.stringify(restored));
    } catch {
      setStorageAvailable(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== learningStorageKey) return;
      try {
        const restored = readLearningState(event.newValue);
        const next = event.newValue
          ? mergeLearningState(snapshot.current, restored)
          : restored;
        snapshot.current = next;
        setState(next);
        if (event.newValue && JSON.stringify(next) !== event.newValue)
          persist(next);
      } catch {}
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [persist]);
  const explore = useCallback(
    (id: string) => {
      const current = latest();
      if (!topicAccessible(current, id) || current.explored.includes(id))
        return;
      persist({ ...current, explored: [...current.explored, id] });
    },
    [latest, persist],
  );
  const complete = useCallback(
    (id: string, kind: "quiz" | "cards", payload: unknown) => {
      const result = completeLearning(latest(), id, kind, payload);
      if (result.ok) persist(result.state);
      return { ok: result.ok, earned: result.earned };
    },
    [latest, persist],
  );
  const purchase = useCallback(
    (id: string) => {
      const result = buyLearningReward(latest(), id);
      if (!result.error) persist(result.state);
      return result.error;
    },
    [latest, persist],
  );
  const saveNote = useCallback(
    (id: string, text: string) => {
      const current = latest();
      if (!topicAccessible(current, id)) return;
      persist({
        ...current,
        notes: { ...current.notes, [id]: text.slice(0, 1600) },
      });
    },
    [latest, persist],
  );
  return (
    <Context.Provider
      value={{
        ready,
        state,
        storageAvailable,
        explore,
        complete,
        purchase,
        saveNote,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useLearning = () => useContext(Context);
