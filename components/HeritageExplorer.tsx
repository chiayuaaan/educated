"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { heritageExhibit, type HeritagePartId } from "@/content/heritage";
import {
  HERITAGE_KEY,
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

export function HeritageExplorer() {
  const [progress, setProgress] = useState(emptyHeritageProgress);
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState(true);
  const [active, setActive] = useState<HeritagePartId | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [phoneOpen, setPhoneOpen] = useState(false);
  const snapshot = useRef(progress);
  const detail = heritageExhibit.parts.find((part) => part.id === active);
  useEffect(() => {
    try {
      const saved = readHeritageProgress(localStorage.getItem(HERITAGE_KEY));
      snapshot.current = saved;
      setProgress(saved);
    } catch {
      setStorage(false);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== HERITAGE_KEY && event.key !== null) return;
      const next = readHeritageProgress(
        event.key === null ? null : event.newValue,
      );
      snapshot.current = next;
      setProgress(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function update(change: (current: HeritageProgress) => HeritageProgress) {
    if (!ready) return;
    const next = change(snapshot.current);
    snapshot.current = next;
    setProgress(next);
    try {
      localStorage.setItem(HERITAGE_KEY, JSON.stringify(next));
      setStorage(true);
    } catch {
      setStorage(false);
    }
  }
  function examine(id: HeritagePartId) {
    setActive(id);
    update((current) => examineHeritagePart(current, id));
  }
  function downloadDiscovery() {
    const text = `Educated? · AR heritage explorer\n${heritageExhibit.title}\n\nMy discovery\n${heritageExhibit.discovery}\n\nExplored: ${heritageExhibit.parts.map((part) => part.title).join(", ")}\n\n3D model: ${heritageExhibit.credit}\n${heritageExhibit.source}\nHistorical source: ${heritageExhibit.landingSource}\n\nA tabletop educational model; this record does not verify an AR placement.\n`;
    const href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = href;
    link.download = "educated-apollo-discovery.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <div className="heritage-page">
      <WorldNav inline />
      <main className="heritage-main">
        <div className="heritage-topline">
          <span>AR HERITAGE EXPLORER</span>
          <button onClick={() => setPhoneOpen(true)}>
            Take this exhibit with you <ARIcon />
          </button>
        </div>
        <section className="heritage-gallery" aria-labelledby="heritage-title">
          <div className="heritage-caption">
            <p className="heritage-kicker">SPACE EXPLORATION · 1969</p>
            <h1 id="heritage-title">
              Apollo lunar module<span>.</span>
            </h1>
            <dl>
              <div>
                <dt>MISSION</dt>
                <dd>Apollo lunar landings</dd>
              </div>
              <div>
                <dt>MODEL BY</dt>
                <dd>NASA</dd>
              </div>
              <div>
                <dt>YOUR VIEW</dt>
                <dd>3D & real-world AR</dd>
              </div>
            </dl>
            <p className="heritage-summary">{heritageExhibit.summary}</p>
            <p className="heritage-small">
              A digital model of the lunar-module design, rather than a scan of
              a flown artifact.
            </p>
            <a
              className="heritage-source"
              href={heritageExhibit.source}
              target="_blank"
              rel="noreferrer"
            >
              Model & credit: {heritageExhibit.credit}
            </a>
          </div>
          <HeritageModel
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
              {heritageExhibit.parts.map((part, index) => (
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
                  "Rotate the model, then select a numbered point. Discover what went back to orbit—and what stayed behind."}
              </p>
              {detail && (
                <a
                  className="heritage-source"
                  href={heritageExhibit[detail.source]}
                  target="_blank"
                  rel="noreferrer"
                >
                  Read the NASA source
                </a>
              )}
            </div>
            <div className="heritage-progress">
              <label htmlFor="heritage-progress">
                Details explored <span>{progress.examined.length} / 3</span>
              </label>
              <progress
                id="heritage-progress"
                max={3}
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
            <h2 id="heritage-question">
              What carried the astronauts
              <br className="heritage-desktop-break" /> back to lunar orbit?
            </h2>
            <p>Explore the three details, then follow the evidence.</p>
          </div>
          <div className="heritage-investigation__activity">
            {progress.solved ? (
              <div className="heritage-discovery">
                <p className="heritage-detail__label">DISCOVERY MADE</p>
                <h3>The ascent stage returned to orbit.</h3>
                <p>{heritageExhibit.discovery}</p>
                <a
                  className="heritage-source"
                  href={heritageExhibit.landingSource}
                  target="_blank"
                  rel="noreferrer"
                >
                  Evidence · NASA’s Apollo landing sites
                </a>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!answer) {
                    setFeedback("Choose a stage first.");
                    return;
                  }
                  if (answer === "ascent") {
                    update((current) => ({ ...current, solved: true }));
                    setFeedback("");
                  } else {
                    setFeedback(
                      "Look again at the upper cabin. The landing stage stayed on the surface—what could lift off from it?",
                    );
                  }
                }}
              >
                <fieldset disabled={!ready || progress.examined.length < 3}>
                  <legend className="heritage-sr-only">
                    Choose the part that returned to orbit
                  </legend>
                  {[
                    { id: "descent", title: "The descent stage" },
                    { id: "ascent", title: "The ascent stage" },
                    { id: "both", title: "Both stages together" },
                  ].map((option) => (
                    <label
                      className={answer === option.id ? "is-selected" : ""}
                      key={option.id}
                    >
                      <input
                        type="radio"
                        name="return-stage"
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
            {canSaveHeritageDiscovery(progress) && (
              <div className="heritage-save">
                <button
                  className="heritage-button heritage-button--primary"
                  disabled={!ready || Boolean(progress.savedAt && storage)}
                  onClick={() => update(saveHeritageDiscovery)}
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
          <Link href="/events/apollo-11">Continue to the Moon landing</Link>
        </footer>
      </main>
      {phoneOpen && <PhoneEntry onClose={() => setPhoneOpen(false)} />}
    </div>
  );
}

function PhoneEntry({ onClose }: { onClose: () => void }) {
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
    setLink(heritagePhoneLink(window.location.href) ?? "");
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);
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
              const next = heritagePhoneLink(draft);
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
