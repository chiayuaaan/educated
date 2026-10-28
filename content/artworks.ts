import assets from "./artwork-assets.json";

type Editorial = {
  slug: string;
  title: string;
  kind: "Painting" | "Sculpture" | "Print";
  frame: "oak" | "gold" | "dark" | "none";
  period: string;
  summary: string;
  story: string;
  looking: string;
  interpretation: string;
  alt: string;
};

const editorial: Editorial[] = [
  {
    slug: "wheat-field-with-cypresses",
    title: "Wheat Field with Cypresses",
    kind: "Painting",
    frame: "gold",
    period: "Post-Impressionism",
    summary: "A wheat field, tall cypresses and a sky full of movement.",
    story:
      "Van Gogh painted this landscape in 1889 at Saint-Rémy. The Met’s canvas was made outdoors, and its thickly applied paint brings the summer landscape to life. Later that year he produced studio versions of the composition.",
    looking:
      "Follow the horizontal sweep of wheat, then the dark vertical cypresses. Compare the curved marks in the sky with the rough, raised paint in the field. Different directions of brushwork give each part its own rhythm.",
    interpretation:
      "The contrast between grounded trees and a moving sky can suggest energy, balance or restlessness. These are possible readings of the composition, not evidence of a single hidden message or of the artist’s private state of mind.",
    alt: "Van Gogh’s original 1889 oil painting of a golden wheat field, dark cypress trees and a blue sky with curling white clouds.",
  },
  {
    slug: "the-bedroom",
    title: "The Bedroom",
    kind: "Painting",
    frame: "oak",
    period: "Post-Impressionism",
    summary: "An ordinary room, made extraordinary by colour.",
    story:
      "This 1889 canvas is the second of Van Gogh’s three versions of his bedroom in the Yellow House at Arles. He made it after the first version of 1888. Although its strong colours and receding lines can feel restless, he intended the image to suggest rest.",
    looking:
      "Follow the floorboards toward the back wall, then compare the yellow bed with the blue walls. Thick, visible brushwork gives even the furniture a presence. Some colours have changed with time: the walls were originally described as pale lilac.",
    interpretation:
      "The contrast between a private, restful subject and the room’s energetic perspective invites different emotional readings. Calm and unease are interpretations to explore, rather than a single hidden message.",
    alt: "Van Gogh’s actual painting of a small bedroom with blue walls, yellow furniture and a red bedspread.",
  },
  {
    slug: "the-thinker",
    title: "The Thinker",
    kind: "Sculpture",
    frame: "none",
    period: "Modern sculpture",
    summary: "Thought becomes a physical act.",
    story:
      "Rodin modelled this figure around 1880 for The Gates of Hell, a monumental doorway inspired by Dante. The Met’s bronze was cast around 1910. The figure later circulated independently, and different casts and sizes exist.",
    looking:
      "Notice the weight of the head on the hand, the bent back and the compressed limbs. The rough bronze surface catches light differently across the body. The pose looks still, but the muscles remain active.",
    interpretation:
      "The tension between bodily strength and inward concentration is a useful way to read the sculpture. It can suggest the effort of thinking and creating; it does not identify a specific thought passing through the figure’s mind.",
    alt: "Museum photograph of Rodin’s bronze Thinker, seated with his chin resting on his hand.",
  },
  {
    slug: "the-great-wave",
    title: "The Great Wave",
    kind: "Print",
    frame: "oak",
    period: "Ukiyo-e",
    summary: "An immense wave. A distant mountain. A suspended moment.",
    story:
      "Hokusai’s colour woodblock print dates to about 1830–33 and belongs to Thirty-Six Views of Mount Fuji. The Art Institute’s impression is a later impression of the design. Its blues include the then newly affordable Berlin blue pigment.",
    looking:
      "Find the small Mount Fuji beneath the wave’s crest. Compare its stable triangular outline with the curling foam, and look for the boats that make the water’s scale apparent.",
    interpretation:
      "The relationship between human vulnerability, moving water and the steady mountain supports a reading about nature’s power. That is an interpretation of the composition, not proof of one fixed intention.",
    alt: "Hokusai’s original woodblock print showing a blue wave curling over boats, with Mount Fuji in the distance.",
  },
  {
    slug: "water-lilies",
    title: "Water Lilies",
    kind: "Painting",
    frame: "gold",
    period: "Impressionism",
    summary: "A garden becomes a world of reflections.",
    story:
      "Monet painted this version in 1906, drawing on the water garden at his home in Giverny. It belongs to his long exploration of the pond and its changing appearance, rather than being the only painting with this title.",
    looking:
      "There is no conventional horizon. Lilies gather near opposing corners while reflected trees and clouds mingle with the pond’s surface. Try separating what floats on the water from what is reflected in it.",
    interpretation:
      "Without a clear horizon, looking can feel like drifting between depth and surface. This helps explain the painting’s dreamlike effect while leaving room for your own response to its colour and rhythm.",
    alt: "Monet’s 1906 Water Lilies: pink and white flowers floating among blue-green reflections.",
  },
  {
    slug: "paris-street-rainy-day",
    title: "Paris Street; Rainy Day",
    kind: "Painting",
    frame: "dark",
    period: "Impressionism / Realism",
    summary: "Modern Paris, caught between strangers and umbrellas.",
    story:
      "Caillebotte painted this Paris intersection in 1877, near his home. Its subject connects it to Impressionist interest in modern life, while the carefully constructed scene uses a more realist manner.",
    looking:
      "The foreground couple approaches the viewer; other figures move across the open streets. Follow the wet cobblestones and umbrellas, then notice figures cut by the painting’s edges, as if the scene continued beyond the canvas.",
    interpretation:
      "The space between the figures can suggest both the energy and anonymity of city life. That social reading is a starting point for discussion rather than a documented thought shared by every person depicted.",
    alt: "Caillebotte’s painting of people carrying umbrellas across broad, wet Paris streets.",
  },
  {
    slug: "little-dancer",
    title: "Little Dancer, Aged Fourteen",
    kind: "Sculpture",
    frame: "none",
    period: "Impressionist sculpture",
    summary: "A dancer between rehearsal, realism and defiance.",
    story:
      "Degas modelled the original in 1881, when its wax body and real clothing startled exhibition visitors. The Met’s example is a bronze cast of 1922 with a modern tutu. The model was Marie van Goethem, a young Paris Opera ballet student.",
    looking:
      "Notice the lifted chin, hands held behind the body and turned-out feet. Real fabric sits against tinted bronze, bringing together materials that behave differently in the light.",
    interpretation:
      "The pose can read as disciplined, tired or defiant. Its striking realism challenged expectations that sculpture should present an idealised body. Avoid inventing the model’s private feelings from her pose alone.",
    alt: "Museum photograph of Degas’s bronze young dancer in a fabric tutu, standing with hands behind her back.",
  },
  {
    slug: "la-grande-jatte",
    title: "A Sunday on La Grande Jatte",
    kind: "Painting",
    frame: "gold",
    period: "Neo-Impressionism",
    summary: "A quiet afternoon, assembled one dot at a time.",
    story:
      "Seurat developed this large park scene between 1884 and 1886, adding its border in 1888–89. Preparatory studies helped organise the figures on the banks of the Seine. He revised the composition as he worked.",
    looking:
      "From a distance, the figures form a measured, almost frieze-like arrangement. Closer inspection reveals small dots and dashes of neighbouring colours—the pointillist technique. Look for the monkey on a leash among the foreground figures.",
    interpretation:
      "The contrast between a lively leisure scene and its still, formal figures opens questions about modern society and the act of seeing. Colour and order matter as much as the narrative of an afternoon outdoors.",
    alt: "Seurat’s original pointillist painting of people relaxing beside the Seine on La Grande Jatte.",
  },
  {
    slug: "two-sisters",
    title: "Two Sisters (On the Terrace)",
    kind: "Painting",
    frame: "gold",
    period: "Impressionism",
    summary: "Portrait-like clarity meets a shimmering riverside.",
    story:
      "Renoir painted this work in 1881 at Chatou, along the Seine. Despite its title, the two models were not related. He exhibited the painting at the Impressionist exhibition of 1882.",
    looking:
      "Compare the carefully painted faces with the looser river and foliage beyond the railing. The older model’s red hat and the younger child’s flower-covered headdress echo the bright yarn in the basket.",
    interpretation:
      "The painting pairs youth with the setting’s colour and vitality. Its title creates an impression of family closeness, which makes the unrelated models an interesting reminder that painted intimacy can be constructed.",
    alt: "Renoir’s original painting of two young models on a terrace, one wearing a bright red hat.",
  },
];

export const artworks = editorial.map((work) => {
  const asset = assets.find((item) => item.slug === work.slug);
  if (!asset) throw new Error(`Missing museum asset: ${work.slug}`);
  const presentation =
    work.slug === "little-dancer"
      ? {
          image: "/artworks/little-dancer-cutout-v2.webp",
          width: 1072,
          height: 1467,
        }
      : work.slug === "the-thinker"
        ? {
            image: "/artworks/the-thinker-cutout-v2.webp",
            width: 874,
            height: 1327,
          }
        : { image: asset.image, width: asset.width, height: asset.height };
  return { ...asset, ...work, presentation };
});
export type Artwork = (typeof artworks)[number];
export function getArtwork(slug: string) {
  return artworks.find((work) => work.slug === slug);
}
