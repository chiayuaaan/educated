import Link from "next/link";

type WorldNavProps = {
  current?: "intro" | "people" | "artwork" | "discover";
  light?: boolean;
};

export function WorldNav({ current = "intro", light = false }: WorldNavProps) {
  return (
    <header className={`world-nav ${light ? "world-nav--light" : ""}`}>
      <Link className="world-nav__brand" href="/" aria-label="Educated home">
        Educated<span>?</span>
      </Link>
      <nav className="world-nav__links" aria-label="Main learning areas">
        <Link
          href="/people"
          aria-current={current === "people" ? "page" : undefined}
        >
          People
        </Link>
        <Link
          href="/artwork"
          aria-current={current === "artwork" ? "page" : undefined}
        >
          Artwork
        </Link>
        <Link
          href="/discover"
          aria-current={current === "discover" ? "page" : undefined}
        >
          Time & place
        </Link>
        <span
          className="world-nav__notes"
          aria-disabled="true"
          title="Field notes will be added later"
        >
          Field notes ↗
        </span>
      </nav>
    </header>
  );
}
