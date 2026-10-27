import Image from "next/image";
import type { CSSProperties } from "react";
import type { Artwork } from "@/content/artworks";

export function ArtworkVisual({
  work,
  priority = false,
}: {
  work: Artwork;
  priority?: boolean;
}) {
  const presentation = work.presentation;
  return (
    <span
      className={`artwork-visual ${work.kind === "Sculpture" ? "artwork-visual--sculpture" : "artwork-visual--framed"}`}
      data-artwork-visual={work.slug}
      style={
        {
          "--art-ratio": presentation.width / presentation.height,
        } as CSSProperties
      }
    >
      <Image
        src={presentation.image}
        alt={work.alt}
        width={presentation.width}
        height={presentation.height}
        sizes="(max-width: 600px) 80vw, 50vw"
        priority={priority}
        draggable={false}
      />
      {work.kind !== "Sculpture" && (
        <span className="artwork-visual__frame" aria-hidden="true" />
      )}
    </span>
  );
}
