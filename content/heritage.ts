export const heritageExhibit = {
  id: "apollo-lunar-module",
  title: "Apollo lunar module",
  model: "/models/apollo-lunar-module.glb",
  poster: "/models/apollo-lunar-module-poster.webp",
  credit: "NASA / Michael D. Carbajal",
  source: "https://science.nasa.gov/3d-resources/apollo-lunar-module/",
  historySource:
    "https://www.nasa.gov/history/apollos-lunar-module-bridged-technological-leap-to-the-moon/",
  landingSource: "https://science.nasa.gov/resource/apollo-landing-sites/",
  summary:
    "Two stages. One journey to the surface. Explore the spacecraft that took astronauts down to the Moon—and brought them back to lunar orbit.",
  discovery:
    "The ascent stage carried the astronauts back to lunar orbit. The descent stage, including the landing gear, stayed on the Moon and served as the launch platform.",
  parts: [
    {
      id: "ascent",
      title: "Ascent stage",
      label: "The journey back",
      description:
        "The upper cabin held two astronauts. Its own engine lifted them from the Moon to rendezvous with the command module in lunar orbit.",
      position: "0m 0.216m 0.084m",
      normal: "0m 0m 1m",
      orbit: "0deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "historySource",
    },
    {
      id: "descent",
      title: "Descent stage",
      label: "A launchpad left behind",
      description:
        "The lower stage provided the engine for landing and carried supplies. It stayed on the surface when the ascent stage launched back to orbit.",
      position: "0.080m 0.105m 0.084m",
      normal: "0m 0m 1m",
      orbit: "32deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "landingSource",
    },
    {
      id: "gear",
      title: "Landing gear",
      label: "Four feet on the Moon",
      description:
        "Four legs supported the spacecraft on the surface. They belonged to the descent stage, which also became the platform for the astronauts’ departure.",
      position: "0.182m 0.012m 0m",
      normal: "1m 0m 0m",
      orbit: "70deg 76deg 0.95m",
      target: "0m 0.15m 0m",
      source: "historySource",
    },
  ],
} as const;

export type HeritagePartId = (typeof heritageExhibit.parts)[number]["id"];
