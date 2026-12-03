export const VOICE_INTERRUPT = "educated:interrupt-voice";
export const voiceRates = [0.75, 1, 1.25, 1.5] as const;
export type VoiceRate = (typeof voiceRates)[number];

export function interruptVoice() {
  if (typeof document !== "undefined")
    document.dispatchEvent(new Event(VOICE_INTERRUPT));
}

/** Short utterances provide real sentence/chunk captions without invented timestamps. */
export function speechChunks(text: string, limit = 180): string[] {
  let remaining = text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const chunks: string[] = [];
  while (remaining) {
    const points = Array.from(remaining);
    if (points.length <= limit) {
      chunks.push(remaining);
      break;
    }
    const slice = points.slice(0, limit).join("");
    const ends = [...slice.matchAll(/[.!?。！？;；](?:\s|$)/gu)];
    const sentence = ends.at(-1);
    let cut =
      sentence && sentence.index! > slice.length * 0.35
        ? sentence.index! + 1
        : slice.lastIndexOf(" ");
    if (cut < slice.length * 0.35) cut = slice.length;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  return chunks;
}

export function appendVoiceDraft(
  draft: string,
  transcript: string,
  maxLength: number,
) {
  const spoken = transcript.replace(/\s+/g, " ").trim();
  if (!spoken) return { value: draft, truncated: false };
  const joined = `${draft}${draft && !/\s$/.test(draft) ? " " : ""}${spoken}`;
  let value = joined.slice(0, maxLength);
  // HTML maxlength counts UTF-16 units; do not cut an emoji/surrogate in half.
  if (/[\uD800-\uDBFF]$/.test(value)) value = value.slice(0, -1);
  return { value, truncated: joined.length > maxLength };
}

export type RecognitionResult = {
  isFinal: boolean;
  length: number;
  [index: number]: { transcript: string };
};
export type RecognitionEvent = {
  results: { length: number; [index: number]: RecognitionResult };
};
export type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
export type RecognitionConstructor = new () => BrowserRecognition;
export function browserRecognition(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return;
  const browser = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}
