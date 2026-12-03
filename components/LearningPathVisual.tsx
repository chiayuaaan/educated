import type { LearningPath } from "@/content/learning-paths";

// Reuse the original collection assets; the learning tools share its visual identity.
export function LearningPathVisual({
  visual,
}: {
  visual: LearningPath["visual"];
}) {
  return (
    <div className={`lp-art lp-art--${visual}`} aria-hidden="true">
      {visual === "curie" ? (
        <img src="/illustrations/curie-flat-v2.png" alt="" loading="lazy" />
      ) : visual === "wave" ? (
        <span className="lp-art-frame">
          <img src="/artworks/the-great-wave.webp" alt="" loading="lazy" />
        </span>
      ) : (
        <img src="/events/blitz-gallery-v2.webp" alt="" loading="lazy" />
      )}
    </div>
  );
}
