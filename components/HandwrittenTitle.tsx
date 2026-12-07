import { landingLetters } from "@/content/landing-handwriting";

export function HandwrittenTitle({ lines }: { lines: string[] }) {
  const rows = lines.map((line, row) => {
    let x = 5;
    const paths = Array.from(line).map((letter, i) => {
      if (letter === " ") {
        x += 14;
        return null;
      }
      const glyph = landingLetters[letter];
      if (!glyph) return null;
      const at = x;
      x += glyph[0] + 6;
      const rise = [0, -1.2, 1.1, -0.5, 1.8][i % 5];
      const angle = [-2, 1.7, -1, 2.1, 0.4][(i + row) % 5];
      return (
        <path
          key={i}
          d={glyph[1]}
          strokeWidth={[2.5, 2.8, 2.65, 2.9][i % 4]}
          transform={`translate(${at} ${row * 60 + 5 + rise}) rotate(${angle} 12 20)`}
        />
      );
    });
    return { paths, width: x };
  });
  return (
    <>
      <span className="sr-only">{lines.join(" ")}</span>
      <svg
        viewBox={`-6 -5 ${Math.max(...rows.map((r) => r.width)) + 12} ${lines.length * 60 + 3}`}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {rows.map((r) => r.paths)}
      </svg>
    </>
  );
}
