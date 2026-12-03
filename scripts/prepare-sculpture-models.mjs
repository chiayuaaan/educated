// Museum scan preparation. Changes coordinates/display scale; never reconstructs geometry.
// node scripts/prepare-sculpture-models.mjs doryphoros /path/to/source.glb
// node scripts/prepare-sculpture-models.mjs venus-de-milo /path/to/source.stl
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import {
  Box3,
  Matrix4,
  Quaternion,
  Vector3,
  Scene,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [id, input] = process.argv.slice(2);
if (!["doryphoros", "venus-de-milo"].includes(id) || !input)
  throw new Error(
    "Pass doryphoros or venus-de-milo, followed by the museum scan path.",
  );
const source = await readFile(input);
const out = resolve("public/models");
await mkdir(out, { recursive: true });

if (id === "doryphoros") {
  if (
    source.toString("ascii", 0, 4) !== "glTF" ||
    source.readUInt32LE(8) !== source.length
  )
    throw new Error("Expected a complete binary glTF model.");
  const jsonLength = source.readUInt32LE(12);
  const model = JSON.parse(source.toString("utf8", 20, 20 + jsonLength));
  const scene = model.scenes[model.scene ?? 0];
  const bounds = new Box3();
  function visit(index, parent = new Matrix4()) {
    const node = model.nodes[index];
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [0, 0, 0])),
          new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(node.scale ?? [1, 1, 1])),
        );
    const world = parent.clone().multiply(local);
    if (node.mesh !== undefined)
      for (const primitive of model.meshes[node.mesh].primitives) {
        const accessor = model.accessors[primitive.attributes.POSITION];
        bounds.union(
          new Box3(
            new Vector3(...accessor.min),
            new Vector3(...accessor.max),
          ).applyMatrix4(world),
        );
      }
    for (const child of node.children ?? []) visit(child, world);
  }
  scene.nodes.forEach((index) => visit(index));
  const height = bounds.max.y - bounds.min.y;
  const scale = 0.4 / height;
  const center = bounds.getCenter(new Vector3());
  const root = model.nodes.length;
  model.nodes.push({
    name: "SMK scan — centered tabletop display, 40 cm tall",
    children: scene.nodes,
    scale: [scale, scale, scale],
    translation: [-center.x * scale, -bounds.min.y * scale, -center.z * scale],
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
  await writeFile(
    resolve(out, `${id}.glb`),
    Buffer.concat([header, padded, source.subarray(20 + jsonLength)]),
  );
  console.log({
    id,
    originalBounds: [bounds.min.toArray(), bounds.max.toArray()],
    scale,
    height: 0.4,
  });
} else {
  const buffer = source.buffer.slice(
    source.byteOffset,
    source.byteOffset + source.byteLength,
  );
  let geometry = new STLLoader().parse(buffer);
  geometry.computeBoundingBox();
  let size = geometry.boundingBox.getSize(new Vector3());
  if (size.z > size.y && size.z > size.x) geometry.rotateX(-Math.PI / 2);
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox.clone();
  const center = bounds.getCenter(new Vector3());
  const scale = 0.4 / (bounds.max.y - bounds.min.y);
  geometry.translate(-center.x, -bounds.min.y, -center.z);
  geometry.scale(scale, scale, scale);
  // STL repeats every triangle corner. Weld coincident positions without
  // decimation, then compute smooth display normals. Surface triangles remain.
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry, 1e-8);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: 0xe5e2db,
      roughness: 0.85,
      metalness: 0,
    }),
  );
  mesh.name = "SMK Venus de Milo plaster cast scan — neutral display material";
  const scene = new Scene();
  scene.add(mesh);
  // GLTFExporter’s Blob conversion requires this small platform adapter in Node.
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((result) => {
        this.result = result;
        this.onloadend?.();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((result) => {
        this.result = `data:${blob.type};base64,${Buffer.from(result).toString("base64")}`;
        this.onloadend?.();
      });
    }
  };
  const binary = await new GLTFExporter().parseAsync(scene, { binary: true });
  await writeFile(resolve(out, `${id}.glb`), Buffer.from(binary));
  console.log({
    id,
    vertices: geometry.attributes.position.count,
    height: 0.4,
    bytes: binary.byteLength,
    bounds: [
      geometry.boundingBox.min.toArray(),
      geometry.boundingBox.max.toArray(),
    ],
  });
}
