/** Visible area of each drawing (public/brand/logo-ar.svg, logo-en.svg). `mark` is the symbol alone, `name` adds the words, `full` adds the tagline. */
const VIEW = {
  ar: { mark: [50, 60, 655, 810], name: [50, 60, 1665, 810], full: [50, 60, 1665, 810] },
  en: { mark: [40, 55, 635, 640], name: [40, 55, 1700, 640], full: [40, 55, 1700, 775] },
} as const;
const PARTS = { mark: ["mark"], name: ["mark", "word"], full: ["mark", "word", "tag"] } as const;

/**
 * The platform's logo in the reader's language. Its colours come from the --logo-* tokens, so one file serves both themes.
 * `label` is what a screen reader hears; leave it out when the name is already written beside it. Size it by height.
 */
export function BrandLogo({ locale, variant = "name", label, className = "h-12" }: { locale: string; variant?: keyof typeof PARTS; label?: string; className?: string }) {
  const lang = locale === "ar" ? "ar" : "en";
  const [x, y, w, h] = VIEW[lang][variant];
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} style={{ aspectRatio: `${w} / ${h}` }} className={`w-auto shrink-0 ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {PARTS[variant].map((part) => <use key={part} href={`/brand/logo-${lang}.svg#${lang}-${part}`} />)}
    </svg>
  );
}
