import { z } from "zod";
import {
  defaultHeritageExhibit,
  getHeritageExhibit,
  heritageExhibitHref,
  type HeritageExhibit,
  type HeritagePartId,
} from "@/content/heritage";

export const HERITAGE_KEY = "educated:heritage:v1";
const progressSchema = z.object({
  version: z.literal(1),
  examined: z.array(z.string().min(1).max(40)).max(3),
  solved: z.boolean(),
  savedAt: z.number().int().positive().nullable(),
});
export type HeritageProgress = z.infer<typeof progressSchema>;
export const emptyHeritageProgress = (): HeritageProgress => ({
  version: 1,
  examined: [],
  solved: false,
  savedAt: null,
});
/** Apollo keeps its original key so existing saved discoveries survive the collection expansion. */
export function heritageStorageKey(exhibitId: string) {
  return exhibitId === defaultHeritageExhibit.id
    ? HERITAGE_KEY
    : `${HERITAGE_KEY}:${exhibitId}`;
}
export function readHeritageProgress(
  raw: string | null,
  exhibit: HeritageExhibit = defaultHeritageExhibit,
): HeritageProgress {
  try {
    const parsed = progressSchema.safeParse(JSON.parse(raw ?? "null"));
    if (
      !parsed.success ||
      parsed.data.examined.some(
        (id) => !exhibit.parts.some((part) => part.id === id),
      )
    )
      return emptyHeritageProgress();
    const examined = [...new Set(parsed.data.examined)];
    const complete =
      examined.length === exhibit.parts.length && parsed.data.solved;
    return {
      ...parsed.data,
      examined,
      savedAt: complete ? parsed.data.savedAt : null,
    };
  } catch {
    return emptyHeritageProgress();
  }
}
export function examineHeritagePart(
  progress: HeritageProgress,
  id: HeritagePartId,
  exhibit: HeritageExhibit = defaultHeritageExhibit,
): HeritageProgress {
  if (!exhibit.parts.some((part) => part.id === id)) return progress;
  return { ...progress, examined: [...new Set([...progress.examined, id])] };
}
export function canSaveHeritageDiscovery(
  progress: HeritageProgress,
  exhibit: HeritageExhibit = defaultHeritageExhibit,
) {
  return (
    exhibit.parts.every((part) => progress.examined.includes(part.id)) &&
    progress.solved
  );
}
export function saveHeritageDiscovery(
  progress: HeritageProgress,
  now = Date.now(),
  exhibit: HeritageExhibit = defaultHeritageExhibit,
) {
  return canSaveHeritageDiscovery(progress, exhibit)
    ? { ...progress, savedAt: progress.savedAt ?? now }
    : progress;
}
/** QR links stay on the exhibit route and never send browsing data to a QR service. */
export function heritagePhoneLink(
  raw: string,
  exhibitId?: string,
): string | null {
  try {
    const url = new URL(raw);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.hostname === "localhost" ||
      url.hostname.endsWith(".localhost") ||
      url.hostname.endsWith(".local") ||
      url.hostname === "[::1]" ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)
    )
      return null;
    if (exhibitId && !getHeritageExhibit(exhibitId)) return null;
    return `${url.origin}${exhibitId ? heritageExhibitHref(exhibitId) : "/heritage"}`;
  } catch {
    return null;
  }
}
