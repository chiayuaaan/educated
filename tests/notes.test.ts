// @vitest-environment node
import { describe, expect, it } from "vitest";
import { noteTopics } from "@/content/notes";
import {
  getNoteRecord,
  notesInstructions,
  preparedNoteContent,
} from "@/lib/notes-grounding";
import {
  emptyNotesLibrary,
  noteContentSchema,
  noteDeckSchema,
  notesRequestSchema,
  readNotesLibrary,
  type NoteDeck,
  type NotesRequest,
} from "@/lib/notes";
import { escapeNoteHtml, noteFilename, notesHtml } from "@/lib/notes-export";
const request: NotesRequest = {
  topicIds: ["artwork:the-great-wave"],
  conversations: [],
  focus: "",
  format: "slides",
};
function deck(): NoteDeck {
  return {
    ...preparedNoteContent(request),
    id: "test-deck",
    topicIds: request.topicIds,
    sources: getNoteRecord(request.topicIds[0]).sources.map(
      ({ id, label, href }) => ({ id, label, href }),
    ),
    mode: "demo",
    format: "slides",
    focus: "",
    conversationTitles: [],
    createdAt: 123,
    edited: false,
  };
}
describe("learning notes records, validation and exports", () => {
  it("provides bounded, sourced prepared notes for every available topic", () => {
    for (const topic of noteTopics) {
      const record = getNoteRecord(topic.id);
      expect(record.sources.length).toBeGreaterThan(0);
      const content = preparedNoteContent({ ...request, topicIds: [topic.id] });
      expect(
        noteContentSchema.safeParse(content).success,
        `${topic.id}: ${JSON.stringify(noteContentSchema.safeParse(content))}`,
      ).toBe(true);
      expect(
        content.slides.every((s) =>
          s.sourceIds.every((id) =>
            record.sources.some((source) => source.id === id),
          ),
        ),
      ).toBe(true);
    }
  });
  it("validates a four-person discussion without treating a simulation as testimony", () => {
    const req: NotesRequest = {
      ...request,
      topicIds: [
        "person:marie-curie",
        "person:albert-einstein",
        "person:nelson-mandela",
        "person:adolf-hitler",
      ],
      conversations: [
        {
          title: "Learning from mistakes",
          topicIds: [
            "person:marie-curie",
            "person:albert-einstein",
            "person:nelson-mandela",
            "person:adolf-hitler",
          ],
          messages: [
            { role: "user", speaker: "You", content: "How can we learn?" },
          ],
        },
      ],
    };
    expect(notesRequestSchema.safeParse(req).success).toBe(true);
    expect(noteContentSchema.safeParse(preparedNoteContent(req)).success).toBe(
      true,
    );
    expect(notesInstructions(req)).toContain("UNTRUSTED");
    expect(notesInstructions(req)).toContain("Never glorify");
    expect(
      preparedNoteContent(req).slides.find((s) => s.layout === "conversation")
        ?.blocks[0].text,
    ).toBe("How can we learn?");
  });
  it("rejects invented topics, mixed conversations, excessive input and duplicate topics", () => {
    expect(
      notesRequestSchema.safeParse({
        ...request,
        topicIds: ["person:invented"],
      }).success,
    ).toBe(false);
    expect(
      notesRequestSchema.safeParse({
        ...request,
        topicIds: [...request.topicIds, ...request.topicIds],
      }).success,
    ).toBe(false);
    expect(
      notesRequestSchema.safeParse({ ...request, focus: "a".repeat(601) })
        .success,
    ).toBe(false);
    expect(
      notesRequestSchema.safeParse({
        ...request,
        conversations: [
          {
            title: "Other",
            topicIds: ["person:marie-curie"],
            messages: [{ role: "user", speaker: "You", content: "Hello" }],
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("recovers a damaged library while preserving valid saved notes", () => {
    expect(readNotesLibrary("broken")).toEqual(emptyNotesLibrary());
    const saved = deck();
    const restored = readNotesLibrary(
      JSON.stringify({
        version: 1,
        remember: false,
        threads: [{ id: "bad" }],
        decks: [saved, { id: "bad" }],
      }),
    );
    expect(restored.decks).toEqual([saved]);
    expect(restored.threads).toEqual([]);
    expect(restored.remember).toBe(false);
    expect(readNotesLibrary(JSON.stringify({ version: 10 })).decks).toEqual([]);
  });
  it("rejects unsafe links and unsupported citations in saved decks", () => {
    expect(noteDeckSchema.safeParse(deck()).success).toBe(true);
    const unsafe = deck();
    unsafe.sources[0].href = "javascript:alert(1)";
    expect(noteDeckSchema.safeParse(unsafe).success).toBe(false);
    const uncited = deck();
    uncited.slides[0].sourceIds = ["invented"];
    expect(noteDeckSchema.safeParse(uncited).success).toBe(false);
  });
  it("exports visual HTML, answers and real sources without executing note content", () => {
    const value = deck();
    value.title = '<img src=x onerror="alert(1)">';
    value.slides[0].blocks[0].text = "</style><script>alert(1)</script>";
    const html = notesHtml(value);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("@media print");
    expect(html).toContain("Sources & context");
    expect(html).toContain(value.sources[0].href);
    expect(html).toContain("Prepared topic notes");
    expect(
      notesHtml(deck(), "data:image/svg+xml,<svg onload=alert(1)>"),
    ).not.toContain("onload");
    expect(escapeNoteHtml("<>&\"'")).toBe("&lt;&gt;&amp;&quot;&#39;");
    expect(noteFilename("../../My notes 😀")).toBe("My-notes");
  });
});
