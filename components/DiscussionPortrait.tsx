import type { CSSProperties } from "react";
import type { DiscussionParticipant } from "@/content/discussion";

const politicalCrops = [
  { x: 80, y: 28, width: 500, height: 650, faceX: 300, faceY: 175 },
  { x: 480, y: 20, width: 570, height: 650, faceX: 770, faceY: 165 },
  { x: 1040, y: 55, width: 490, height: 650, faceX: 1240, faceY: 190 },
];
const politicalOutlines = [
  [
    [107, 450],
    [106, 345],
    [121, 302],
    [148, 273],
    [202, 243],
    [225, 227],
    [207, 201],
    [198, 158],
    [200, 117],
    [221, 80],
    [249, 53],
    [291, 44],
    [329, 45],
    [350, 58],
    [363, 81],
    [376, 94],
    [379, 126],
    [392, 149],
    [397, 183],
    [387, 220],
    [366, 246],
    [341, 260],
    [364, 278],
    [388, 313],
    [403, 361],
    [420, 344],
    [433, 337],
    [441, 345],
    [438, 361],
    [459, 358],
    [482, 355],
    [496, 361],
    [499, 371],
    [489, 381],
    [496, 391],
    [484, 407],
    [468, 418],
    [494, 438],
    [517, 415],
    [528, 414],
    [532, 428],
    [552, 429],
    [565, 442],
    [561, 450],
  ],
  [
    [485, 281],
    [501, 272],
    [500, 258],
    [512, 251],
    [532, 263],
    [522, 243],
    [524, 233],
    [534, 235],
    [551, 254],
    [566, 276],
    [585, 259],
    [595, 261],
    [595, 275],
    [589, 291],
    [610, 234],
    [680, 211],
    [665, 185],
    [665, 151],
    [679, 107],
    [652, 83],
    [643, 63],
    [650, 59],
    [681, 66],
    [714, 47],
    [755, 36],
    [797, 38],
    [826, 50],
    [850, 73],
    [858, 110],
    [871, 141],
    [869, 170],
    [850, 191],
    [833, 213],
    [908, 238],
    [926, 286],
    [940, 305],
    [959, 263],
    [981, 235],
    [1000, 234],
    [1014, 242],
    [1008, 258],
    [1036, 263],
    [1047, 276],
    [1041, 291],
    [1047, 302],
    [1031, 314],
    [1047, 324],
    [1041, 339],
    [1010, 352],
    [994, 390],
    [977, 418],
    [951, 433],
    [925, 430],
    [923, 450],
    [616, 450],
    [614, 418],
    [589, 433],
    [565, 427],
    [542, 408],
    [529, 380],
    [527, 352],
    [500, 335],
    [485, 318],
    [484, 306],
    [493, 298],
    [484, 290],
  ],
  [
    [1051, 450],
    [1077, 417],
    [1057, 403],
    [1050, 382],
    [1054, 359],
    [1065, 341],
    [1088, 337],
    [1077, 310],
    [1073, 290],
    [1080, 281],
    [1091, 280],
    [1105, 293],
    [1121, 324],
    [1128, 355],
    [1144, 326],
    [1174, 292],
    [1212, 277],
    [1205, 265],
    [1180, 261],
    [1155, 244],
    [1145, 218],
    [1145, 191],
    [1151, 160],
    [1169, 118],
    [1198, 87],
    [1235, 73],
    [1273, 74],
    [1309, 91],
    [1334, 115],
    [1343, 147],
    [1337, 181],
    [1322, 215],
    [1300, 242],
    [1302, 261],
    [1374, 273],
    [1414, 307],
    [1454, 354],
    [1493, 405],
    [1514, 430],
    [1517, 449],
  ],
];
// Custom sprite windows keep neighbouring gestures outside each figure.
const seatedCrops = [
  [
    { x: 0, y: 0, w: 439, h: 440 },
    { x: 440, y: 0, w: 388, h: 440 },
    { x: 831, y: 0, w: 423, h: 440 },
  ],
  [
    { x: 0, y: 440, w: 439, h: 395 },
    { x: 443, y: 441, w: 391, h: 395 },
    { x: 835, y: 440, w: 419, h: 395 },
  ],
  [
    { x: 0, y: 841, w: 439, h: 413 },
    { x: 440, y: 840, w: 389, h: 414 },
    { x: 836, y: 838, w: 418, h: 416 },
  ],
];

export function DiscussionPortrait({
  person,
  figure = false,
  decorative = false,
}: {
  person: DiscussionParticipant;
  figure?: boolean;
  decorative?: boolean;
}) {
  const legacy = person.category === "Politics & society";
  let style: CSSProperties;
  if (legacy) {
    const crop = politicalCrops[person.column];
    const x = figure ? crop.x : crop.faceX - 135;
    const y = figure ? crop.y : crop.faceY - 135;
    const width = figure ? crop.width : 270;
    const height = figure ? crop.height : 270;
    style = {
      backgroundImage: "url('/illustrations/politicians-zine-v2.png')",
      width: `${(1536 / width) * 100}%`,
      height: `${(1024 / height) * 100}%`,
      left: `${(-x / width) * 100}%`,
      top: `${(-y / height) * 100}%`,
    };
  } else {
    const row =
      person.category === "Ideas & philosophy"
        ? 0
        : person.category === "Art & observation"
          ? 1
          : 2;
    const crop = figure ? 1 : 0.6;
    style = {
      backgroundImage: "url('/illustrations/discussion-seated-v1.webp')",
      width: `${(3 / crop) * 100}%`,
      height: `${(3 / crop) * 100}%`,
      left: `${(-(person.column + (figure ? 0 : 0.2)) / crop) * 100}%`,
      top: `${(-row / crop) * 100}%`,
    };
    if (figure) {
      const rect = seatedCrops[row][person.column];
      style = {
        backgroundImage: "url('/illustrations/discussion-seated-v1.webp')",
        width: `${(1254 / rect.w) * 100}%`,
        height: `${(1254 / rect.h) * 100}%`,
        left: `${(-rect.x / rect.w) * 100}%`,
        top: `${(-rect.y / rect.h) * 100}%`,
      };
    }
  }
  return (
    <span
      className={`discussion-portrait discussion-portrait--${person.id} ${figure ? "discussion-portrait--figure" : ""} ${legacy ? "discussion-portrait--legacy" : ""}`}
      role={decorative ? undefined : "img"}
      aria-label={
        decorative ? undefined : `Illustrated portrait of ${person.name}`
      }
      aria-hidden={decorative || undefined}
      style={
        figure && legacy
          ? {
              clipPath: `polygon(${politicalOutlines[person.column].map(([x, y]) => `${((x - politicalCrops[person.column].x) / politicalCrops[person.column].width) * 100}% ${((Math.min(y, person.id === "donald-trump" ? 414 : 450) - politicalCrops[person.column].y) / politicalCrops[person.column].height) * 100}%`).join(",")})`,
            }
          : undefined
      }
    >
      <span style={style} />
    </span>
  );
}
