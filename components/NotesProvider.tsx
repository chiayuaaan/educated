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
  NOTES_KEY,
  emptyNotesLibrary,
  noteDeckSchema,
  noteThreadSchema,
  readNotesLibrary,
  type NoteDeck,
  type NotesLibrary,
  type NoteThread,
} from "@/lib/notes";

type NotesContextValue = {
  library: NotesLibrary;
  ready: boolean;
  storageAvailable: boolean;
  rememberThread: (thread: NoteThread, force?: boolean) => void;
  forgetThread: (id: string) => void;
  saveDeck: (deck: NoteDeck) => boolean;
  deleteDeck: (id: string) => void;
  setRemember: (remember: boolean) => void;
  clearHistory: () => void;
};
const NotesContext = createContext<NotesContextValue | null>(null);
export function NotesProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<NotesLibrary>(emptyNotesLibrary);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const current = useRef(library);
  useEffect(() => {
    try {
      current.current = readNotesLibrary(localStorage.getItem(NOTES_KEY));
      setLibrary(current.current);
    } catch {
      setStorageAvailable(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key === NOTES_KEY || event.key === null) {
        current.current = readNotesLibrary(event.newValue);
        setLibrary(current.current);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const change = useCallback(
    (update: (previous: NotesLibrary) => NotesLibrary) => {
      let previous = current.current;
      try {
        const raw = localStorage.getItem(NOTES_KEY);
        if (raw) previous = readNotesLibrary(raw);
      } catch {
        /* in-memory fallback */
      }
      const next = update(previous);
      current.current = next;
      setLibrary(next);
      try {
        localStorage.setItem(NOTES_KEY, JSON.stringify(next));
        setStorageAvailable(true);
      } catch {
        setStorageAvailable(false);
      }
      return next;
    },
    [],
  );
  const rememberThread = useCallback(
    (thread: NoteThread, force = false) => {
      const parsed = noteThreadSchema.safeParse(thread);
      if (!parsed.success || !thread.messages.length) return;
      change((previous) =>
        !previous.remember && !force
          ? previous
          : {
              ...previous,
              threads: [
                parsed.data,
                ...previous.threads.filter((item) => item.id !== thread.id),
              ].slice(0, 30),
            },
      );
    },
    [change],
  );
  const saveDeck = useCallback(
    (deck: NoteDeck) => {
      const parsed = noteDeckSchema.safeParse(deck);
      if (!parsed.success) return false;
      let saved = false;
      change((previous) => {
        if (
          previous.decks.length >= 20 &&
          !previous.decks.some((item) => item.id === deck.id)
        )
          return previous;
        saved = true;
        return {
          ...previous,
          decks: [
            parsed.data,
            ...previous.decks.filter((item) => item.id !== deck.id),
          ],
        };
      });
      return saved;
    },
    [change],
  );
  return (
    <NotesContext.Provider
      value={{
        library,
        ready,
        storageAvailable,
        rememberThread,
        saveDeck,
        forgetThread: (id) =>
          change((p) => ({
            ...p,
            threads: p.threads.filter((t) => t.id !== id),
          })),
        deleteDeck: (id) =>
          change((p) => ({ ...p, decks: p.decks.filter((d) => d.id !== id) })),
        setRemember: (remember) => change((p) => ({ ...p, remember })),
        clearHistory: () =>
          change((p) => ({ ...p, threads: [], remember: false })),
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}
export function useNotes() {
  return useContext(NotesContext);
}

/** Journals only completed messages, never drafts or requests in flight. */
export function useNotesJournal(
  thread: Omit<NoteThread, "updatedAt">,
  enabled = true,
) {
  const context = useNotes();
  const serial = JSON.stringify(thread);
  const remember = context?.rememberThread;
  const ready = context?.ready;
  useEffect(() => {
    if (ready && enabled && remember) {
      const value = JSON.parse(serial) as Omit<NoteThread, "updatedAt">;
      if (value.messages.length) remember({ ...value, updatedAt: Date.now() });
    }
  }, [serial, enabled, ready, remember]);
  return () => remember?.({ ...thread, updatedAt: Date.now() }, true);
}
