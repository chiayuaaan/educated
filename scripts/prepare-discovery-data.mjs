// One-time local preparation from Natural Earth's public-domain country data.
// Download the 110m and 50m source GeoJSON files to the two /tmp paths first.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const coarse = JSON.parse(
  await readFile("/private/tmp/educated-natural-earth.json", "utf8"),
);
const fine = JSON.parse(
  await readFile("/private/tmp/educated-natural-earth-50m.json", "utf8"),
);
const known = new Set(coarse.features.map((f) => f.properties.ADM0_A3));
const features = [
  ...coarse.features,
  ...fine.features.filter((f) => !known.has(f.properties.ADM0_A3)),
].map((f) => ({
  type: "Feature",
  properties: {
    id: f.properties.ADM0_A3,
    name: f.properties.NAME_EN || f.properties.NAME_LONG,
    continent:
      f.properties.CONTINENT === "Seven seas (open ocean)"
        ? f.properties.REGION_UN === "Asia"
          ? "Asia"
          : f.properties.REGION_UN === "Americas"
            ? "South America"
            : f.properties.ADM0_A3 === "HMD"
              ? "Oceania"
              : "Africa"
        : f.properties.CONTINENT,
    center: [f.properties.LABEL_X, f.properties.LABEL_Y],
  },
  geometry: JSON.parse(JSON.stringify(f.geometry), (_, v) =>
    typeof v === "number" ? Math.round(v * 1000) / 1000 : v,
  ),
}));
await mkdir("public/maps", { recursive: true });
await mkdir("public/history", { recursive: true });
await writeFile(
  "public/maps/world.json",
  JSON.stringify({ type: "FeatureCollection", features }),
);
await writeFile(
  "content/countries.json",
  JSON.stringify(
    features
      .filter((f) => f.properties.continent !== "Antarctica")
      .map((f) => f.properties)
      .sort((a, b) => a.name.localeCompare(b.name)),
    null,
    2,
  ) + "\n",
);
for (const [name, source] of [
  ["apollo-11", "apollo"],
  ["gutenberg-bible", "gutenberg"],
  ["first-flight", "wright"],
  ["mandela", "mandela-photo"],
  ["machu-picchu", "machu-photo"],
]) {
  try {
    await sharp(`/private/tmp/educated-${source}.jpg`)
      .rotate()
      .resize({ width: 1500, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toFile(`public/history/${name}.webp`);
  } catch (error) {
    if (error.message.includes("missing")) continue;
    throw error;
  }
}
console.log(
  `Prepared ${features.length} country/territory shapes and available historical images.`,
);
