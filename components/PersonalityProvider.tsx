"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from "react";
import {
  cleanPersonalityDraft,
  emptyPersonalityDraft,
  personalityBinsSchema,
  personalityDraftKey,
  personalityResultKey,
  type PersonalityBins,
  type PersonalityDraft,
} from "@/lib/personality";

type QuizContext = {
  ready: boolean;
  draft: PersonalityDraft;
  setDraft: Dispatch<SetStateAction<PersonalityDraft>>;
  bins: PersonalityBins | null;
  setBins: Dispatch<SetStateAction<PersonalityBins | null>>;
};
const Context = createContext<QuizContext | null>(null);
export function PersonalityProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState(emptyPersonalityDraft);
  const [bins, setBins] = useState<PersonalityBins | null>(null);
  useEffect(() => {
    try {
      setDraft(
        cleanPersonalityDraft(
          JSON.parse(sessionStorage.getItem(personalityDraftKey) ?? "null"),
        ),
      );
    } catch {
      /* A fresh quiz also works without storage. */
    }
    try {
      const stored = JSON.parse(
        sessionStorage.getItem(personalityResultKey) ?? "null",
      );
      const parsed = personalityBinsSchema.safeParse(
        stored?.version === 1 ? stored.bins : null,
      );
      if (parsed.success) setBins(parsed.data);
    } catch {
      /* Invalid local results are not trusted. */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(personalityDraftKey, JSON.stringify(draft));
      if (bins)
        sessionStorage.setItem(
          personalityResultKey,
          JSON.stringify({ version: 1, bins }),
        );
      else sessionStorage.removeItem(personalityResultKey);
    } catch {
      /* The provider keeps this visit working in memory. */
    }
  }, [ready, draft, bins]);
  return (
    <Context.Provider value={{ ready, draft, setDraft, bins, setBins }}>
      {children}
    </Context.Provider>
  );
}
export function usePersonality() {
  const context = useContext(Context);
  if (!context) throw Error("PersonalityProvider is required.");
  return context;
}
