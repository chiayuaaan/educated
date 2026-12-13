// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createResponse } = vi.hoisted(() => ({ createResponse: vi.fn() }));
vi.mock("openai", () => {
  class APIError extends Error {
    status = 500;
  }
  class OpenAI {
    static APIError = APIError;
    static APIConnectionTimeoutError = class extends Error {};
    responses = { create: createResponse };
  }
  return { default: OpenAI };
});
import { GET, POST } from "@/app/api/chat/route";

let requestNumber = 0;
function request(body: unknown, origin = "http://localhost:3000") {
  return new NextRequest("http://localhost:3000/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: origin,
      "x-forwarded-for": `test-${++requestNumber}`,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
  createResponse.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("server-side persona chat", () => {
  it("does not label an answer documented when no allowed evidence survives validation", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    createResponse.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({
        reply: "A fixture claim.",
        emotion: "neutral",
        sourceIds: ["invented"],
        answerType: "documented",
      }),
    });
    const result = await POST(
      request({
        personSlug: "donald-trump",
        message: "What were your priorities?",
      }),
    );
    expect((await result.json()).answerType).toBe("limited");
  });
  it("reports demo mode without leaking configuration", async () => {
    expect(await (await GET()).json()).toEqual({ mode: "demo" });
  });

  it("returns the selected person's demo and makes no paid call without a key", async () => {
    const result = await POST(
      request({
        personSlug: "donald-trump",
        message: "What did America First mean?",
      }),
    );
    const body = await result.json();
    expect(body.mode).toBe("demo");
    expect(body.sourceIds).toEqual(["inaugural-2017"]);
    expect(body.reply).not.toContain("Curie");
    expect(createResponse).not.toHaveBeenCalled();
  });

  it("rejects unsupported personas and cross-origin requests", async () => {
    expect(
      (await POST(request({ personSlug: "unknown", message: "Hello" }))).status,
    ).toBe(400);
    expect(
      (
        await POST(
          request(
            { personSlug: "donald-trump", message: "Hello" },
            "https://other.example",
          ),
        )
      ).status,
    ).toBe(403);
  });

  it("uses structured replies, a server persona and separate roles for live conversations", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    createResponse.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({
        reply: "This is a fixture.",
        emotion: "thinking",
        sourceIds: ["inaugural-2017", "invented-source"],
      }),
    });
    const result = await POST(
      request({
        personSlug: "donald-trump",
        message: "What were your priorities?",
        history: [{ role: "user", content: "Hello" }],
      }),
    );
    expect(await result.json()).toEqual({
      reply: "This is a fixture.",
      emotion: "thinking",
      sourceIds: ["inaugural-2017"],
      mode: "live",
    });
    const options = createResponse.mock.calls[0][0];
    expect(options.instructions).toContain("Donald Trump");
    expect(options.store).toBe(false);
    expect(options.text.format.strict).toBe(true);
    expect(options.input).toEqual([
      { role: "user", content: "Hello" },
      { role: "user", content: "What were your priorities?" },
    ]);
  });

  it("shows a failure, not a demo disguised as a live answer, on API failure", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    createResponse.mockRejectedValue(new Error("upstream failed"));
    const result = await POST(
      request({ personSlug: "donald-trump", message: "Hello" }),
    );
    expect(result.status).toBe(502);
    expect((await result.json()).reply).toBeUndefined();
  });

  it("rejects malformed model output before passing it to the browser", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    createResponse.mockResolvedValue({
      status: "completed",
      output_text: '{"emotion":"unknown"}',
    });
    expect(
      (await POST(request({ personSlug: "donald-trump", message: "Hello" })))
        .status,
    ).toBe(502);
  });
});

describe("artwork guide", () => {
  it("answers from the selected artwork record in demo mode", async () => {
    const result = await POST(
      request({
        artworkSlug: "the-great-wave",
        message: "What is its history?",
      }),
    );
    const body = await result.json();
    expect(body.mode).toBe("demo");
    expect(body.reply).toContain("Hokusai");
    expect(body.sourceIds).toEqual(["museum-record"]);
    expect(createResponse).not.toHaveBeenCalled();
  });

  it("rejects an unknown artwork and ambiguous person/artwork requests", async () => {
    expect(
      (await POST(request({ artworkSlug: "invented", message: "Hello" })))
        .status,
    ).toBe(400);
    expect(
      (
        await POST(
          request({
            artworkSlug: "the-bedroom",
            personSlug: "donald-trump",
            message: "Hello",
          }),
        )
      ).status,
    ).toBe(400);
  });

  it("uses a museum guide, not a person impersonation, for live questions", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    createResponse.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({
        reply: "The bronze pose makes concentration physical.",
        emotion: "neutral",
        sourceIds: ["museum-record", "invented-source"],
      }),
    });
    const response = await POST(
      request({ artworkSlug: "the-thinker", message: "What could it mean?" }),
    );
    expect((await response.json()).sourceIds).toEqual(["museum-record"]);
    const options = createResponse.mock.calls[0][0];
    expect(options.instructions).toContain(
      "not the artist or the artwork speaking",
    );
    expect(options.instructions).toContain("Auguste Rodin");
    expect(options.instructions).not.toContain("Donald Trump");
    expect(options.store).toBe(false);
  });
});

describe("conversation diagnostics", () => {
  it.each([
    [
      {
        status: "incomplete",
        incomplete_details: { reason: "max_output_tokens" },
      },
      "length limit",
    ],
    [{ status: "completed", output_text: "bad JSON" }, "unreadable"],
    [{ status: "completed", output_text: "{}" }, "expected format"],
    [
      {
        status: "completed",
        output: [{ type: "message", content: [{ type: "refusal" }] }],
      },
      "declined",
    ],
  ] as const)("distinguishes %s failures", async (response, expected) => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    vi.stubEnv("OPENAI_MODEL", " gpt-5.4-mini\n");
    createResponse.mockResolvedValue(response);
    const result = await POST(
      request({ personSlug: "donald-trump", message: "Hello" }),
    );
    expect((await result.json()).error).toContain(expected);
    expect(createResponse.mock.calls[0][0].model).toBe("gpt-5.4-mini");
  });
});
