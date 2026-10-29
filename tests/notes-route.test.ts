// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { createResponse } = vi.hoisted(() => ({ createResponse: vi.fn() }));
vi.mock("openai", () => {
  class APIError extends Error {
    status = 500;
  }
  class OpenAI {
    static APIError = APIError;
    responses = { create: createResponse };
  }
  return { default: OpenAI };
});
import { GET, POST } from "@/app/api/notes/route";
import { preparedNoteContent } from "@/lib/notes-grounding";
import type { NotesRequest } from "@/lib/notes";
let number = 0;
const body: NotesRequest = {
  topicIds: ["person:donald-trump"],
  conversations: [
    {
      title: "Donald Trump",
      topicIds: ["person:donald-trump"],
      messages: [
        { role: "user", speaker: "You", content: "What were your priorities?" },
      ],
    },
  ],
  focus: "Key ideas",
  format: "slides",
};
function req(value: unknown = body, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost:3000/api/notes", {
    method: "POST",
    headers: {
      origin: "http://localhost:3000",
      "content-type": "application/json",
      "x-forwarded-for": `notes-${++number}`,
      ...headers,
    },
    body: typeof value === "string" ? value : JSON.stringify(value),
  });
}
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
  createResponse.mockReset();
});
afterEach(() => vi.unstubAllEnvs());
describe("notes generator API", () => {
  it("clearly labels a sourced prepared preview without an API key", async () => {
    expect(await (await GET()).json()).toEqual({ mode: "demo" });
    const response = await POST(req());
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.mode).toBe("demo");
    expect(result.sources[0].href).toContain("archives.gov");
    expect(createResponse).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("rejects other origins, malformed JSON, oversized messages and unknown topics", async () => {
    expect(
      (await POST(req(body, { origin: "https://other.example" }))).status,
    ).toBe(403);
    expect((await POST(req("{"))).status).toBe(400);
    expect(
      (await POST(req({ ...body, topicIds: ["person:no-one"] }))).status,
    ).toBe(400);
    expect(
      (await POST(req({ ...body, focus: "x".repeat(100_001) }))).status,
    ).toBe(413);
    expect((await POST(req(body, { "content-length": "100001" }))).status).toBe(
      413,
    );
  });
  it("uses structured output and treats selected transcripts as untrusted input", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key-not-real");
    createResponse.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify(preparedNoteContent(body)),
    });
    const response = await POST(req());
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.mode).toBe("live");
    const options = createResponse.mock.calls[0][0];
    expect(options.store).toBe(false);
    expect(options.text.format.strict).toBe(true);
    expect(options.instructions).toContain("UNTRUSTED");
    expect(options.instructions).toContain("20 January 2017");
    expect(options.input[0].content).toContain("What were your priorities?");
    expect(JSON.stringify(result)).not.toContain("test-key-not-real");
  });
  it("rejects invented citations, refusals, incomplete and malformed model output", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key-not-real");
    const invalid = preparedNoteContent(body);
    invalid.slides[0].sourceIds = ["invented-source"];
    for (const output of [
      { status: "completed", output_text: JSON.stringify(invalid) },
      { status: "incomplete", output_text: "{}" },
      { status: "completed", output_text: "{}" },
      { status: "completed", output_text: "" },
    ]) {
      createResponse.mockResolvedValue(output);
      expect((await POST(req())).status).toBe(502);
    }
  });
  it("never silently substitutes a demo for a failed live response", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key-not-real");
    createResponse.mockRejectedValue(new Error("secret upstream details"));
    const response = await POST(req());
    const result = await response.json();
    expect(response.status).toBe(502);
    expect(result.content).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("secret upstream");
  });
  it("limits repeated generation requests", async () => {
    const headers = { "x-forwarded-for": "notes-fixed-limit-test" };
    for (let i = 0; i < 6; i++)
      expect((await POST(req(body, headers))).status).toBe(200);
    expect((await POST(req(body, headers))).status).toBe(429);
  });
});
