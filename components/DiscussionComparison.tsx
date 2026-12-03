"use client";
import { useEffect, useRef, useState } from "react";
import type { DiscussionConfig, DiscussionHistory } from "@/lib/discussion";
import { compareDiscussion } from "@/lib/discussion-comparison";
import { getDiscussionParticipant } from "@/content/discussion";
export function DiscussionComparison({
  config,
  history,
  busy,
}: {
  config: DiscussionConfig;
  history: DiscussionHistory;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false),
    dialog = useRef<HTMLDialogElement>(null);
  const comparison = compareDiscussion(config.members, history);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <>
      <button
        disabled={busy || comparison.voices.length < 2}
        onClick={() => setOpen(true)}
        title="Hear from at least two guests first"
      >
        Compare perspectives
      </button>
      <dialog
        className="comparison-dialog"
        ref={dialog}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        aria-labelledby="comparison-title"
      >
        <header>
          <div>
            <p className="lp-eyebrow">THE DISCUSSION SO FAR</p>
            <h2 id="comparison-title">Different minds. Shared questions.</h2>
          </div>
          <button
            aria-label="Close perspective comparison"
            onClick={() => setOpen(false)}
          >
            ×
          </button>
        </header>
        <p>{config.topic}</p>
        <p className="comparison-disclosure">
          A reading aid built from the actual discussion excerpts below, not a
          record of a real historical meeting. Shared themes do not prove
          agreement. No confidence scores or invented consensus.
        </p>
        <section>
          <h3>Shared focus</h3>
          {comparison.sharedFocus.length ? (
            <div className="comparison-chips">
              {comparison.sharedFocus.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          ) : (
            <p>
              No shared theme was detected in the latest contributions. Read the
              perspectives side by side.
            </p>
          )}
        </section>
        <section>
          <h3>Different emphases</h3>
          <div className="comparison-voices">
            {comparison.voices.map(({ person, excerpt }) => (
              <article key={person.id}>
                <h4>
                  {person.contextOnly
                    ? "Critical historical context"
                    : person.name}
                </h4>
                <blockquote>{excerpt}</blockquote>
                <details>
                  <summary>Background evidence</summary>
                  <p>{person.record}</p>
                  <a href={person.source.href} target="_blank" rel="noreferrer">
                    {person.source.label}
                  </a>
                  <p>
                    This record provides historical context; it does not
                    authenticate the simulated contribution as the person’s own
                    words.
                  </p>
                </details>
              </article>
            ))}
          </div>
        </section>
        {[
          { title: "Explicit agreement language", lines: comparison.alignment },
          {
            title: "Explicit differences or qualifications",
            lines: comparison.differences,
          },
        ].map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            {group.lines.length ? (
              group.lines.map((line, i) => (
                <blockquote key={i}>
                  <strong>
                    {getDiscussionParticipant(line.speaker)?.name}
                  </strong>
                  <p>{line.content}</p>
                </blockquote>
              ))
            ) : (
              <p>
                None explicitly detected. This does not establish that everyone
                agrees or disagrees.
              </p>
            )}
          </section>
        ))}
        <p className="lp-footnote">
          The language cues are a lightweight reading aid, not an AI verdict.
          Your own interpretation matters.
        </p>
        <button className="lp-button" onClick={() => setOpen(false)}>
          Return to the table
        </button>
      </dialog>
    </>
  );
}
