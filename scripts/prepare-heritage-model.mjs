// Reproduce the display transform without changing the original mesh or textures.
// Usage: node scripts/prepare-heritage-model.mjs /absolute/path/to/NASA-model.glb
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const input = process.argv[2];
if (!input)
  throw new Error("Pass the downloaded NASA Apollo Lunar Module.glb path.");
const source = await readFile(input);
if (source.toString("ascii", 0, 4) !== "glTF" || source.readUInt32LE(4) !== 2)
  throw new Error("Expected a glTF 2 binary.");
const jsonLength = source.readUInt32LE(12);
const model = JSON.parse(source.toString("utf8", 20, 20 + jsonLength));
const scale = 0.06;
const scene = model.scenes[model.scene ?? 0];
const root = model.nodes.length;
model.nodes.push({
  name: "Educated tabletop display (6% of source model units)",
  children: scene.nodes,
  scale: [scale, scale, scale],
  translation: [0, -0.10263100266456604 * scale, 0],
});
scene.nodes = [root];
const encoded = Buffer.from(JSON.stringify(model));
const padded = Buffer.alloc(Math.ceil(encoded.length / 4) * 4, 0x20);
encoded.copy(padded);
const header = Buffer.alloc(20);
header.write("glTF", 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + padded.length + source.length - 20 - jsonLength, 8);
header.writeUInt32LE(padded.length, 12);
header.writeUInt32LE(0x4e4f534a, 16);
const directory = resolve("public/models");
await mkdir(directory, { recursive: true });
await writeFile(
  resolve(directory, "apollo-lunar-module.glb"),
  Buffer.concat([header, padded, source.subarray(20 + jsonLength)]),
);
console.log(
  "Prepared the NASA model: 0.386 m wide; original geometry and textures retained.",
);
