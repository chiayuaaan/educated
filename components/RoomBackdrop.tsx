import type { ReactNode } from "react";

export type RoomKind = "politics" | "science" | "ideas" | "artists";

const ink = "#b3a999";
const lightInk = "#d6cfc3";
const accent = {
  red: "#c17a63",
  blue: "#718da3",
  green: "#879c87",
  gold: "#c6a96b",
};

function starPoints(cx: number, cy: number) {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    const radius = index % 2 === 0 ? 3.08 : 1.1765;
    return `${(cx + Math.cos(angle) * radius).toFixed(4)},${(cy + Math.sin(angle) * radius).toFixed(4)}`;
  }).join(" ");
}

/** EO 10834 geometry: 1:1.9, canton 0.76 × 7/13, nine staggered star rows. */
export function USFlag({
  x,
  y,
  width,
}: {
  x: number;
  y: number;
  width: number;
}) {
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={width / 1.9}
      viewBox="0 0 190 100"
      fill="none"
      stroke="none"
      data-us-flag="true"
    >
      <rect width="190" height="100" fill="#fbfbfb" />
      {Array.from({ length: 7 }, (_, index) => (
        <rect
          key={index}
          data-flag-stripe="red"
          x="0"
          y={(index * 200) / 13}
          width="190"
          height={100 / 13}
          fill="#b22234"
        />
      ))}
      <rect width="76" height={700 / 13} fill="#3c3b6e" />
      {Array.from({ length: 9 }, (_, row) =>
        Array.from({ length: row % 2 === 0 ? 6 : 5 }, (_, col) => (
          <polygon
            key={`${row}-${col}`}
            data-flag-star="true"
            points={starPoints(
              (col * 2 + (row % 2 === 0 ? 1 : 2)) * (76 / 12),
              (row + 1) * (70 / 13),
            )}
            fill="#fbfbfb"
          />
        )),
      )}
      <rect
        x="0.25"
        y="0.25"
        width="189.5"
        height="99.5"
        stroke="#a9a391"
        strokeWidth="0.5"
      />
    </svg>
  );
}

function StandingFlag({
  x,
  y,
  width = 152,
  floor = 790,
}: {
  x: number;
  y: number;
  width?: number;
  floor?: number;
}) {
  return (
    <g>
      <path
        d={`M${x} ${y - 12}V${floor - 12}M${x - 18} ${floor}Q${x} ${floor - 13} ${x + 18} ${floor}ZM${x - 21} ${floor + 4}H${x + 21}`}
      />
      <circle cx={x} cy={y - 16} r="3.5" fill={accent.gold} stroke={ink} />
      <USFlag x={x + 3} y={y} width={width} />
    </g>
  );
}

function ArchWindow({
  x,
  y,
  width,
  height,
  panes = 3,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  panes?: number;
}) {
  const crown = Math.min(width * 0.21, 70);
  return (
    <g transform={`translate(${x} ${y})`} stroke={lightInk}>
      <path
        d={`M0 ${height}V${crown}Q0 0 ${width / 2} 0Q${width} 0 ${width} ${crown}V${height}ZM10 ${height - 10}V${crown}Q10 10 ${width / 2} 10Q${width - 10} 10 ${width - 10} ${crown}V${height - 10}Z`}
      />
      <path
        d={`M-12 ${height + 7}H${width + 12}M-8 ${height + 14}H${width + 8}M11 ${crown + 12}H${width - 11}`}
      />
      {Array.from({ length: panes - 1 }, (_, index) => (
        <path
          key={index}
          d={`M${((index + 1) * width) / panes} 12V${height - 10}`}
        />
      ))}
      {[0.38, 0.68].map((fraction) => (
        <path key={fraction} d={`M11 ${height * fraction}H${width - 11}`} />
      ))}
    </g>
  );
}

function PictureFrame({
  x,
  y,
  width,
  height,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height={height} rx="2" fill="#fbfbfb" />
      <rect
        x="7"
        y="7"
        width={width - 14}
        height={height - 14}
        rx="1"
        stroke={lightInk}
      />
      <svg
        x="17"
        y="17"
        width={width - 34}
        height={height - 34}
        viewBox="0 0 200 130"
        overflow="hidden"
      >
        {children}
      </svg>
    </g>
  );
}

function BookRow({
  x,
  y,
  count = 8,
  height = 68,
}: {
  x: number;
  y: number;
  count?: number;
  height?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: count }, (_, index) => {
        const h = height - (index % 3) * 7;
        const fill = index === 2 ? "#e7dfcb" : index === 5 ? "#d6e0dc" : "#fbfbfb";
        return (
          <g key={index} transform={`translate(${index * 19} ${height - h})`}>
            <rect width="15" height={h} rx="1.5" fill={fill} />
            <path d={`M3 8H12M3 12H12M3 ${h - 10}H12`} stroke={lightInk} />
          </g>
        );
      })}
    </g>
  );
}

function Cabinet({
  x,
  y,
  width = 270,
  height = 130,
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M-6 0H${width + 6}V9H-6ZM0 9V${height}H${width}V9M12 ${height}V${height + 12}M${width - 12} ${height}V${height + 12}`}
      />
      {[0, 1].map((side) => (
        <g key={side} transform={`translate(${12 + (side * width) / 2} 22)`}>
          <rect width={width / 2 - 24} height={height - 38} rx="1" />
          <path
            d={`M${width / 2 - 43} ${(height - 38) / 2 - 4}V${(height - 38) / 2 + 4}`}
          />
        </g>
      ))}
    </g>
  );
}

function NewYorkStudy() {
  return (
    <g stroke={ink} strokeWidth="1.7" fill="none">
      <path d="M5 115H195M13 114V68H36V114M18 74H30M18 81H30M18 88H30M44 114V49H63V114M49 57H58M49 66H58M71 114V31H87V114M75 26H83V31M79 13V26M76 42V105M96 114V62H121V114M102 69H115M102 77H115M102 85H115M130 114V14H155V114M136 9H149V14M142 1V9M136 23V104M143 23V104M150 23V104M166 114V51H188V114M171 60H183M171 68H183M171 76H183" />
      <path d="M5 122H195" stroke={lightInk} />
    </g>
  );
}

function Globe({ x, y, size = 100 }: { x: number; y: number; size?: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 100})`}
      strokeWidth="1.5"
    >
      <circle cx="48" cy="44" r="37" fill="#e3eceb" stroke={accent.blue} />
      <path
        d="M40 8Q3 39 39 80M55 8Q89 43 55 81M12 44H84M19 24Q49 37 78 24M19 65Q49 51 78 65"
        stroke="#a5bcb9"
      />
      <ellipse cx="48" cy="44" rx="12" ry="37" stroke="#a5bcb9" />
      <path d="M52 0Q100 21 89 61Q80 89 46 91M45 82V99M32 105Q46 94 62 105Z" />
    </g>
  );
}

function TrumpOffice() {
  return (
    <>
      <ArchWindow x={160} y={210} width={420} height={510} />
      <g stroke={lightInk}>
        <path d="M138 196Q370 160 602 196M140 203Q370 170 600 203M142 211V720M598 211V720" />
        <path d="M174 725H566M182 733H558M145 859H660" />
      </g>
      <g transform="translate(170 748)">
        <path d="M0 0H430L450 12H-18ZM0 12V105H430V12M16 29H110V88H16ZM320 29H414V88H320ZM127 21V105M303 21V105M142 28H288V64H142ZM151 71H280V97H151Z" />
        <path
          d="M154 42H276M206 52H224M24 104V113M405 104V113"
          stroke={lightInk}
        />
        <path d="M27-4V-23H92V-4M33-24V-30H86V-24M30-13H89M332-4L350-25L370-13L352-4ZM352-18L364-37M317-4H374" />
      </g>
      <StandingFlag x={648} y={312} width={158} floor={806} />
      <g
        className="room-backdrop__secondary"
        transform="translate(168 137) scale(.85)"
      >
        <PictureFrame x={1120} y={602} width={235} height={167}>
          <NewYorkStudy />
        </PictureFrame>
        <Cabinet x={1082} y={796} width={320} height={98} />
        <BookRow x={1099} y={732} count={4} height={62} />
        <path d="M1058 914H1425" stroke={lightInk} />
      </g>
    </>
  );
}

function CivicRoom() {
  return (
    <>
      <ArchWindow x={583} y={185} width={434} height={500} />
      <g stroke={lightInk}>
        <path d="M190 704H1410M190 714H1410M204 714V856M1396 714V856M212 856H1388" />
        {[235, 1085].map((x) => (
          <path key={x} d={`M${x} 740H${x + 280}V838H${x}Z`} />
        ))}
      </g>
      <PictureFrame x={185} y={318} width={280} height={225}>
        <g stroke={ink} strokeWidth="1.8" fill="none">
          <path d="M8 114H192M16 105H184L191 114M23 99H177V105H23ZM21 43L100 9L179 43ZM35 45V95M44 45V95M65 45V95M74 45V95M95 45V95M105 45V95M126 45V95M135 45V95M156 45V95M165 45V95M25 39H175M25 48H175" />
          <circle cx="100" cy="30" r="6" stroke={accent.gold} />
        </g>
      </PictureFrame>
      <g transform="translate(234 612)">
        <path
          d="M0 0L82-12L123 1L40 14ZM0 0V70L40 84L123 69V1M40 14V84"
          fill="#f2e7d4"
        />
        <path d="M42-2L75-6" stroke={accent.gold} strokeWidth="3" />
        <path d="M47-4L52-48L90-43L82-6" fill="#fbfbfb" />
        <path d="M62-32H79M60-23H78" stroke={lightInk} />
        <path d="M-20 97H144M-8 98V140M131 98V140" />
      </g>
      <Cabinet x={1138} y={707} width={245} height={145} />
      <Globe x={1200} y={560} size={137} />
      <PictureFrame x={1135} y={287} width={238} height={168}>
        <g stroke={ink} strokeWidth="1.5" fill="none">
          <path d="M100 18V109M91 109H109L117 116H83ZM73 123H127M35 41Q100 31 165 41M100 27L91 37L100 47L109 37Z" />
          <path d="M40 42L21 84H59ZM160 42L141 84H179Z" />
          <path
            d="M18 84Q40 113 62 84ZM138 84Q160 113 182 84Z"
            fill="#eee4cd"
            stroke={accent.gold}
          />
          <path d="M21 43Q12 65 16 84M179 43Q188 65 184 84" stroke={lightInk} />
        </g>
      </PictureFrame>
      <path d="M171 877H476M1126 877H1403" stroke={lightInk} />
    </>
  );
}

function Microscope() {
  return (
    <g strokeWidth="1.8">
      <path d="M30 9L47 16L34 47L18 40Z" fill="#dce8e5" stroke={accent.green} />
      <path d="M35 5L50 11L47 17L31 11ZM24 44L33 48L28 57L19 53Z" />
      <path d="M47 31Q81 51 55 94M50 35Q68 53 51 80M13 68H59M23 69L18 99M53 94V99M7 100H75L80 108H2Z" />
      <circle cx="52" cy="45" r="6" fill="#fbfbfb" />
      <path d="M40 84Q47 78 53 84" />
    </g>
  );
}

function LabRoom() {
  return (
    <>
      <ArchWindow x={555} y={174} width={490} height={485} />
      <g stroke={lightInk}>
        <path d="M158 694H1442M158 704H1442M180 704V865M1420 704V865M178 865H1422" />
      </g>
      <PictureFrame x={186} y={275} width={275} height={194}>
        <g stroke={ink} strokeWidth="1.6" fill="none">
          <ellipse cx="100" cy="65" rx="75" ry="28" />
          <ellipse
            cx="100"
            cy="65"
            rx="75"
            ry="28"
            transform="rotate(60 100 65)"
          />
          <ellipse
            cx="100"
            cy="65"
            rx="75"
            ry="28"
            transform="rotate(120 100 65)"
          />
          <circle cx="100" cy="65" r="6" fill={accent.gold} stroke="none" />
          <circle cx="172" cy="57" r="4" fill={accent.blue} stroke="none" />
        </g>
      </PictureFrame>
      <g transform="translate(210 560)">
        <path
          d="M13 8H40M17 8V56L0 106Q-2 113 7 113H47Q54 113 51 106L35 56V8"
          fill="#fbfbfb"
        />
        <path
          d="M12 79L5 103Q2 108 9 108H45L35 79Z"
          fill="#c2d8d4"
          stroke="none"
        />
        <path
          d="M61 27H88M66 27V90Q65 111 77 111Q90 110 85 90V27"
          fill="#fbfbfb"
        />
        <path
          d="M70 74V95Q70 105 77 105Q83 105 81 95V74"
          fill="#e2c993"
          stroke="none"
        />
        <path
          d="M109 0H131M113 0V51Q94 56 92 77Q91 109 122 112Q151 112 151 84Q153 60 128 51V0"
          fill="#fbfbfb"
        />
        <path
          d="M97 82Q119 78 146 83Q148 105 121 106Q98 105 97 82Z"
          fill="#a3c2bf"
          stroke="none"
        />
        <path d="M177 39H234M181 39V110M228 39V110M170 114H240M189 44V96Q195 105 201 96V44M210 44V96Q216 105 222 96V44" />
        <path
          d="M189 73V96Q195 105 201 96V73M210 77V96Q216 105 222 96V77"
          fill="#cfdfd9"
        />
      </g>
      <Cabinet x={195} y={716} width={285} height={140} />
      <Cabinet x={1127} y={716} width={285} height={140} />
      <g transform="translate(1190 552) scale(1.3)">
        <Microscope />
      </g>
      <BookRow x={1324} y={633} count={4} height={59} />
      <PictureFrame x={1145} y={254} width={245} height={191}>
        <g stroke={ink} strokeWidth="1.4" fill="none">
          <rect
            x="29"
            y="25"
            width="64"
            height="82"
            fill="#e7efeb"
            stroke={accent.green}
          />
          <text x="38" y="41" fontSize="10" fill="#657e73" stroke="none">
            84
          </text>
          <text
            x="61"
            y="78"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="30"
            fill="#657e73"
            stroke="none"
          >
            Po
          </text>
          <rect
            x="108"
            y="25"
            width="64"
            height="82"
            fill="#f4edda"
            stroke={accent.gold}
          />
          <text x="117" y="41" fontSize="10" fill="#947b47" stroke="none">
            88
          </text>
          <text
            x="140"
            y="78"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="30"
            fill="#947b47"
            stroke="none"
          >
            Ra
          </text>
        </g>
      </PictureFrame>
      <path d="M169 880H492M1110 880H1437" stroke={lightInk} />
    </>
  );
}

function StudyRoom() {
  return (
    <>
      <ArchWindow x={580} y={180} width={440} height={510} />
      <g transform="translate(175 300)">
        <path d="M-12 0H306V12H-12ZM0 12V542H294V12M12 25H282V530H12ZM12 171H282M12 180H282M12 337H282M12 346H282M-9 542H303V553H-9" />
        <BookRow x={28} y={98} count={12} />
        <BookRow x={27} y={264} count={8} />
        <path d="M201 301H255V330H201ZM206 295H250V301M206 309H249M205 323H250" />
        <BookRow x={30} y={446} count={11} height={76} />
      </g>
      <Cabinet x={1120} y={715} width={290} height={138} />
      <g transform="translate(1162 581)">
        <ellipse cx="55" cy="51" rx="43" ry="43" stroke={accent.gold} />
        <ellipse
          cx="55"
          cy="51"
          rx="21"
          ry="43"
          transform="rotate(-25 55 51)"
        />
        <ellipse
          cx="55"
          cy="51"
          rx="43"
          ry="16"
          transform="rotate(-25 55 51)"
        />
        <path d="M55 0V6M55 95V114M31 121Q55 108 79 121ZM15 100L94 0M5 100H105" />
      </g>
      <g transform="translate(1310 612)">
        <path d="M0 77H64L56 69H7ZM9 68V58L26 5H43L54 58V68M24 61L28 48M37 48L42 60" />
        <path
          d="M28 44Q39 16 52 0Q58-7 57 8Q54 22 28 44"
          stroke={accent.blue}
        />
        <rect x="21" y="53" width="26" height="18" rx="2" fill="#dce5e8" />
      </g>
      <PictureFrame x={1142} y={280} width={250} height={189}>
        <g stroke={ink} strokeWidth="1.5" fill="none">
          <circle cx="100" cy="65" r="49" />
          <path d="M51 65L124 23L124 107ZM100 16V114M51 65H149" />
          <circle cx="100" cy="65" r="4" fill={accent.gold} stroke="none" />
        </g>
      </PictureFrame>
      <path d="M162 878H492M1102 878H1428" stroke={lightInk} />
    </>
  );
}

function SunflowerStudy() {
  return (
    <g stroke={ink} strokeWidth="1.5" fill="none">
      <path
        d="M70 127L77 72M101 127L106 55M123 128L133 78M77 98Q50 79 53 98L75 110M106 81Q122 63 125 83L105 94"
        stroke={accent.green}
      />
      <path d="M62 105H139L129 128H73Z" fill="#ead8bc" />
      {[
        { x: 78, y: 59, r: 18 },
        { x: 108, y: 37, r: 20 },
        { x: 138, y: 63, r: 16 },
      ].map(({ x, y, r }) => (
        <g key={x}>
          {Array.from({ length: 9 }, (_, index) => (
            <ellipse
              key={index}
              cx={x}
              cy={y - r * 0.77}
              rx={r * 0.25}
              ry={r * 0.51}
              transform={`rotate(${index * 40} ${x} ${y})`}
              fill="#e6d39a"
              stroke="#c7b471"
              strokeWidth=".7"
            />
          ))}
          <circle cx={x} cy={y} r={r * 0.42} fill="#9f8269" stroke="none" />
        </g>
      ))}
    </g>
  );
}

function ArtistRoom() {
  return (
    <>
      <ArchWindow x={577} y={178} width={446} height={485} />
      <g transform="translate(195 300)">
        <path d="M96 0H111V33M72 15L7 543M141 15L202 543M82 353H168M65 447H183M179 374L227 543" />
        <PictureFrame x={24} y={45} width={180} height={268}>
          <SunflowerStudy />
        </PictureFrame>
        <path d="M8 322H219V336H8ZM17 341L10 363M210 340L216 361" />
      </g>
      <PictureFrame x={1148} y={267} width={224} height={199}>
        <g stroke={ink} strokeWidth="1.6" fill="none">
          <path
            d="M98 114V47M98 77Q60 28 46 42Q43 66 98 86M99 60Q130 19 149 28Q150 57 99 70M98 107Q124 64 153 70Q158 98 98 116"
            stroke={accent.green}
          />
          <path d="M81 112H117L111 128H87Z" fill="#e4c8bd" />
        </g>
      </PictureFrame>
      <g transform="translate(1122 712)">
        <path d="M-8 0H300V10H-8ZM5 10L0 143M285 10L291 143M9 94H283M15 102H278" />
        <path d="M18-6L20-49H62L64-6ZM26-49L19-116M35-50L37-130M45-51L58-124M53-49L74-106" />
        <path
          d="M16-116L22-116L24-135Q16-135 16-116ZM34-130H40V-147Q33-149 34-130ZM55-124L61-122L67-139Q60-145 55-124"
          fill="#d8dfd3"
        />
        <path
          d="M112-2Q91-33 110-52Q135-77 166-53Q181-42 174-27Q164-11 148-21Q133-29 137-14Q140-1 112-2Z"
          fill="#f2eadb"
        />
        <ellipse
          cx="117"
          cy="-38"
          rx="6"
          ry="5"
          fill={accent.blue}
          stroke="none"
        />
        <ellipse
          cx="134"
          cy="-48"
          rx="6"
          ry="5"
          fill={accent.gold}
          stroke="none"
        />
        <ellipse
          cx="154"
          cy="-43"
          rx="6"
          ry="5"
          fill={accent.red}
          stroke="none"
        />
        <path d="M196-6L205-29H259L265-6ZM207-34L209-50H252L254-34M212-57L216-73H248L251-57" />
        <path
          d="M21 96H85V132H21ZM32 107H74M202 96H265V132H202ZM214 107H253"
          stroke={lightInk}
        />
      </g>
      <path d="M170 879H445M1104 879H1435" stroke={lightInk} />
    </>
  );
}

/** White space and shared architectural linework; all props stay inside the canvas. */
export function RoomBackdrop({
  kind,
  className,
  individual = false,
}: {
  kind: RoomKind;
  className?: string;
  individual?: boolean;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 1600 1000"
      fill="none"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      {individual ? (
        <TrumpOffice />
      ) : kind === "politics" ? (
        <CivicRoom />
      ) : kind === "science" ? (
        <LabRoom />
      ) : kind === "ideas" ? (
        <StudyRoom />
      ) : (
        <ArtistRoom />
      )}
    </svg>
  );
}
