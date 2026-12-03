import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoiceInput, VoiceReply } from "@/components/VoiceControls";
import { ConversationExperience } from "@/components/ConversationExperience";
import { ArtworkConversation } from "@/components/ArtworkConversation";
import { trumpConversation } from "@/content/conversations";
import { artworks } from "@/content/artworks";
import {
  appendVoiceDraft,
  interruptVoice,
  speechChunks,
  type RecognitionEvent,
} from "@/lib/voice";

vi.mock("@/components/WorldNav", () => ({
  WorldNav: () => <nav aria-label="Main navigation" />,
}));

class RecognitionMock {
  static instances: RecognitionMock[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onresult: ((event: RecognitionEvent) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  constructor() {
    RecognitionMock.instances.push(this);
  }
}
class UtteranceMock {
  text: string;
  lang = "";
  rate = 1;
  voice = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}
const utterances: UtteranceMock[] = [];
const synth = {
  speak: vi.fn((line: UtteranceMock) => {
    utterances.push(line);
    line.onstart?.();
  }),
  cancel: vi.fn(),
  getVoices: vi.fn(() => []),
};
beforeEach(() => {
  vi.useFakeTimers();
  RecognitionMock.instances = [];
  utterances.length = 0;
  synth.speak.mockClear();
  synth.cancel.mockClear();
  vi.stubGlobal("SpeechRecognition", RecognitionMock);
  vi.stubGlobal("SpeechSynthesisUtterance", UtteranceMock);
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
function Harness({
  contextKey = "one",
  disabled = false,
}: {
  contextKey?: string;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState("My question:");
  return (
    <>
      <textarea
        aria-label="Draft"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <VoiceInput
        value={draft}
        onChange={setDraft}
        contextKey={contextKey}
        disabled={disabled}
      />
    </>
  );
}
function result(recognition: RecognitionMock, text: string) {
  recognition.onresult?.({
    results: {
      length: 1,
      0: { isFinal: true, length: 1, 0: { transcript: text } },
    },
  });
}
function hold() {
  const mic = screen.getByRole("button", { name: "Hold to talk" });
  fireEvent.keyDown(mic, { key: " " });
  const recognition = RecognitionMock.instances.at(-1)!;
  act(() => recognition.onstart?.());
  return { mic, recognition };
}
describe("voice drafting", () => {
  it("does not request audio on mount and adds speech to a reviewable draft only once", () => {
    render(<Harness />);
    expect(RecognitionMock.instances).toHaveLength(0);
    const { mic, recognition } = hold();
    act(() => result(recognition, "Why did you investigate radium?"));
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question:",
    );
    fireEvent.keyUp(mic, { key: " " });
    expect(recognition.stop).toHaveBeenCalledOnce();
    act(() => recognition.onend?.());
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question: Why did you investigate radium?",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Review it");
    expect(RecognitionMock.instances).toHaveLength(1);
  });
  it("accepts a final result after pointer release without losing it on pointer-capture loss", () => {
    render(<Harness />);
    const mic = screen.getByRole("button", { name: "Hold to talk" });
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    const recognition = RecognitionMock.instances[0];
    act(() => recognition.onstart?.());
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    fireEvent.lostPointerCapture(mic, { pointerId: 1 });
    act(() => {
      result(recognition, "Tell me about this painting.");
      recognition.onend?.();
    });
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question: Tell me about this painting.",
    );
  });
  it("aborts late microphone permission after release and never writes a late transcript", () => {
    render(<Harness />);
    const mic = screen.getByRole("button", { name: "Hold to talk" });
    fireEvent.keyDown(mic, { key: "Enter" });
    const recognition = RecognitionMock.instances[0];
    const lateResult = recognition.onresult;
    fireEvent.keyUp(mic, { key: "Enter" });
    act(() => {
      recognition.onstart?.();
      lateResult?.({
        results: {
          length: 1,
          0: { isFinal: true, length: 1, 0: { transcript: "late text" } },
        },
      });
    });
    expect(recognition.abort).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question:",
    );
  });
  it("keeps typed text when permission is denied, and offers a usable typing fallback", () => {
    render(<Harness />);
    const { recognition } = hold();
    act(() => recognition.onerror?.({ error: "not-allowed" }));
    expect(screen.getByRole("status")).toHaveTextContent(/denied/);
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question:",
    );
  });
  it("cancels capture on context changes and interrupts instead of appending a stale result", () => {
    const view = render(<Harness />);
    const { recognition } = hold();
    const stale = recognition.onresult;
    view.rerender(<Harness contextKey="two" />);
    act(() =>
      stale?.({
        results: {
          length: 1,
          0: { isFinal: true, length: 1, 0: { transcript: "old topic" } },
        },
      }),
    );
    expect(recognition.abort).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question:",
    );
    const next = hold();
    act(() => interruptVoice());
    expect(next.recognition.abort).toHaveBeenCalled();
  });
  it("finishes a bounded recording and releases the microphone even if the browser never ends", () => {
    render(<Harness />);
    const { recognition } = hold();
    act(() => result(recognition, "A bounded thought."));
    act(() => vi.advanceTimersByTime(60_000));
    expect(recognition.stop).toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(2500));
    expect(recognition.abort).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveValue(
      "My question: A bounded thought.",
    );
  });
});
describe("synthetic reply playback", () => {
  it("never autoplays, captions the spoken chunk, replays, and changes the active playback speed", () => {
    render(
      <VoiceReply
        text="Observe carefully. Then compare your evidence."
        speaker="Marie"
        contextKey="curie"
      />,
    );
    expect(synth.speak).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect(utterances[0].text).toBe(
      "Observe carefully. Then compare your evidence.",
    );
    expect(screen.getByText(/synthetic device voice/)).toBeVisible();
    expect(screen.getByText(utterances[0].text)).toBeVisible();
    fireEvent.change(screen.getByRole("combobox", { name: "Playback speed" }), {
      target: { value: "1.25" },
    });
    expect(utterances.at(-1)?.rate).toBe(1.25);
    fireEvent.click(screen.getByRole("button", { name: "Stop voice" }));
    fireEvent.click(screen.getByRole("button", { name: "Replay reply" }));
    expect(utterances.at(-1)?.text).toBe(utterances[0].text);
    fireEvent.click(screen.getByRole("button", { name: "Captions on" }));
    expect(screen.getByText(utterances[0].text)).not.toBeVisible();
  });
  it("stops an old player before another begins, ignores stale end events, and cleans up on unmount", () => {
    const view = render(
      <>
        <VoiceReply text="First voice." speaker="First" contextKey="first" />
        <VoiceReply text="Second voice." speaker="Second" contextKey="second" />
      </>,
    );
    const first = within(
      screen.getByRole("region", { name: "Voice controls for First" }),
    );
    const second = within(
      screen.getByRole("region", { name: "Voice controls for Second" }),
    );
    fireEvent.click(first.getByRole("button", { name: "Listen" }));
    const staleEnd = utterances[0].onend;
    fireEvent.click(second.getByRole("button", { name: "Listen" }));
    expect(first.getByRole("button", { name: "Listen" })).toBeEnabled();
    const count = synth.speak.mock.calls.length;
    act(() => staleEnd?.());
    expect(synth.speak).toHaveBeenCalledTimes(count);
    view.unmount();
    expect(synth.cancel).toHaveBeenCalled();
  });
  it("moves captions only with actual utterance lifecycle and stops on a new answer", () => {
    const text = "One sentence of evidence. ".repeat(22);
    const chunks = speechChunks(text);
    const view = render(
      <VoiceReply text={text} speaker="Guide" contextKey="guide" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect(utterances).toHaveLength(1);
    act(() => utterances[0].onend?.());
    expect(utterances.at(-1)?.text).toBe(chunks[1]);
    expect(screen.getByText(`SPEAKING · 2/${chunks.length}`)).toBeVisible();
    view.rerender(
      <VoiceReply
        text="A different answer."
        speaker="Guide"
        contextKey="guide"
      />,
    );
    expect(screen.getByRole("button", { name: "Listen" })).toBeEnabled();
    expect(synth.cancel).toHaveBeenCalled();
  });
});
describe("speech text boundaries", () => {
  it("preserves long and multilingual speech without splitting surrogate pairs", () => {
    const text = `A meaningful phrase. ${"😀".repeat(200)} 最后一句。`;
    const chunks = speechChunks(text);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.some((chunk) => /[\uD800-\uDBFF]$/.test(chunk))).toBe(false);
    expect(chunks.join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
  });
  it("does not exceed draft limits or replace an existing typed question", () => {
    expect(appendVoiceDraft("Typed question", "new words", 100).value).toBe(
      "Typed question new words",
    );
    expect(appendVoiceDraft("1234", "😀", 6)).toEqual({
      value: "1234 ",
      truncated: true,
    });
    expect(appendVoiceDraft("typed", "", 6).value).toBe("typed");
  });
});

describe("conversation voice integration", () => {
  it("keeps a first-person bubble open during speech and restores its dismissal timer afterward", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (_url, init) =>
          new Response(
            JSON.stringify(
              init?.method === "POST"
                ? {
                    reply: "A short educational answer.",
                    emotion: "speaking",
                    sourceIds: [],
                    mode: "demo",
                  }
                : { mode: "demo" },
            ),
            { headers: { "content-type": "application/json" } },
          ),
      ),
    );
    render(<ConversationExperience person={trumpConversation} />);
    fireEvent.click(
      screen.getByRole("button", { name: /What did America First mean/ }),
    );
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByRole("button", { name: "Dismiss reply" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Stop voice" }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(
      screen.queryByRole("button", { name: "Dismiss reply" }),
    ).not.toBeInTheDocument();
  });
  it("dictates into an artwork draft and uses the existing chat API only after Send", async () => {
    const request = vi.fn(
      async (_url, init) =>
        new Response(
          JSON.stringify(
            init?.method === "POST"
              ? {
                  reply: "The museum record describes this work.",
                  sourceIds: ["museum-record"],
                  mode: "demo",
                }
              : { mode: "demo" },
          ),
          { headers: { "content-type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", request);
    const work = artworks[0];
    render(<ArtworkConversation work={work} />);
    await act(async () => {});
    const { mic, recognition } = hold();
    act(() => result(recognition, "What should I look for?"));
    fireEvent.keyUp(mic, { key: " " });
    act(() => recognition.onend?.());
    expect(
      request.mock.calls.filter(([, init]) => init?.method === "POST"),
    ).toHaveLength(0);
    expect(
      screen.getByRole("textbox", { name: `Ask about ${work.title}` }),
    ).toHaveValue("What should I look for?");
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
    await act(async () => {});
    const post = request.mock.calls.find(
      ([, init]) => init?.method === "POST",
    )!;
    expect(JSON.parse(post[1].body)).toMatchObject({
      artworkSlug: work.slug,
      message: "What should I look for?",
    });
    expect(
      screen.getByRole("region", { name: "Voice controls for Gallery guide" }),
    ).toBeVisible();
  });
});
