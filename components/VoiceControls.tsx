"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  VOICE_INTERRUPT,
  appendVoiceDraft,
  browserRecognition,
  interruptVoice,
  speechChunks,
  voiceRates,
  type BrowserRecognition,
  type VoiceRate,
} from "@/lib/voice";

function MicIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3m-4 0h8" />
    </svg>
  );
}

type Capture = {
  recognition: BrowserRecognition;
  started: boolean;
  finishing: boolean;
  transcript: string;
  timeout?: ReturnType<typeof setTimeout>;
  finishTimer?: ReturnType<typeof setTimeout>;
};

export function VoiceInput({
  value,
  onChange,
  maxLength = 600,
  disabled = false,
  contextKey,
  onActiveChange,
}: {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  disabled?: boolean;
  contextKey: string;
  onActiveChange?: (active: boolean) => void;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "starting" | "listening" | "finishing"
  >("idle");
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  const [language, setLanguage] = useState("en-US");
  const current = useRef({
    value,
    onChange,
    maxLength,
    disabled,
    onActiveChange,
  });
  current.current = { value, onChange, maxLength, disabled, onActiveChange };
  const session = useRef<Capture | null>(null);
  const mounted = useRef(false);
  const hint = useId();

  const cancel = useCallback(() => {
    const capture = session.current;
    if (!capture) return;
    session.current = null;
    clearTimeout(capture.timeout);
    clearTimeout(capture.finishTimer);
    capture.recognition.onresult = null;
    capture.recognition.onend = null;
    capture.recognition.onerror = null;
    // Retain a guard for a late permission/start callback after release/unmount.
    capture.recognition.onstart = () => {
      try {
        capture.recognition.abort();
      } catch {}
    };
    try {
      capture.recognition.abort();
    } catch {}
    if (mounted.current) {
      setPhase("idle");
      setPreview("");
    }
    current.current.onActiveChange?.(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    setPhase("idle");
    setPreview("");
    setStatus("");
    setSupported(
      Boolean(browserRecognition()) && window.isSecureContext !== false,
    );
    const hidden = () => {
      if (document.visibilityState === "hidden") cancel();
    };
    document.addEventListener(VOICE_INTERRUPT, cancel);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", cancel);
    return () => {
      mounted.current = false;
      cancel();
      document.removeEventListener(VOICE_INTERRUPT, cancel);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", cancel);
    };
  }, [cancel, contextKey]);
  useEffect(() => {
    if (disabled) cancel();
  }, [disabled, cancel]);

  function complete(capture: Capture) {
    if (session.current !== capture) return;
    const transcript = capture.transcript;
    cancel();
    if (!transcript.trim()) {
      setStatus("No speech was recognised. Try again or type your question.");
      return;
    }
    const next = appendVoiceDraft(
      current.current.value,
      transcript,
      current.current.maxLength,
    );
    current.current.onChange(next.value);
    setStatus(
      next.truncated
        ? "The draft reached its character limit. Review it before sending."
        : "Added to your draft. Review it, then press Send.",
    );
  }
  function finish() {
    const capture = session.current;
    if (!capture) return;
    if (capture.finishing) return;
    if (!capture.started) {
      cancel();
      setStatus(
        "If permission was requested, allow it first, then hold to talk again.",
      );
      return;
    }
    setPhase("finishing");
    capture.finishing = true;
    clearTimeout(capture.timeout);
    capture.finishTimer = setTimeout(() => complete(capture), 2500);
    try {
      capture.recognition.stop();
    } catch {
      complete(capture);
    }
  }
  function start() {
    const Recognition = browserRecognition();
    if (
      !Recognition ||
      !supported ||
      current.current.disabled ||
      session.current
    )
      return;
    interruptVoice();
    let recognition: BrowserRecognition;
    try {
      recognition = new Recognition();
    } catch {
      setStatus(
        "Dictation could not start. You can type your question instead.",
      );
      return;
    }
    const capture: Capture = {
      recognition,
      started: false,
      finishing: false,
      transcript: "",
    };
    session.current = capture;
    setStatus("");
    setPreview("");
    setPhase("starting");
    current.current.onActiveChange?.(true);
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (session.current !== capture) {
        try {
          recognition.abort();
        } catch {}
        return;
      }
      capture.started = true;
      setPhase("listening");
      clearTimeout(capture.timeout);
      capture.timeout = setTimeout(finish, 60_000);
    };
    recognition.onresult = (event) => {
      if (session.current !== capture) return;
      const text = Array.from(
        { length: event.results.length },
        (_, index) => event.results[index][0]?.transcript ?? "",
      )
        .join(" ")
        .trim();
      capture.transcript = text;
      setPreview(text);
    };
    recognition.onend = () => complete(capture);
    recognition.onerror = ({ error }) => {
      if (session.current !== capture) return;
      cancel();
      setStatus(
        error === "not-allowed" || error === "service-not-allowed"
          ? "Microphone or speech permission was denied. Allow it in browser settings, or keep typing."
          : error === "audio-capture"
            ? "No microphone was available. Check your microphone or type instead."
            : error === "network"
              ? "The browser’s speech service could not connect. Try again or type instead."
              : "Speech was not recognised. Try again or type instead.",
      );
    };
    capture.timeout = setTimeout(() => {
      if (session.current === capture) {
        cancel();
        setStatus(
          "The microphone did not start. Check permission, then try again.",
        );
      }
    }, 12_000);
    try {
      recognition.start();
    } catch {
      cancel();
      setStatus(
        "Dictation could not start. Try Safari or Chrome, or type instead.",
      );
    }
  }
  const active = phase !== "idle";
  return (
    <div className="voice-ui voice-input" data-active={active}>
      <div className="voice-input__row">
        <button
          type="button"
          className="voice-hold"
          disabled={disabled || !supported}
          aria-pressed={active}
          aria-describedby={hint}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture?.(event.pointerId);
            start();
          }}
          onPointerUp={(event) => {
            event.preventDefault();
            finish();
          }}
          onPointerCancel={() => {
            cancel();
            setStatus("Dictation cancelled. Your draft is unchanged.");
          }}
          onLostPointerCapture={() => {
            if (session.current && !session.current.finishing) cancel();
          }}
          onKeyDown={(event) => {
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault();
              if (!event.repeat) start();
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancel();
            }
          }}
          onKeyUp={(event) => {
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault();
              finish();
            }
          }}
          onClick={(event) => {
            if (event.detail === 0) {
              if (session.current) finish();
              else start();
            }
          }}
        >
          <MicIcon />
          {phase === "starting"
            ? "Starting mic…"
            : phase === "listening"
              ? "Release to finish"
              : phase === "finishing"
                ? "Finishing…"
                : "Hold to talk"}
        </button>
        <select
          aria-label="Dictation language"
          value={language}
          disabled={disabled || active || !supported}
          onChange={(event) => setLanguage(event.target.value)}
        >
          <option value="en-US">English</option>
          <option value="zh-CN">中文</option>
          <option value="ms-MY">Bahasa Melayu</option>
        </select>
        {active && (
          <button
            type="button"
            className="voice-text-button"
            onClick={() => {
              cancel();
              setStatus("Dictation cancelled. Your draft is unchanged.");
            }}
          >
            Cancel
          </button>
        )}
        <span className="voice-input__hint" id={hint}>
          {supported === false
            ? "Dictation isn’t available here. You can still type."
            : "Hold mouse, Space or Enter. Review before sending."}
        </span>
      </div>
      {(active || status) && (
        <p className="voice-input__status" role="status">
          {preview ||
            (phase === "listening"
              ? "Listening…"
              : phase === "finishing"
                ? "Finishing your draft…"
                : phase === "starting"
                  ? "Waiting for microphone permission…"
                  : status)}
        </p>
      )}
      <small className="voice-input__privacy">
        Your browser’s speech service may process audio. Nothing is sent to this
        chat until you press Send.
      </small>
    </div>
  );
}

export function VoiceReply({
  text,
  speaker,
  contextKey,
  disabled = false,
  onPlaybackChange,
}: {
  text: string;
  speaker: string;
  contextKey: string;
  disabled?: boolean;
  onPlaybackChange?: (playing: boolean) => void;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [rate, setRate] = useState<VoiceRate>(1);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const active = useRef(false);
  const mounted = useRef(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const callback = useRef(onPlaybackChange);
  callback.current = onPlaybackChange;
  const chunks = speechChunks(text);
  const captionId = useId();

  const stop = useCallback(() => {
    generation.current++;
    clearTimeout(timeout.current);
    const wasActive = active.current;
    active.current = false;
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onerror = null;
      utterance.current.onstart = null;
      utterance.current = null;
      window.speechSynthesis?.cancel();
    }
    if (mounted.current) setPlaying(false);
    if (wasActive) callback.current?.(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    setSupported(
      "speechSynthesis" in window &&
        typeof SpeechSynthesisUtterance !== "undefined",
    );
    const hidden = () => {
      if (document.visibilityState === "hidden") stop();
    };
    document.addEventListener(VOICE_INTERRUPT, stop);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", stop);
    return () => {
      mounted.current = false;
      stop();
      document.removeEventListener(VOICE_INTERRUPT, stop);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", stop);
    };
  }, [stop]);
  useEffect(() => {
    stop();
    setPlayed(false);
    setIndex(0);
    setError("");
  }, [text, contextKey, stop]);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  function play(startIndex = 0, speed = rate) {
    if (!supported || disabled || !chunks.length) return;
    interruptVoice();
    const token = ++generation.current;
    active.current = true;
    setPlaying(true);
    setPlayed(true);
    setError("");
    setIndex(startIndex);
    callback.current?.(true);
    function speakChunk(position: number) {
      if (token !== generation.current || !active.current) return;
      const line = new SpeechSynthesisUtterance(chunks[position]);
      line.lang = /[\u3400-\u9fff]/.test(chunks[position]) ? "zh-CN" : "en-US";
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find(
          (voice) =>
            voice.localService && voice.lang.startsWith(line.lang.slice(0, 2)),
        ) ??
        voices.find((voice) => voice.lang.startsWith(line.lang.slice(0, 2)));
      if (voice) line.voice = voice;
      line.rate = speed;
      utterance.current = line;
      line.onstart = () => {
        if (token === generation.current && utterance.current === line)
          setIndex(position);
      };
      line.onend = () => {
        if (token !== generation.current || utterance.current !== line) return;
        clearTimeout(timeout.current);
        if (position + 1 < chunks.length) speakChunk(position + 1);
        else stop();
      };
      line.onerror = () => {
        if (token === generation.current && utterance.current === line) {
          stop();
          setError(
            "Voice playback could not finish. The written answer is still available.",
          );
        }
      };
      clearTimeout(timeout.current);
      timeout.current = setTimeout(() => {
        if (token === generation.current) {
          stop();
          setError(
            "Voice playback stopped responding. Try Replay, or read the answer.",
          );
        }
      }, 45_000);
      try {
        window.speechSynthesis.speak(line);
      } catch {
        stop();
        setError(
          "Voice playback is unavailable. You can read the answer instead.",
        );
      }
    }
    speakChunk(startIndex);
  }

  return (
    <section
      className="voice-ui voice-reply"
      aria-label={`Voice controls for ${speaker}`}
      aria-live="off"
    >
      <div className="voice-reply__tools">
        <button
          type="button"
          className="voice-listen"
          disabled={!supported || disabled || !chunks.length}
          onClick={() => (playing ? stop() : play())}
        >
          <span aria-hidden="true">{playing ? "■" : "▷"}</span>
          {playing ? "Stop voice" : "Listen"}
        </button>
        <button
          type="button"
          disabled={!supported || disabled || !played}
          onClick={() => play()}
          aria-label="Replay reply"
        >
          Replay
        </button>
        <label className="voice-speed">
          <span className="sr-only">Playback speed</span>
          <select
            aria-label="Playback speed"
            value={rate}
            disabled={!supported || disabled}
            onChange={(event) => {
              const next = Number(event.target.value) as VoiceRate;
              if (!voiceRates.includes(next)) return;
              setRate(next);
              if (playing) play(index, next);
            }}
          >
            {voiceRates.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-pressed={captions}
          aria-controls={captionId}
          onClick={() => setCaptions((value) => !value)}
        >
          Captions {captions ? "on" : "off"}
        </button>
      </div>
      <small className="voice-reply__disclosure">
        AI recreation · synthetic device voice, not an authentic or cloned
        voice.
      </small>
      <div
        className="voice-captions"
        id={captionId}
        hidden={!captions || !played}
      >
        {played && (
          <>
            <span>
              {playing ? "SPEAKING" : "CAPTION"} · {index + 1}/{chunks.length}
            </span>
            <p>{chunks[index]}</p>
          </>
        )}
      </div>
      {supported === false && (
        <p className="voice-message">
          Voice playback isn’t available in this browser. The written answer is
          still here.
        </p>
      )}
      {error && (
        <p className="voice-message" role="status">
          {error}
        </p>
      )}
    </section>
  );
}
