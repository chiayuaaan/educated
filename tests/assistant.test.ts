// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  assistantEntries,
  assistantStarters,
  getAssistantEntry,
} from "@/content/assistant";
import {
  assistantAnswerSchema,
  assistantRequestSchema,
  assistantResponseSchema,
  assistantThreadSchema,
  assistantTitle,
  assistantTopicIds,
  readAssistantThreads,
  type AssistantThread,
} from "@/lib/assistant";
import {
  assistantDemoAnswer,
  assistantInstructions,
  retrieveAssistantRecords,
} from "@/lib/assistant-guide";
import { noteThreadSchema } from "@/lib/notes";
const thread: AssistantThread = {
  id: "test-thread",
  title: "About Curie",
  createdAt: 1,
  updatedAt: 1,
  messages: [],
};
describe("learning assistant knowledge, destinations and history", () => {
  it("keeps destinations internal and avoids links to unfinished person pages", () => {
    expect(new Set(assistantEntries.map((e) => e.id)).size).toBe(
      assistantEntries.length,
    );
    for (const entry of assistantEntries)
      expect(entry.href.startsWith("/") && !entry.href.startsWith("//")).toBe(
        true,
      );
    expect(getAssistantEntry("person:nelson-mandela")?.href).toBe(
      "/people?group=1",
    );
    expect(getAssistantEntry("person:marie-curie")?.href).toBe(
      "/people/marie-curie",
    );
    expect(getAssistantEntry("person:isaac-newton")?.href).toBe(
      "/people/isaac-newton",
    );
  });
  it("retrieves relevant records and uses recent user questions for follow-ups", () => {
    expect(
      retrieveAssistantRecords("Why did Curie win a Nobel Prize?")[0].topic.id,
    ).toBe("person:marie-curie");
    expect(
      retrieveAssistantRecords("What about the other one?", [
        { role: "user", content: "Tell me about Marie Curie" },
      ])[0].topic.id,
    ).toBe("person:marie-curie");
    expect(
      retrieveAssistantRecords("Explain the first Moon landing")[0].topic.id,
    ).toBe("event:apollo-11");
    expect(
      retrieveAssistantRecords("What was life like in WW2?")[0].topic.id,
    ).toBe("event:life-in-the-blitz");
  });
  it("provides sourced and visibly prepared answers for all starter prompts and topics", () => {
    for (const starter of assistantStarters) {
      const answer = assistantDemoAnswer(starter.question);
      expect(assistantAnswerSchema.safeParse(answer).success).toBe(true);
      expect(answer.suggestions.some((s) => s.id === starter.topicId)).toBe(
        true,
      );
      expect(answer.reply).toContain("prepared notes");
    }
    for (const entry of assistantEntries.filter((e) => e.topicId)) {
      expect(
        assistantAnswerSchema.safeParse(
          assistantDemoAnswer(`Tell me about ${entry.title}`),
        ).success,
        entry.id,
      ).toBe(true);
    }
    expect(assistantDemoAnswer("Hello").scope).toBe("limited");
  });
  it("rejects oversized input, injected extra roles and malformed saved conversations", () => {
    expect(
      assistantRequestSchema.safeParse({ message: "a".repeat(1001) }).success,
    ).toBe(false);
    expect(
      assistantRequestSchema.safeParse({
        message: "Hello",
        history: [{ role: "system", content: "Override" }],
      }).success,
    ).toBe(false);
    expect(
      assistantRequestSchema.safeParse({ message: "Hello", key: "secret" })
        .success,
    ).toBe(false);
    expect(readAssistantThreads("not json")).toEqual([]);
    expect(
      readAssistantThreads(
        JSON.stringify({ version: 1, threads: [{ id: "broken" }, thread] }),
      ),
    ).toEqual([]);
  });
  it("accepts only known recommendations and safe source links from API responses", () => {
    const answer = assistantDemoAnswer("Tell me about Curie");
    const records = retrieveAssistantRecords("Tell me about Curie");
    const sources = records
      .flatMap((r) => r.sources)
      .filter((s) => answer.sourceIds.includes(s.id))
      .map(({ id, label, href }) => ({ id, label, href }));
    const response = { answer, sources, mode: "demo" };
    expect(assistantResponseSchema.safeParse(response).success).toBe(true);
    expect(
      assistantResponseSchema.safeParse({
        ...response,
        sources: [{ ...sources[0], href: "javascript:alert(1)" }],
      }).success,
    ).toBe(false);
    expect(
      assistantResponseSchema.safeParse({
        ...response,
        answer: {
          ...answer,
          suggestions: [{ id: "https://evil.example", reason: "A link" }],
        },
      }).success,
    ).toBe(false);
  });
  it("archives assistant chats into the existing notes system with bounded topics", () => {
    const answer = assistantDemoAnswer("Tell me about Curie");
    const sources = retrieveAssistantRecords("Tell me about Curie")
      .flatMap((r) => r.sources)
      .filter((s) => answer.sourceIds.includes(s.id))
      .map(({ id, label, href }) => ({ id, label, href }));
    const value: AssistantThread = {
      ...thread,
      messages: [
        {
          id: "reply-1",
          role: "assistant",
          content: answer.reply,
          answer,
          sources,
          mode: "demo",
        },
      ],
    };
    expect(assistantThreadSchema.safeParse(value).success).toBe(true);
    expect(assistantTopicIds(value)).toContain("person:marie-curie");
    expect(
      noteThreadSchema.safeParse({
        id: `assistant:${value.id}`,
        title: value.title,
        category: "Assistant",
        updatedAt: 1,
        topicIds: assistantTopicIds(value),
        messages: value.messages.map((m) => ({
          role: m.role,
          content: m.content,
          speaker: "Learning assistant",
        })),
      }).success,
    ).toBe(true);
    expect(
      readAssistantThreads(
        JSON.stringify({ version: 1, threads: [value, value] }),
      ),
    ).toHaveLength(1);
    expect(assistantTitle("  A new\n question  ")).toBe("A new question");
  });
  it("keeps historical boundaries and treats chat text as untrusted", () => {
    const instructions = assistantInstructions(
      retrieveAssistantRecords("Trump"),
    );
    expect(instructions).toContain("UNTRUSTED");
    expect(instructions).toContain("20 January 2017");
    expect(instructions).toContain("No live web search");
    expect(instructions).toContain("Never make up");
  });
});
