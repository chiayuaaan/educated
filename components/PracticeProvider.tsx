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
  PRACTICE_KEY,
  emptyPractice,
  readPractice,
  reviewDeckSchema,
  type PracticeState,
  type ReviewDeck,
} from "@/lib/practice";
import { getLearningPath } from "@/content/learning-paths";
type Context = {
  state: PracticeState;
  ready: boolean;
  storageAvailable: boolean;
  step: (path: string, step: string, done?: boolean) => void;
  save: (deck: ReviewDeck) => boolean;
  remember: (deck: string, card: string, known: boolean) => void;
};
const Context = createContext<Context>({
  state: emptyPractice(),
  ready: true,
  storageAvailable: true,
  step: () => {},
  save: () => false,
  remember: () => {},
});
export function PracticeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(emptyPractice),
    [ready, setReady] = useState(false),
    [storageAvailable, setStorage] = useState(true);
  const current = useRef(state);
  useEffect(() => {
    try {
      current.current = readPractice(localStorage.getItem(PRACTICE_KEY));
      setState(current.current);
    } catch {
      setStorage(false);
    }
    setReady(true);
    const sync = (e: StorageEvent) => {
      if (e.key === PRACTICE_KEY || e.key === null) {
        current.current = readPractice(e.newValue);
        setState(current.current);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const update = useCallback((fn: (s: PracticeState) => PracticeState) => {
    let previous = current.current;
    try {
      const raw = localStorage.getItem(PRACTICE_KEY);
      if (raw) previous = readPractice(raw);
    } catch {
      /* Continue in memory. */
    }
    const next = fn(previous);
    current.current = next;
    setState(next);
    try {
      localStorage.setItem(PRACTICE_KEY, JSON.stringify(next));
    } catch {
      setStorage(false);
    }
  }, []);
  const step = useCallback(
    (id: string, stepId: string, done = false) => {
      if (!getLearningPath(id)?.steps.some((s) => s.id === stepId)) return;
      update((s) => {
        const p = s.paths[id] ?? { launched: [], done: [] };
        return {
          ...s,
          paths: {
            ...s.paths,
            [id]: {
              launched: [...new Set([...p.launched, stepId])],
              done: done ? [...new Set([...p.done, stepId])] : p.done,
            },
          },
        };
      });
    },
    [update],
  );
  const save = useCallback(
    (deck: ReviewDeck) => {
      const valid = reviewDeckSchema.safeParse(deck);
      if (!valid.success) return false;
      update((s) => ({
        ...s,
        decks: [valid.data, ...s.decks.filter((d) => d.id !== deck.id)].slice(
          0,
          30,
        ),
      }));
      return true;
    },
    [update],
  );
  const remember = useCallback(
    (id: string, card: string, known: boolean) =>
      update((s) => ({
        ...s,
        decks: s.decks.map((d) =>
          d.id !== id || !d.cards.some((c) => c.id === card)
            ? d
            : {
                ...d,
                remembered: known
                  ? [...new Set([...d.remembered, card])]
                  : d.remembered.filter((c) => c !== card),
              },
        ),
      })),
    [update],
  );
  return (
    <Context.Provider
      value={{ state, ready, storageAvailable, step, save, remember }}
    >
      {children}
    </Context.Provider>
  );
}
export const usePractice = () => useContext(Context);
