import { z } from "zod";
import { heritageExhibit, type HeritagePartId } from "@/content/heritage";

export const HERITAGE_KEY = "educated:heritage:v1";
const partId = z.enum(["ascent", "descent", "gear"]);
const progressSchema = z.object({
  version: z.literal(1),
  examined: z.array(partId).max(3),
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
export function readHeritageProgress(raw: string | null): HeritageProgress {
  try {
    const parsed = progressSchema.safeParse(JSON.parse(raw ?? "null"));
    if (!parsed.success) return emptyHeritageProgress();
    const examined = [...new Set(parsed.data.examined)];
    const complete = examined.length === 3 && parsed.data.solved;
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
): HeritageProgress {
  if (!heritageExhibit.parts.some((part) => part.id === id)) return progress;
  return { ...progress, examined: [...new Set([...progress.examined, id])] };
}
export function canSaveHeritageDiscovery(progress: HeritageProgress) {
  return (
    progress.examined.length === heritageExhibit.parts.length && progress.solved
  );
}
export function saveHeritageDiscovery(
  progress: HeritageProgress,
  now = Date.now(),
) {
  return canSaveHeritageDiscovery(progress)
    ? { ...progress, savedAt: progress.savedAt ?? now }
    : progress;
}
/** QR links stay on the exhibit route and never send browsing data to a QR service. */
export function heritagePhoneLink(raw: string): string | null {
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
    return `${url.origin}/heritage`;
  } catch {
    return null;
  }
}
