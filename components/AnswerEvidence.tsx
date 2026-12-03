"use client";
import { normalizeAnswerType } from "@/lib/evidence";
export type EvidenceSource = {
  id?: string;
  label: string;
  href: string;
  notes?: string;
};
export function AnswerEvidence({
  kind,
  sources,
  reconstructed = false,
  onOpenChange,
}: {
  kind?: string;
  sources: EvidenceSource[];
  reconstructed?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const safe = sources.filter((s) => s.href.startsWith("https://"));
  const type = normalizeAnswerType(
    kind,
    safe.map((s, i) => s.id ?? String(i)),
  );
  const label =
    type === "documented"
      ? "Documented fact"
      : type === "interpretation"
        ? "Historical interpretation"
        : type === "limited"
          ? "Not covered by available sources"
          : type === "conversation"
            ? "Conversational reply"
            : safe.length
              ? "Sources supplied · answer not classified"
              : "No supporting record cited";
  return (
    <details
      className={`answer-evidence evidence-${type ?? "unclassified"}`}
      onToggle={(e) => onOpenChange?.(e.currentTarget.open)}
    >
      <summary>
        <span>{label}</span>
        <span>
          {safe.length ? `View evidence (${safe.length})` : "About this answer"}
        </span>
      </summary>
      <div>
        <p>
          {type === "documented"
            ? "The response is presented as supported by the selected record. This is an AI/editorial label, not an independent fact-check."
            : type === "interpretation"
              ? "This is an interpretation, not a verified quotation or an established personal intention."
              : type === "limited"
                ? "The available record is insufficient. Missing evidence should not be replaced with a guess."
                : "Read the original record to check important claims. Source selection alone does not verify the entire answer."}
          {reconstructed &&
            " The character and dialogue are educational reconstructions."}
        </p>
        {safe.map((s, i) => (
          <article key={`${s.href}-${i}`}>
            <a href={s.href} target="_blank" rel="noreferrer">
              {s.label}
            </a>
            {s.notes && <p>{s.notes}</p>}
          </article>
        ))}
        {!safe.length && <p>No source was cited for this reply.</p>}
      </div>
    </details>
  );
}
