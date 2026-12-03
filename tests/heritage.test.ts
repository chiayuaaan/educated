// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  canSaveHeritageDiscovery,
  emptyHeritageProgress,
  examineHeritagePart,
  heritagePhoneLink,
  readHeritageProgress,
  saveHeritageDiscovery,
} from "@/lib/heritage";

describe("heritage discovery", () => {
  it("requires all three distinct details and a correct answer before saving", () => {
    let progress = emptyHeritageProgress();
    progress = examineHeritagePart(progress, "ascent");
    progress = examineHeritagePart(progress, "ascent");
    expect(progress.examined).toEqual(["ascent"]);
    expect(saveHeritageDiscovery(progress, 1).savedAt).toBeNull();
    progress = examineHeritagePart(progress, "descent");
    progress = examineHeritagePart(progress, "gear");
    expect(canSaveHeritageDiscovery(progress)).toBe(false);
    progress.solved = true;
    expect(canSaveHeritageDiscovery(progress)).toBe(true);
    const saved = saveHeritageDiscovery(progress, 100);
    expect(saved.savedAt).toBe(100);
    expect(saveHeritageDiscovery(saved, 200).savedAt).toBe(100);
    expect(readHeritageProgress(JSON.stringify(saved))).toEqual(saved);
  });
  it("rejects damaged storage, unknown parts and impossible saved states", () => {
    for (const raw of [
      null,
      "{bad json",
      JSON.stringify({ version: 2 }),
      JSON.stringify({
        version: 1,
        examined: ["fake"],
        solved: true,
        savedAt: 1,
      }),
    ])
      expect(readHeritageProgress(raw)).toEqual(emptyHeritageProgress());
    expect(
      readHeritageProgress(
        JSON.stringify({
          version: 1,
          examined: ["ascent", "ascent", "gear"],
          solved: true,
          savedAt: 1,
        }),
      ),
    ).toEqual({
      version: 1,
      examined: ["ascent", "gear"],
      solved: true,
      savedAt: null,
    });
  });
  it("builds phone links for the HTTPS exhibit without leaking query or hash data", () => {
    expect(
      heritagePhoneLink(
        "https://educated.example/somewhere?session=secret#private",
      ),
    ).toBe("https://educated.example/heritage");
    for (const url of [
      "not a URL",
      "javascript:alert(1)",
      "http://example.com",
      "https://me:password@example.com",
      "http://localhost:3000",
      "https://localhost",
      "https://127.0.0.1",
      "https://192.168.0.2",
      "https://10.0.0.1",
      "https://172.16.4.2",
      "https://[::1]",
    ])
      expect(heritagePhoneLink(url)).toBeNull();
  });
  it("ships a genuine self-contained GLB at tabletop size and local decoding assets", () => {
    const model = readFileSync(
      new URL("../public/models/apollo-lunar-module.glb", import.meta.url),
    );
    expect(model.subarray(0, 4).toString()).toBe("glTF");
    expect(model.readUInt32LE(8)).toBe(model.length);
    const jsonLength = model.readUInt32LE(12);
    const json = JSON.parse(model.subarray(20, 20 + jsonLength).toString());
    const root = json.nodes[json.scenes[json.scene ?? 0].nodes[0]];
    expect(root.scale).toEqual([0.06, 0.06, 0.06]);
    expect(json.buffers.every((buffer: { uri?: string }) => !buffer.uri)).toBe(
      true,
    );
    expect(
      json.images.every(
        (image: { bufferView?: number }) =>
          typeof image.bufferView === "number",
      ),
    ).toBe(true);
    expect(
      readFileSync(
        new URL("../public/models/draco/draco_decoder.wasm", import.meta.url),
      ).subarray(0, 4),
    ).toEqual(Buffer.from([0, 97, 115, 109]));
  });
});
