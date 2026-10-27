import { describe, expect, it } from "vitest";
import { getPerson } from "@/content/people";
import { chatRequestSchema } from "@/lib/chat-schema";

describe("educational content", () => {
  it("loads the Marie Curie profile and its inspectable objects", () => {
    const person = getPerson("marie-curie");
    expect(person?.name).toBe("Marie Curie");
    expect(person?.objects).toHaveLength(3);
    expect(person?.sources.length).toBeGreaterThanOrEqual(2);
  });

  it("rejects oversized or unsupported chat requests", () => {
    expect(chatRequestSchema.safeParse({ personSlug: "unknown", message: "Hello", history: [] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ personSlug: "marie-curie", message: "x".repeat(601), history: [] }).success).toBe(false);
  });

  it("accepts a concise Marie Curie question", () => {
    expect(chatRequestSchema.safeParse({ personSlug: "marie-curie", message: "Why did pitchblende interest you?", history: [] }).success).toBe(true);
  });
});
