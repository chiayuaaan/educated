// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  defaultHeritageExhibit,
  getHeritageExhibit,
  heritageExhibits,
} from "@/content/heritage";
import {
  canSaveHeritageDiscovery,
  emptyHeritageProgress,
  examineHeritagePart,
  heritagePhoneLink,
  heritageStorageKey,
  HERITAGE_KEY,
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
  it("separates sculpture progress while retaining the original Apollo save key", () => {
    expect(heritageStorageKey(defaultHeritageExhibit.id)).toBe(HERITAGE_KEY);
    const dory = getHeritageExhibit("doryphoros")!;
    const venus = getHeritageExhibit("venus-de-milo")!;
    expect(heritageStorageKey(dory.id)).not.toBe(heritageStorageKey(venus.id));
    let progress = emptyHeritageProgress();
    for (const part of dory.parts)
      progress = examineHeritagePart(progress, part.id, dory);
    progress.solved = true;
    progress = saveHeritageDiscovery(progress, 100, dory);
    expect(readHeritageProgress(JSON.stringify(progress), dory).savedAt).toBe(
      100,
    );
    expect(readHeritageProgress(JSON.stringify(progress), venus)).toEqual(
      emptyHeritageProgress(),
    );
    expect(canSaveHeritageDiscovery(progress, venus)).toBe(false);
    expect(
      examineHeritagePart(emptyHeritageProgress(), "ascent", venus).examined,
    ).toEqual([]);
  });
  it("links QR codes to the selected sculpture and rejects unknown destinations", () => {
    expect(
      heritagePhoneLink(
        "https://educated.example/?token=private",
        "venus-de-milo",
      ),
    ).toBe("https://educated.example/heritage/venus-de-milo");
    expect(
      heritagePhoneLink("https://educated.example", "../../elsewhere"),
    ).toBeNull();
  });
  it("registers two complete sculpture scans with bounded local 3D assets", () => {
    const sculptures = heritageExhibits.filter(
      (exhibit) => exhibit.category === "sculpture",
    );
    expect(sculptures.map((exhibit) => exhibit.id)).toEqual([
      "doryphoros",
      "venus-de-milo",
    ]);
    for (const exhibit of sculptures) {
      const model = readFileSync(
        new URL(`../public${exhibit.model}`, import.meta.url),
      );
      expect(model.readUInt32LE(8)).toBe(model.length);
      expect(model.length).toBeLessThan(8 * 1024 * 1024);
      const json = JSON.parse(
        model.subarray(20, 20 + model.readUInt32LE(12)).toString(),
      );
      expect(
        json.buffers.every((buffer: { uri?: string }) => !buffer.uri),
      ).toBe(true);
      expect(exhibit.parts).toHaveLength(3);
      expect(
        exhibit.investigation.choices.some(
          (choice) => choice.id === exhibit.investigation.correct,
        ),
      ).toBe(true);
      expect(exhibit.provenance.toLowerCase()).toContain("plaster cast");
      expect(exhibit.credit).toContain("Public domain");
    }
  });
});
