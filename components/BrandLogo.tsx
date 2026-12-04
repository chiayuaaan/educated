import styles from "./BrandLogo.module.css";

/** Show the supplied logo without its large outer margins, preserving the source. */
export function BrandLogo({ light = false }: { light?: boolean }) {
  const variant = light ? "-light" : "";
  return (
    <picture
      className={`${styles.logo} ${light ? styles.light : ""}`}
      aria-hidden="true"
    >
      <source
        media="(max-width: 760px)"
        srcSet={`/brand/educated-stacked${variant}.webp`}
        width="1536"
        height="1024"
      />
      <img
        src={`/brand/educated-horizontal${variant}.webp`}
        width="2172"
        height="724"
        alt=""
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}
