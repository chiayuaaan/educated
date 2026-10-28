# Time & place

Local routes:

- `/discover`: rotating SVG globe → animated projection into one continent → country selection. Drag or wheel on desktop; drag or arrow controls on phone. Continent buttons and country dropdown provide keyboard alternatives.
- `/discover/results`: source-backed chronological journey and compact index. Type filters, year jumps and expandable entries. Place and period live in the URL, so links and refreshes preserve a journey.
- `/discover/story/gutenberg-press`: three chapters, an interactive print schematic, original Bible photograph and source records.
- `/discover/story/apollo-11`: mission chapters, an animated journey indicator, inspectable NASA photograph and source records.

The nine markers are a bounded seed collection. Gutenberg and Apollo 11 have complete field studies which also link to their new immersive Events scenes. The 1940 London marker opens the civilian shelter scene. Curie and The Great Wave connect to their existing rooms; the remaining four have short source-linked timeline entries. Browsing the map and field studies requires no account or API key. Events conversations have their own optional server-only API mode; see `EVENTS.md`.

The period is 1–2026 CE in this version. Both handles are inclusive. Dates with uncertainty have an explicit approximate label: 1450 is a 15th-century anchor for Machu Picchu and 1831 represents Hokusai's c. 1830–33 range. Selecting an empty region does not substitute unrelated results; the empty state offers a wider journey. An Apollo marker identifies its Florida launch site, never the lunar landing site.

## Editing

- `content/discovery.ts`: nine moments, type/colour, geographic anchor, short/expanded copy, source links and the two story chapter sets.
- `content/countries.json`: alphabetical navigation index of modern countries and territories.
- `public/maps/world.json`: 242 vector country/territory features, including Antarctica; the dropdown excludes Antarctica as a country.
- `lib/discovery.ts`: safe URL selections, bounded year normalization, filtering, marker deconfliction and fixed continent camera windows.
- `components/DiscoveryGlobe.tsx`: D3 geographic projection, morph, rotation, country picking and marker previews. Motion stops when idle. Reduced-motion users get immediate camera changes.
- `components/DiscoveryExperience.tsx`: location and time controls.
- `components/DiscoveryTimeline.tsx`, `HistoryStory.tsx`: timeline and two field studies.
- `app/discover/discovery.css`: artwork-matched paper, serif typography, muted geographic palette, fine rules, responsive layouts and reduced-motion rules.

The shared navigation now calls this area **Time & place**. Existing People and Artwork routes remain unchanged.

## Geography

Geometry: [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), public domain. Source files: [110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson) plus [50m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) for small shapes absent at 110m. Properties are stripped and coordinates rounded to 3 decimals. The local preparation script is `scripts/prepare-discovery-data.mjs`; it documents its temporary input paths. The finished app serves the bundled data without an external map API.

These are simplified modern navigation boundaries, not reconstructions of historic borders or a statement about disputed sovereignty. Country/territory names and continent groupings follow Natural Earth; offshore “Seven seas” records are assigned to a geographic index group. Transcontinental countries use one group. Fixed camera windows avoid zooming across oceans to overseas territories. Nearby pins are offset with leader lines to preserve distinct hit targets while keeping their original coordinates.

Projection: [D3 Geo](https://d3js.org/d3-geo/projection), ISC. The globe-to-map transition interpolates the orthographic and equirectangular raw projections, rotation, scale and centre. The small library is a project dependency, not a separately hosted widget.

## Images and historical records

- Apollo photograph: NASA, AS11-40-5875. [Asset](https://images.nasa.gov/details/as11-40-5875), [mission](https://www.nasa.gov/mission/apollo-11/), [chronology](https://www.nasa.gov/history/apollo-11-mission-overview/). Resized to WebP; no generative edits. NASA material is used for educational context, not to imply endorsement.
- Gutenberg Bible: [Library of Congress exhibit](https://www.loc.gov/exhibits/bibles/interactives/gutenberg/index.html), original exhibit image `images/gutenberg1.jpg`. Historical printing record: [Library of Congress](https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html); hand decoration and production: [Gutenberg Museum](https://www.mainz.de/en/microsite/gutenberg-museum/Forschung_Sammlung_/Gutenberg_Bibeln). The interactive press is an original code-native teaching diagram, explicitly not a reconstruction of a particular press.
- Wright Flyer: Library of Congress historical image via [National Park Service](https://www.nps.gov/wrbr/learn/historyculture/thefirstflight.htm), `Firstflight_web.jpg`. Used only at thumbnail size.
- Mandela inauguration: [Nelson Mandela Foundation record](https://www.nelsonmandela.org/on-this-day/entry/nelson-mandela-is-inaugurated-in-pretoria-as-south-africas-first-democratic), `Inauguration.jpg`. This is a credited local educational prototype reference; no broad redistribution licence is asserted. Obtain permission or replace with an explicitly open-licensed image before public distribution.
- Machu Picchu photograph: Brian Jeffery Beggerly, [Panorama of Machu Picchu](https://commons.wikimedia.org/wiki/File:Panorama_of_Machu_Picchu.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Downloaded Wikimedia thumbnail and resized to WebP; composition is unchanged, with responsive CSS crops. Historical context: [UNESCO](https://whc.unesco.org/en/list/274/).
- Curie and Newton: existing Educated? editorial illustrations. Curie record: [Nobel Prize](https://www.nobelprize.org/prizes/physics/1903/marie-curie/facts/); Newton record: [Royal Society](https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/).
- The Great Wave: the unchanged, locally bundled Art Institute of Chicago CC0 asset. See `ARTWORK_SOURCES.md` for full museum attribution.

The map and historical photographs do not use image generation. The 1940 London marker uses an explicitly illustrated editorial reconstruction from Events; see `EVENTS.md` for its prompt and sources. Displayed source links stay attached to the entries; all dialogue remains in separate learning rooms.
