const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXTENDED_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹";

/** Keeps a code like "2-1" from reading "1-2" inside Arabic text where `<bdi>` cannot go (options, labels). */
export const ltrCode = (code: string) => `\u2066${code}\u2069`;

/** Converts Arabic-Indic and Persian digits to 0–9 so typed codes and phone numbers parse. */
export function toWesternDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : EXTENDED_ARABIC_INDIC.indexOf(d));
  });
}
