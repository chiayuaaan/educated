// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { responses, moderations } = vi.hoisted(() => ({
  responses: vi.fn(),
  moderations: vi.fn(),
}));
vi.mock("openai", () => ({
  default: class {
    static APIError = class extends Error {};
    static APIConnectionTimeoutError = class extends Error {};
    responses = { create: responses };
    moderations = { create: moderations };
  },
}));
import { GET, POST } from "@/app/api/discussion/route";
let counter = 0;
const config = {
  version: 1,
  members: ["marie-curie", "albert-einstein"],
  topicId: "ideas",
  topic: "How do great ideas begin?",
  action: "reply",
  history: [],
};
function request(
  body: unknown,
  origin = "http://localhost:3000",
  id = `roundtable-test-${++counter}`,
) {
  return new NextRequest("http://localhost:3000/api/discussion", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      "x-forwarded-for": id,
    },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
  responses.mockReset();
  moderations.mockReset();
  moderations.mockResolvedValue({ results: [{ flagged: false }] });
});
afterEach(() => vi.unstubAllEnvs());
describe("roundtable endpoint", () => {
  it("reports only mode and makes no paid call in prepared mode", async () => {
    expect(await (await GET()).json()).toEqual({ mode: "demo" });
    const response = await POST(request(config));
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(config.members).toContain(data.speaker);
    expect(data.mode).toBe("demo");
    expect(data.sourceIds).toEqual([data.speaker]);
    expect(responses).not.toHaveBeenCalled();
    expect(moderations).not.toHaveBeenCalled();
  });
  it("checks members, origin, history membership, sensitive input and custom scope", async () => {
    expect((await POST(request(config, "https://other.example"))).status).toBe(
      403,
    );
    expect(
      (await POST(request({ ...config, members: ["marie-curie"] }))).status,
    ).toBe(400);
    expect(
      (
        await POST(
          request({ ...config, history: [{ speaker: "rumi", content: "Hi" }] }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await POST(request({ ...config, message: "Who should I vote for?" })))
        .status,
    ).toBe(422);
    expect(
      (
        await POST(
          request({
            ...config,
            action: "prepare",
            topicId: "custom",
            topic: "Who won the game last night?",
          }),
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await POST(
          request({
            ...config,
            action: "prepare",
            topicId: "custom",
            topic: "How do artists observe nature?",
          }),
        )
      ).status,
    ).toBe(200);
  });
  it("enforces semantic checks in addition to general moderation", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    responses.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({ allowed: false, scope: "out_of_scope" }),
    });
    const response = await POST(
      request({
        ...config,
        action: "prepare",
        topicId: "custom",
        topic: "An ambiguous unrelated question",
      }),
    );
    expect(response.status).toBe(422);
    expect(responses).toHaveBeenCalledTimes(1);
    expect(moderations).toHaveBeenCalledTimes(1);
  });
  it("uses bounded trusted records, strict output, moderation on both sides and selected sources", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    vi.stubEnv("OPENAI_MODEL", " gpt-6.1-terra\n");
    responses.mockImplementation(async (options) => {
      if (options.text.format.name === "roundtable_scope")
        return {
          status: "completed",
          output_text: JSON.stringify({ allowed: true, scope: "ideas" }),
        };
      const speaker =
        options.text.format.schema.properties.sourceIds.items.enum[0];
      return {
        status: "completed",
        output_text: JSON.stringify({
          allowed: true,
          reply: "Observe carefully, then ask a question that can be tested.",
          emotion: "thinking",
          sourceIds: [speaker, "invented"],
        }),
      };
    });
    const response = await POST(
      request({ ...config, message: "How can observation help?" }),
    );
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.mode).toBe("live");
    expect(data.sourceIds).toEqual([data.speaker]);
    expect(moderations).toHaveBeenCalledTimes(2);
    expect(responses).toHaveBeenCalledTimes(2);
    for (const [options] of responses.mock.calls) {
      expect(options.model).toBe("gpt-6.1-terra");
      expect(options.reasoning.effort).toBe("low");
      expect(options.store).toBe(false);
      expect(options.text.format.strict).toBe(true);
    }
    expect(responses.mock.calls[1][0].instructions).toContain(
      "UNTRUSTED dialogue",
    );
    expect(responses.mock.calls[1][0].input[0].role).toBe("user");
  });
  it("fails closed for unavailable checks, malformed answers or flagged output", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    moderations.mockResolvedValueOnce({ results: [] });
    expect((await POST(request(config))).status).toBe(503);
    expect(responses).not.toHaveBeenCalled();
    responses.mockResolvedValueOnce({
      status: "completed",
      output_text: '{"allowed":true}',
    });
    expect((await POST(request(config))).status).toBe(503);
    responses.mockResolvedValueOnce({
      status: "completed",
      output_text: JSON.stringify({
        allowed: true,
        reply: "Observe with care.",
        emotion: "thinking",
        sourceIds: [],
      }),
    });
    moderations
      .mockResolvedValueOnce({ results: [{ flagged: false }] })
      .mockResolvedValueOnce({ results: [{ flagged: true }] });
    const result = await POST(request(config));
    expect(result.status).toBe(422);
    expect((await result.json()).reply).toBeUndefined();
  });
  it("limits repeated requests without leaking user text", async () => {
    const id = `rate-table-${++counter}`;
    for (let i = 0; i < 12; i++)
      await POST(request({ ...config, action: "prepare" }, undefined, id));
    expect((await POST(request(config, undefined, id))).status).toBe(429);
  });
});

describe("discussion failure isolation", () => {
  it("defaults to the working chat model and identifies a rejected reply", async () => {
    vi.stubEnv("OPENAI_API_KEY", "fixture");
    vi.stubEnv("OPENAI_MODEL", " ");
    const { default: OpenAI } = await import("openai");
    responses.mockRejectedValueOnce(
      Object.assign(Object.create(OpenAI.APIError.prototype), {
        status: 404,
        message: "private",
      }),
    );
    const result = await POST(request(config));
    expect(responses.mock.calls[0][0].model).toBe("gpt-5.4-mini");
    const data = await result.json();
    expect(data.error).toContain("Speaker reply");
    expect(data.error).not.toContain("private");
    expect(data.reply).toBeUndefined();
  });
  it("stops when the topic check cannot complete", async () => {
    vi.stubEnv("OPENAI_API_KEY", "fixture");
    responses.mockResolvedValueOnce({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    });
    const result = await POST(
      request({ ...config, message: "How can observation help?" }),
    );
    expect((await result.json()).error).toContain("Topic check");
    expect(responses).toHaveBeenCalledTimes(1);
  });
  it("withholds the generated answer when output moderation fails", async () => {
    vi.stubEnv("OPENAI_API_KEY", "fixture");
    responses.mockResolvedValueOnce({
      status: "completed",
      output_text: JSON.stringify({
        allowed: true,
        reply: "Unverified reply",
        emotion: "neutral",
        sourceIds: [],
      }),
    });
    moderations
      .mockResolvedValueOnce({ results: [{ flagged: false }] })
      .mockResolvedValueOnce({ results: [{}] });
    const result = await POST(request(config));
    const data = await result.json();
    expect(data.error).toContain("Reply safety check");
    expect(data.reply).toBeUndefined();
  });
});
