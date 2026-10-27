// Museum open-access photographs only. No generated or redrawn artwork.
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const root = fileURLToPath(new URL("../", import.meta.url));
const works = [
  { slug: "the-bedroom", museum: "aic", id: 28560 },
  { slug: "the-thinker", museum: "met", id: 191811 },
  { slug: "the-great-wave", museum: "aic", id: 24645 },
  { slug: "water-lilies", museum: "aic", id: 16568 },
  { slug: "paris-street-rainy-day", museum: "aic", id: 20684 },
  { slug: "little-dancer", museum: "met", id: 196439 },
  { slug: "la-grande-jatte", museum: "aic", id: 27992 },
  { slug: "two-sisters", museum: "aic", id: 14655 },
];
async function get(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(45_000),
    headers: { "User-Agent": "Mozilla/5.0", "Referer": url.includes("artic.edu") ? "https://www.artic.edu/" : "https://www.metmuseum.org/" },
  });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response;
}
await mkdir(`${root}public/artworks`, { recursive: true });
const assets = await Promise.all(works.map(async ({slug, museum, id}) => {
  const api = museum === "aic"
    ? `https://api.artic.edu/api/v1/artworks/${id}?fields=id,title,artist_title,date_display,medium_display,image_id,is_public_domain,thumbnail`
    : `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`;
  const record = await (await get(api)).json();
  const data = record.data || record;
  if (!(data.is_public_domain ?? data.isPublicDomain)) throw new Error(`Not an open-access image: ${slug}`);
  const original = museum === "aic"
    ? `${record.config.iiif_url}/${data.image_id}/full/843,/0/default.jpg`
    : data.primaryImage;
  const buffer = Buffer.from(await (await get(original)).arrayBuffer());
  const { data: encoded, info } = await sharp(buffer).rotate().resize({width:1600,height:1800,fit:"inside",withoutEnlargement:true}).webp({quality:90}).toBuffer({resolveWithObject:true});
  await writeFile(`${root}public/artworks/${slug}.webp`, encoded);
  console.log(`${slug}: ${info.width}×${info.height}, ${Math.round(encoded.length/1024)} KB`);
  return {
    slug, museum, objectId: id,
    museumTitle: data.title,
    artist: data.artist_title || data.artistDisplayName,
    date: data.date_display || data.objectDate,
    medium: data.medium_display || data.medium,
    image: `/artworks/${slug}.webp`, width: info.width, height: info.height,
    source: museum === "aic" ? `https://www.artic.edu/artworks/${id}` : data.objectURL,
    originalImage: original,
    credit: museum === "aic" ? "Art Institute of Chicago · CC0" : "The Metropolitan Museum of Art · Open Access",
    rights: "Public domain / CC0",
  };
}));
await writeFile(`${root}content/artwork-assets.json`, `${JSON.stringify(assets,null,2)}\n`);
