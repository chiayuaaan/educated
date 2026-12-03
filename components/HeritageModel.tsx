"use client";
import { useEffect, useRef, useState, createElement } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import {
  defaultHeritageExhibit,
  type HeritageExhibit,
  type HeritagePartId,
} from "@/content/heritage";

export function HeritageModel({
  exhibit = defaultHeritageExhibit,
  active,
  examined,
  onExamine,
  onPhone,
}: {
  exhibit?: HeritageExhibit;
  active: HeritagePartId | null;
  examined: HeritagePartId[];
  onExamine: (id: HeritagePartId) => void;
  onPhone: () => void;
}) {
  const viewer = useRef<ModelViewerElement>(null);
  const [registered, setRegistered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [canAR, setCanAR] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [message, setMessage] = useState("");
  const [secure, setSecure] = useState(false);
  const [phone, setPhone] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSecure(window.location.protocol === "https:");
    setPhone(
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    );
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(motion.matches);
    const update = () => setReduceMotion(motion.matches);
    motion.addEventListener("change", update);
    import("@google/model-viewer")
      .then(({ ModelViewerElement }) => {
        // Keep the model and Draco decoder on our own origin, including in AR.
        ModelViewerElement.dracoDecoderLocation = "/models/draco/";
        if (!cancelled) setRegistered(true);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      motion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const element = viewer.current;
    if (!registered || !element) return;
    const ready = () => {
      setLoaded(true);
      setError(false);
      setCanAR(element.canActivateAR);
    };
    const failed = () => {
      setError(true);
      setLoaded(false);
      setCanAR(false);
    };
    const arStatus = (event: Event) => {
      const status = (event as CustomEvent<{ status: string }>).detail.status;
      if (status === "failed")
        setMessage(
          "AR could not open. You can keep exploring in 3D, or try Safari on an AR-capable iPhone.",
        );
    };
    element.addEventListener("load", ready);
    element.addEventListener("error", failed);
    element.addEventListener("ar-status", arStatus);
    if (element.loaded) ready();
    return () => {
      element.removeEventListener("load", ready);
      element.removeEventListener("error", failed);
      element.removeEventListener("ar-status", arStatus);
    };
  }, [registered, retry]);

  useEffect(() => {
    if (!viewer.current || !loaded) return;
    const part = exhibit.parts.find((part) => part.id === active);
    viewer.current.cameraOrbit = part?.orbit ?? exhibit.camera.orbit;
    viewer.current.cameraTarget = part?.target ?? exhibit.camera.target;
    if (reduceMotion) viewer.current.jumpCameraToGoal();
  }, [active, loaded, reduceMotion, exhibit]);

  async function saveView() {
    if (!viewer.current || !loaded) return;
    try {
      const blob = await viewer.current.toBlob({
        mimeType: "image/png",
        idealAspect: true,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `educated-${exhibit.id}-view.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage(
        "This view could not be saved. You can still download your discovery after the investigation.",
      );
    }
  }

  async function activateAR() {
    if (!viewer.current || launching || !canAR || !secure) return;
    setLaunching(true);
    setMessage(
      "Preparing the model. On iPhone, choose AR and move your phone slowly over a clear surface.",
    );
    try {
      // A direct tap is required by Quick Look. Never request camera access on load.
      await viewer.current.activateAR();
      setMessage(
        "After viewing in AR, return here to explore the details and save your discovery.",
      );
    } catch {
      setMessage(
        "AR did not open. Try this page in Safari on your iPhone. The 3D exhibit is still available here.",
      );
    } finally {
      setLaunching(false);
    }
  }

  return (
    <div className="heritage-model">
      <div className="heritage-model__stage">
        {registered &&
          !error &&
          createElement(
            "model-viewer",
            {
              ref: viewer,
              key: retry,
              src: exhibit.model,
              poster: exhibit.poster,
              alt: exhibit.alt,
              "camera-controls": true,
              "camera-orbit": exhibit.camera.orbit,
              "camera-target": exhibit.camera.target,
              "min-camera-orbit": "auto 10deg 0.5m",
              "max-camera-orbit": "auto 90deg 1.8m",
              "field-of-view": "32deg",
              "interpolation-decay": reduceMotion ? "0" : "120",
              "interaction-prompt": "none",
              "touch-action": "pan-y",
              "shadow-intensity": "0.7",
              "shadow-softness": "0.9",
              exposure: "1.1",
              ar: true,
              "ar-modes": "webxr scene-viewer quick-look",
              "ar-placement": "floor",
              "ar-scale": "auto",
              loading: "eager",
            },
            <span slot="ar-button" hidden />,
            exhibit.parts.map((part, index) => (
              <button
                key={part.id}
                slot={`hotspot-${part.id}`}
                className={`heritage-hotspot ${active === part.id ? "is-active" : ""} ${examined.includes(part.id) ? "is-examined" : ""}`}
                data-position={part.position}
                data-normal={part.normal}
                data-visibility-attribute="visible"
                aria-label={`Explore ${part.title.toLowerCase()}`}
                aria-pressed={active === part.id}
                onClick={() => onExamine(part.id)}
                disabled={!loaded}
              >
                <span>{index + 1}</span>
                <span className="heritage-hotspot__label">{part.title}</span>
              </button>
            )),
          )}
        {!loaded && !error && (
          <p className="heritage-model__loading" role="status">
            Loading your exhibit…
          </p>
        )}
        {error && (
          <div className="heritage-model__fallback" role="status">
            {/* The exhibit preview remains available if WebGL is unavailable. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={exhibit.poster} alt={`Preview of ${exhibit.title}`} />
            <p>
              The 3D viewer could not load. You can still explore every detail
              below.
            </p>
            <button
              onClick={() => {
                if (!registered) window.location.reload();
                else {
                  setError(false);
                  setLoaded(false);
                  setRetry((value) => value + 1);
                }
              }}
            >
              Try 3D again
            </button>
          </div>
        )}
      </div>
      <div className="heritage-model__tools">
        <span>Drag to rotate · Pinch or scroll to zoom</span>
        <button disabled={!loaded} onClick={saveView}>
          Save view
        </button>
        <button
          disabled={!loaded}
          onClick={() => {
            if (!viewer.current) return;
            viewer.current.cameraOrbit = exhibit.camera.orbit;
            viewer.current.cameraTarget = exhibit.camera.target;
            if (reduceMotion) viewer.current.jumpCameraToGoal();
          }}
        >
          Reset view
        </button>
      </div>
      <div className="heritage-ar-actions">
        {phone ? (
          <button
            className="heritage-button heritage-button--primary"
            disabled={!loaded || !canAR || !secure || launching}
            onClick={activateAR}
          >
            <ARIcon />
            {launching ? "Preparing AR…" : "View in your space"}
          </button>
        ) : (
          <button
            className="heritage-button heritage-button--primary"
            onClick={onPhone}
          >
            <ARIcon />
            Open on iPhone
          </button>
        )}
        <p>
          {phone && !secure
            ? "For AR, open the published HTTPS website in Safari. 3D works here."
            : phone && loaded && !canAR
              ? "AR isn’t available in this browser. Try Safari on a supported iPhone, or stay in 3D."
              : exhibit.tabletop}
        </p>
      </div>
      {message && (
        <p className="heritage-ar-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

export function ARIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M12 7l5 3v5l-5 3-5-3v-5l5-3Zm-5 3 5 3 5-3m-5 3v5" />
    </svg>
  );
}
