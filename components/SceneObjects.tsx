export function AppleTree() {
  return (
    <svg className="scene-object" viewBox="0 0 260 310" role="presentation">
      <path d="M126 288 Q104 240 121 173 Q104 132 130 73" fill="none" stroke="#7a4b2f" strokeWidth="30" strokeLinecap="round" />
      <path d="M127 187 Q74 159 58 128 M130 151 Q177 119 194 83" fill="none" stroke="#7a4b2f" strokeWidth="17" strokeLinecap="round" />
      <g fill="#778f58" stroke="#3f5139" strokeWidth="4">
        <circle cx="81" cy="105" r="54" />
        <circle cx="135" cy="69" r="61" />
        <circle cx="187" cy="111" r="55" />
        <circle cx="129" cy="132" r="62" />
      </g>
      <g className="tree-apples" fill="#db532d" stroke="#713124" strokeWidth="2">
        <circle cx="80" cy="96" r="10" />
        <circle cx="141" cy="52" r="10" />
        <circle cx="178" cy="118" r="10" />
        <circle cx="111" cy="137" r="10" />
      </g>
    </svg>
  );
}

export function MoonLanding() {
  return (
    <svg className="scene-object" viewBox="0 0 300 300" role="presentation">
      <circle cx="150" cy="155" r="118" fill="#d9d0b9" stroke="#756f65" strokeWidth="5" />
      <g fill="#b8ae98" opacity=".8">
        <circle cx="102" cy="112" r="26" /><circle cx="193" cy="179" r="38" /><circle cx="86" cy="214" r="18" />
      </g>
      <g className="moon-astronaut" transform="translate(122 42)">
        <rect x="1" y="36" width="64" height="75" rx="25" fill="#f5eee0" stroke="#28313b" strokeWidth="5" />
        <rect x="10" y="0" width="47" height="49" rx="18" fill="#f5eee0" stroke="#28313b" strokeWidth="5" />
        <path d="M17 15 Q34 7 50 16 L47 33 L19 33 Z" fill="#78a6b8" />
        <path d="M5 72 L-18 92 M62 70 L84 88 M18 106 L11 137 M49 106 L58 137" stroke="#f5eee0" strokeWidth="17" strokeLinecap="round" />
      </g>
      <path d="M208 81 L208 163" stroke="#4f413a" strokeWidth="5" />
      <path d="M210 84 L274 99 L210 126 Z" fill="#d95335" />
    </svg>
  );
}

export function RadioMoment() {
  return (
    <svg className="scene-object" viewBox="0 0 260 230" role="presentation">
      <rect x="35" y="65" width="190" height="126" rx="18" fill="#c9693e" stroke="#3c302b" strokeWidth="6" />
      <rect x="54" y="85" width="102" height="83" rx="8" fill="#f0d49a" stroke="#3c302b" strokeWidth="5" />
      <g stroke="#3c302b" strokeWidth="4"><path d="M68 104 H142 M68 120 H142 M68 136 H142 M68 152 H142" /></g>
      <circle cx="190" cy="103" r="16" fill="#f0d49a" stroke="#3c302b" strokeWidth="5" />
      <circle cx="190" cy="152" r="12" fill="#f0d49a" stroke="#3c302b" strokeWidth="5" />
      <path d="M69 62 L179 15" stroke="#3c302b" strokeWidth="5" strokeLinecap="round" />
      <g className="radio-waves" fill="none" stroke="#487887" strokeWidth="5" strokeLinecap="round">
        <path d="M196 48 Q224 27 247 51" /><path d="M205 32 Q231 13 253 31" />
      </g>
    </svg>
  );
}

export function Flask({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 230" role="presentation">
      <path d="M67 17 H112 M78 18 V89 L30 177 Q20 210 58 216 H125 Q161 207 147 177 L101 89 V18" fill="#d9ece3" stroke="#273e45" strokeWidth="7" strokeLinejoin="round" />
      <path d="M50 167 Q89 145 134 167 L148 194 Q145 215 121 217 H57 Q31 211 33 191 Z" fill="#4d9c98" opacity=".9" />
      <g className="flask-bubbles" fill="#f5eee0"><circle cx="83" cy="173" r="7" /><circle cx="111" cy="190" r="5" /><circle cx="70" cy="197" r="4" /></g>
    </svg>
  );
}
