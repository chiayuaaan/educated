type CharacterKind =
  | "curie"
  | "newton"
  | "mandela"
  | "lincoln"
  | "frida"
  | "davinci";

const palettes: Record<
  CharacterKind,
  { skin: string; hair: string; clothes: string; accent: string }
> = {
  curie: { skin: "#f3b782", hair: "#5b3429", clothes: "#283c58", accent: "#4c9c9a" },
  newton: { skin: "#f1b886", hair: "#ece4d3", clothes: "#485c8f", accent: "#d94f2b" },
  mandela: { skin: "#a95e38", hair: "#d6d0bf", clothes: "#8da06a", accent: "#f2d47a" },
  lincoln: { skin: "#eda674", hair: "#252b31", clothes: "#29303a", accent: "#b9553f" },
  frida: { skin: "#d9875f", hair: "#2e2926", clothes: "#8d4133", accent: "#ef9a54" },
  davinci: { skin: "#e5a373", hair: "#eee5d7", clothes: "#6f8066", accent: "#c96742" },
};

export function CharacterArt({
  kind,
  className = "",
  title,
}: {
  kind: CharacterKind;
  className?: string;
  title?: string;
}) {
  const p = palettes[kind];
  const hasHat = kind === "lincoln";
  const hasFlowers = kind === "frida";
  const hasBeard = kind === "lincoln" || kind === "davinci";
  const holdsFlask = kind === "curie";
  const holdsApple = kind === "newton";

  return (
    <svg
      className={`character-art ${className}`}
      viewBox="0 0 220 330"
      role={title ? "img" : "presentation"}
      aria-label={title}
    >
      <g className="character-art__shadow">
        <ellipse cx="110" cy="307" rx="66" ry="13" fill="#342a2550" />
      </g>
      <g className="character-art__body">
        <path
          d="M56 292 C62 218 70 174 105 164 C141 166 160 213 166 292 Z"
          fill={p.clothes}
          stroke="#322b27"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M106 170 L111 286" stroke="#fbfbfb55" strokeWidth="3" />
        <path
          d="M72 194 C48 214 43 248 51 268"
          fill="none"
          stroke={p.skin}
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M151 195 C174 219 178 246 165 266"
          fill="none"
          stroke={p.skin}
          strokeWidth="18"
          strokeLinecap="round"
        />
        {kind === "mandela" && (
          <path d="M65 212 Q108 189 156 215 M61 238 Q110 216 162 241" fill="none" stroke="#d9d7ab" strokeWidth="8" strokeLinecap="round" />
        )}
        {kind === "frida" && (
          <path d="M58 230 Q110 205 162 230" fill="none" stroke={p.accent} strokeWidth="14" />
        )}
      </g>

      <g className="character-art__head">
        <path
          d="M67 100 C68 54 151 42 158 99 L151 151 Q111 179 72 148 Z"
          fill={p.hair}
          stroke="#322b27"
          strokeWidth="4"
        />
        <ellipse cx="111" cy="113" rx="43" ry="52" fill={p.skin} stroke="#322b27" strokeWidth="4" />
        <path d="M104 116 Q108 129 101 134" fill="none" stroke="#7f4b38" strokeWidth="3" strokeLinecap="round" />
        <g className="character-art__eyes" fill="#2c2927">
          <ellipse cx="94" cy="108" rx="4" ry="6" />
          <ellipse cx="126" cy="108" rx="4" ry="6" />
        </g>
        <path d="M96 143 Q112 153 128 142" fill="none" stroke="#7d3e35" strokeWidth="3" strokeLinecap="round" />
        <path d="M72 91 Q91 59 111 65 Q139 61 155 91 Q132 78 110 82 Q87 76 72 91" fill={p.hair} />
        {kind === "frida" && <path d="M90 96 Q110 88 132 96" fill="none" stroke="#2e2926" strokeWidth="4" strokeLinecap="round" />}
        {hasBeard && (
          <path d="M76 132 Q109 181 149 130 Q145 165 112 175 Q81 162 76 132" fill={p.hair} opacity=".95" />
        )}
        {hasHat && (
          <g>
            <path d="M69 72 L78 9 Q111 1 146 13 L153 76 Z" fill="#242a30" stroke="#322b27" strokeWidth="4" />
            <ellipse cx="111" cy="74" rx="66" ry="13" fill="#242a30" stroke="#322b27" strokeWidth="4" />
          </g>
        )}
        {hasFlowers && (
          <g className="character-art__flowers">
            <circle cx="83" cy="69" r="12" fill="#ef9a54" />
            <circle cx="107" cy="61" r="13" fill="#d95335" />
            <circle cx="132" cy="70" r="12" fill="#efb85b" />
            <circle cx="108" cy="62" r="4" fill="#f8e3a8" />
          </g>
        )}
      </g>

      {holdsFlask && (
        <g className="character-art__prop">
          <path d="M166 222 L190 200" stroke={p.skin} strokeWidth="10" strokeLinecap="round" />
          <path d="M185 183 L199 183 L198 196 Q215 218 198 232 Q180 229 183 213 L189 196 Z" fill="#c4e5d8" stroke="#304a48" strokeWidth="3" />
          <path d="M184 214 Q198 207 207 217 Q205 228 196 230 Q186 227 184 214" fill={p.accent} />
          <circle className="character-art__bubble" cx="200" cy="207" r="3" fill="#f7f1df" />
        </g>
      )}
      {holdsApple && (
        <g className="character-art__prop">
          <path d="M171 219 L192 198" stroke={p.skin} strokeWidth="10" strokeLinecap="round" />
          <circle cx="198" cy="188" r="14" fill="#d94f2b" stroke="#59392f" strokeWidth="3" />
          <path d="M198 174 Q198 165 205 161" fill="none" stroke="#566945" strokeWidth="4" />
        </g>
      )}
    </svg>
  );
}

export type { CharacterKind };
