"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { dunkirkStory } from "@/content/roleplay";
import {
  emptyProgress,
  readProgress,
  replay,
  roleplayStorageKey,
  type Progress,
} from "@/lib/roleplay";

// Also survives client navigation when the browser blocks persistent storage.
let memoryProgress: Progress | null = null;

export function useRoleplay() {
  const [progress, setProgress] = useState(() => emptyProgress(dunkirkStory));
  const [ready, setReady] = useState(false),
    [stored, setStored] = useState(true);
  const current = useRef(progress);
  useEffect(() => {
    try {
      current.current = readProgress(
        dunkirkStory,
        localStorage.getItem(roleplayStorageKey),
      );
      setProgress(current.current);
    } catch {
      if (memoryProgress) {
        current.current = memoryProgress;
        setProgress(memoryProgress);
      }
      setStored(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== roleplayStorageKey) return;
      current.current = readProgress(dunkirkStory, event.newValue);
      memoryProgress = current.current;
      setProgress(current.current);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const save = useCallback(
    (update: Progress | ((previous: Progress) => Progress)) => {
      const next = readProgress(
        dunkirkStory,
        JSON.stringify(
          typeof update === "function" ? update(current.current) : update,
        ),
      );
      current.current = next;
      memoryProgress = next;
      setProgress(next);
      try {
        localStorage.setItem(roleplayStorageKey, JSON.stringify(next));
        setStored(true);
      } catch {
        setStored(false);
      }
      return next;
    },
    [],
  );
  return {
    progress,
    run: replay(dunkirkStory, progress.decisions),
    ready,
    stored,
    save,
  };
}
