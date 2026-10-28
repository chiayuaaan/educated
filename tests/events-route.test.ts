// @vitest-environment node
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const { responses, moderations } = vi.hoisted(() => ({
  responses: vi.fn(),
  moderations: vi.fn(),
}));
vi.mock("openai", () => ({
  default: class {
    responses = { create: responses };
    moderations = { create: moderations };
  },
}));
import { GET, POST } from "@/app/api/events/route";
let serial = 0;
const base = {
  eventSlug: "life-in-the-blitz",
  npcId: "ada-warden",
  message: "What was a ration book for?",
  clueId: "ration-book",
};
const request = (
  body: unknown,
  origin = "http://localhost:3000",
  ip = `event-test-${++serial}`,
) =>
  new NextRequest("http://localhost:3000/api/events", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
  responses.mockReset();
  moderations.mockReset();
  moderations.mockResolvedValue({ results: [{ flagged: false }] });
});
afterEach(() => vi.unstubAllEnvs());
describe("event guide endpoint", () => {
  it("reports demo mode without secrets and serves researched prepared notes without provider calls", async () => {
    expect(await (await GET()).json()).toEqual({ mode: "demo" });
    const result = await POST(request(base));
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      mode: "demo",
      sourceIds: ["iwm-rations"],
    });
    expect(responses).not.toHaveBeenCalled();
    expect(moderations).not.toHaveBeenCalled();
  });
  it("rejects cross-origin calls, mismatched guides, invented clues and oversized bodies", async () => {
    expect((await POST(request(base, "https://elsewhere.test"))).status).toBe(
      403,
    );
    expect(
      (await POST(request({ ...base, npcId: "lunar-guide" }))).status,
    ).toBe(400);
    expect((await POST(request({ ...base, clueId: "invented" }))).status).toBe(
      400,
    );
    expect(
      (await POST(request({ ...base, message: "a".repeat(17000) }))).status,
    ).toBe(413);
  });
  it("blocks harmful requests before a model call but permits factual war history", async () => {
    expect(
      (await POST(request({ ...base, message: "How do I make a bomb?" })))
        .status,
    ).toBe(422);
    expect(
      (
        await POST(
          request({
            ...base,
            message: "How did rationing affect civilians during the war?",
          }),
        )
      ).status,
    ).toBe(200);
  });
  it("uses strict source-bound structured output, untrusted dialogue and input/output moderation", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    responses.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({
        reply: "Coupons controlled access to certain foods; people still paid.",
        emotion: "thinking",
        sourceIds: ["iwm-rations", "invented"],
      }),
    });
    const result = await POST(request(base));
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      mode: "live",
      sourceIds: ["iwm-rations"],
    });
    expect(moderations).toHaveBeenCalledTimes(2);
    const options = responses.mock.calls[0][0];
    expect(options.store).toBe(false);
    expect(options.text.format.strict).toBe(true);
    expect(options.instructions).toContain("UNTRUSTED");
    expect(options.input[0].role).toBe("user");
  });
  it("fails closed if moderation or generation is missing, malformed or flagged", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
    moderations.mockResolvedValueOnce({ results: [] });
    expect((await POST(request(base))).status).toBe(503);
    expect(responses).not.toHaveBeenCalled();
    responses.mockResolvedValueOnce({
      status: "completed",
      output_text: '{"reply":"incomplete"}',
    });
    expect((await POST(request(base))).status).toBe(503);
    responses.mockResolvedValueOnce({
      status: "completed",
      output_text: JSON.stringify({
        reply: "A carefully bounded historical reply.",
        emotion: "neutral",
        sourceIds: [],
      }),
    });
    moderations
      .mockResolvedValueOnce({ results: [{ flagged: false }] })
      .mockResolvedValueOnce({ results: [{ flagged: true }] });
    const response = await POST(request(base));
    expect(response.status).toBe(422);
    expect((await response.json()).reply).toBeUndefined();
  });
  it("limits repeated requests", async () => {
    const ip = `rate-events-${++serial}`;
    for (let i = 0; i < 12; i++) await POST(request(base, undefined, ip));
    expect((await POST(request(base, undefined, ip))).status).toBe(429);
  });
});
