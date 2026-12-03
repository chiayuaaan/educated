"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  defaultHeritageExhibit,
  type HeritageExhibit,
  type HeritagePartId,
} from "@/content/heritage";
import {
  heritageStorageKey,
  canSaveHeritageDiscovery,
  emptyHeritageProgress,
  examineHeritagePart,
  heritagePhoneLink,
  readHeritageProgress,
  saveHeritageDiscovery,
  type HeritageProgress,
} from "@/lib/heritage";
import { WorldNav } from "./WorldNav";
import { HeritageModel, ARIcon } from "./HeritageModel";

export function HeritageExplorer({
  exhibit = defaultHeritageExhibit,
}: { exhibit?: HeritageExhibit } = {}) {
  return <HeritageRoom key={exhibit.id} exhibit={exhibit} />;
}

function HeritageRoom({ exhibit }: { exhibit: HeritageExhibit }) {
  const [progress, setProgress] = useState(emptyHeritageProgress);
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState(true);
  const [active, setActive] = useState<HeritagePartId | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [phoneOpen, setPhoneOpen] = useState(false);
  const snapshot = useRef(progress);
  const storageKey = heritageStorageKey(exhibit.id);
  const detail = exhibit.parts.find((part) => part.id === active);
  useEffect(() => {
    try {
      const saved = readHeritageProgress(
        localStorage.getItem(storageKey),
        exhibit,
      );
      snapshot.current = saved;
      setProgress(saved);
    } catch {
      setStorage(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      const next = readHeritageProgress(
        event.key === null ? null : event.newValue,
        exhibit,
      );
      snapshot.current = next;
      setProgress(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [exhibit, storageKey]);

  function update(change: (current: HeritageProgress) => HeritageProgress) {
    if (!ready) return;
    const next = change(snapshot.current);
    snapshot.current = next;
    setProgress(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorage(true);
    } catch {
      setStorage(false);
    }
  }
  function examine(id: HeritagePartId) {
    setActive(id);
    update((current) => examineHeritagePart(current, id, exhibit));
  }
  function downloadDiscovery() {
    const text = `Educated? · AR heritage explorer\n${exhibit.title}\n\nMy discovery\n${exhibit.investigation.discovery}\n\nExplored: ${exhibit.parts.map((part) => part.title).join(", ")}\n\nAbout this model\n${exhibit.provenance}\n\n3D model: ${exhibit.credit}\n${exhibit.source}\nEvidence: ${exhibit.investigation.evidence.href}\n\nA tabletop educational model; this record does not verify an AR placement.\n`;
    const href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = href;
    link.download = `educated-${exhibit.id}-discovery.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <div className="heritage-page">
      <WorldNav inline />
      <main className="heritage-main">
        <div className="heritage-topline">
          <Link href="/heritage">
            AR COLLECTION /{" "}
            {exhibit.category === "sculpture"
              ? "SCULPTURE"
              : "SPACE EXPLORATION"}
          </Link>
          <button onClick={() => setPhoneOpen(true)}>
            Take this exhibit with you <ARIcon />
          </button>
        </div>
        <section className="heritage-gallery" aria-labelledby="heritage-title">
          <div className="heritage-caption">
            <p className="heritage-kicker">{exhibit.kicker}</p>
            <h1 id="heritage-title">
              {exhibit.title}
              <span>.</span>
            </h1>
            <dl>
              {exhibit.metadata.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="heritage-summary">{exhibit.summary}</p>
            <p className="heritage-small">{exhibit.provenance}</p>
            <a
              className="heritage-source"
              href={exhibit.source}
              target="_blank"
              rel="noreferrer"
            >
              Model & credit: {exhibit.credit}
            </a>
          </div>
          <HeritageModel
            exhibit={exhibit}
            active={active}
            examined={progress.examined}
            onExamine={examine}
            onPhone={() => setPhoneOpen(true)}
          />
          <aside
            className="heritage-inspector"
            aria-labelledby="heritage-details-title"
          >
            <p className="heritage-kicker" id="heritage-details-title">
              LOOK A LITTLE CLOSER
            </p>
            <nav className="heritage-parts" aria-label="Exhibit details">
              {exhibit.parts.map((part, index) => (
                <button
                  key={part.id}
                  className={active === part.id ? "is-active" : ""}
                  aria-pressed={active === part.id}
                  disabled={!ready}
                  onClick={() => examine(part.id)}
                >
                  <span className="heritage-parts__number" aria-hidden="true">
                    {progress.examined.includes(part.id) ? "✓" : index + 1}
                  </span>
                  <span>{part.title}</span>
                </button>
              ))}
            </nav>
            <div
              className="heritage-detail"
              aria-live="polite"
              aria-atomic="true"
            >
              <p className="heritage-detail__label">
                {detail?.label ?? "An object with a story"}
              </p>
              <h2>{detail?.title ?? "Turn it. Find a detail."}</h2>
              <p>
                {detail?.description ??
                  "Rotate the model, then select a numbered point. Follow the details and discover the story behind the object."}
              </p>
              {detail && (
                <a
                  className="heritage-source"
                  href={detail.evidence.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  Read the source
                </a>
              )}
            </div>
            <div className="heritage-progress">
              <label htmlFor="heritage-progress">
                Details explored{" "}
                <span>
                  {progress.examined.length} / {exhibit.parts.length}
                </span>
              </label>
              <progress
                id="heritage-progress"
                max={exhibit.parts.length}
                value={progress.examined.length}
              />
            </div>
          </aside>
        </section>

        <section
          className="heritage-investigation"
          aria-labelledby="heritage-question"
        >
          <div>
            <p className="heritage-kicker">YOUR INVESTIGATION</p>
            <h2 id="heritage-question">{exhibit.investigation.question}</h2>
            <p>Explore the three details, then follow the evidence.</p>
          </div>
          <div className="heritage-investigation__activity">
            {progress.solved ? (
              <div className="heritage-discovery">
                <p className="heritage-detail__label">DISCOVERY MADE</p>
                <h3>{exhibit.investigation.heading}</h3>
                <p>{exhibit.investigation.discovery}</p>
                <a
                  className="heritage-source"
                  href={exhibit.investigation.evidence.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  Evidence · {exhibit.investigation.evidence.label}
                </a>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!answer) {
                    setFeedback("Choose an answer first.");
                    return;
                  }
                  if (answer === exhibit.investigation.correct) {
                    update((current) => ({ ...current, solved: true }));
                    setFeedback("");
                  } else {
                    setFeedback(exhibit.investigation.hint);
                  }
                }}
              >
                <fieldset disabled={!ready || progress.examined.length < 3}>
                  <legend className="heritage-sr-only">
                    Choose an answer to the investigation
                  </legend>
                  {exhibit.investigation.choices.map((option) => (
                    <label
                      className={answer === option.id ? "is-selected" : ""}
                      key={option.id}
                    >
                      <input
                        type="radio"
                        name="heritage-answer"
                        value={option.id}
                        checked={answer === option.id}
                        onChange={() => {
                          setAnswer(option.id);
                          setFeedback("");
                        }}
                      />
                      <span>{option.title}</span>
                    </label>
                  ))}
                </fieldset>
                {progress.examined.length < 3 && (
                  <p className="heritage-small">
                    Explore all three details to begin.
                  </p>
                )}
                <button
                  className="heritage-button"
                  type="submit"
                  disabled={!ready || progress.examined.length < 3 || !answer}
                >
                  Check my discovery
                </button>
                {feedback && (
                  <p role="status" className="heritage-feedback">
                    {feedback}
                  </p>
                )}
              </form>
            )}
            {canSaveHeritageDiscovery(progress, exhibit) && (
              <div className="heritage-save">
                <button
                  className="heritage-button heritage-button--primary"
                  disabled={!ready || Boolean(progress.savedAt && storage)}
                  onClick={() =>
                    update((current) =>
                      saveHeritageDiscovery(current, Date.now(), exhibit),
                    )
                  }
                >
                  {progress.savedAt && storage
                    ? "Discovery saved ✓"
                    : "Save my discovery"}
                </button>
                <button
                  className="heritage-text-button"
                  onClick={downloadDiscovery}
                >
                  Download discovery
                </button>
                <p className="heritage-small" role="status">
                  {storage
                    ? progress.savedAt
                      ? "Saved on this browser. It will be here when you return."
                      : "Keep your finding on this device."
                    : "Browser storage is unavailable. Download your discovery to keep a copy."}
                </p>
              </div>
            )}
          </div>
        </section>
        <footer className="heritage-footer">
          <p>
            3D on any supported browser. AR on a compatible phone.
            <br />
            On iPhone, the camera view opens in Apple Quick Look; learning
            details remain here.
          </p>
          <Link href={exhibit.related.href}>{exhibit.related.label}</Link>
        </footer>
      </main>
      <div className="heritage-exhibit-switch">
        <Link href="/heritage">Browse all AR exhibits</Link>
      </div>
      {phoneOpen && (
        <PhoneEntry exhibit={exhibit} onClose={() => setPhoneOpen(false)} />
      )}
    </div>
  );
}

function PhoneEntry({
  exhibit,
  onClose,
}: {
  exhibit: HeritageExhibit;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState("");
  const [draft, setDraft] = useState("");
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    setLink(heritagePhoneLink(window.location.href, exhibit.id) ?? "");
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [exhibit.id]);
  useEffect(() => {
    if (!link) return;
    let cancelled = false;
    setQr("");
    import("qrcode")
      .then((qrCode) =>
        qrCode.toDataURL(link, {
          width: 440,
          margin: 4,
          errorCorrectionLevel: "M",
          color: { dark: "#292728", light: "#ffffff" },
        }),
      )
      .then((image) => {
        if (!cancelled) setQr(image);
      })
      .catch(() => {
        if (!cancelled)
          setError(
            "The QR code could not be created. Open the link on your phone instead.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [link]);
  return (
    <dialog
      ref={dialog}
      className="heritage-phone"
      aria-labelledby="heritage-phone-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="heritage-phone__sheet">
        <button
          className="heritage-phone__close"
          aria-label="Close phone instructions"
          onClick={onClose}
        >
          ×
        </button>
        <ARIcon />
        <p className="heritage-kicker">FROM THE SCREEN TO YOUR SPACE</p>
        <h2 id="heritage-phone-title">
          A small museum.
          <br />
          In your room.
        </h2>
        <p className="heritage-phone__exhibit">{exhibit.title}</p>
        {link ? (
          <>
            <div className="heritage-phone__qr">
              {qr ? (
                <img
                  src={qr}
                  alt="Scan to open this AR exhibit on your phone"
                  width={220}
                  height={220}
                />
              ) : (
                <p role="status">Making your QR code…</p>
              )}
            </div>
            <a className="heritage-phone__link" href={link}>
              {link}
            </a>
            <button
              className="heritage-text-button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {
                  setError(
                    "Copy the website link shown above, then open it on your phone.",
                  );
                }
              }}
            >
              {copied ? "Link copied" : "Copy link"}
            </button>
          </>
        ) : (
          <form
            className="heritage-phone__link-form"
            onSubmit={(event) => {
              event.preventDefault();
              const next = heritagePhoneLink(draft, exhibit.id);
              if (!next) {
                setError(
                  "Use your published HTTPS website address, such as your Vercel link. A localhost address won’t open on your phone.",
                );
                return;
              }
              setError("");
              setLink(next);
            }}
          >
            <p>
              This is a local preview. Your iPhone needs the published website
              to open AR.
            </p>
            <label htmlFor="heritage-public-link">
              Your published website link
            </label>
            <input
              id="heritage-public-link"
              type="url"
              placeholder="https://your-website.vercel.app"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              required
            />
            <button className="heritage-button" type="submit">
              Create phone QR
            </button>
          </form>
        )}
        {error && (
          <p role="status" className="heritage-feedback">
            {error}
          </p>
        )}
        <ol>
          <li>Open the exhibit in Safari on your iPhone.</li>
          <li>
            Tap <strong>View in your space</strong>, then choose{" "}
            <strong>AR</strong>.
          </li>
          <li>Move your phone slowly over a clear, well-lit surface.</li>
          <li>Return here for the details and investigation.</li>
        </ol>
        <p className="heritage-small">
          No app or OpenAI key needed. Your phone handles the AR camera view.
          The QR code is created on this device.
        </p>
      </div>
    </dialog>
  );
}
