const A = 65;

/** Caesar shift over A-Z (case kept, everything else unchanged). A negative key decrypts. */
export function caesar(text: string, key: number): string {
  return text.replace(/[a-z]/gi, (ch) => {
    const upper = ch.toUpperCase();
    const out = String.fromCharCode(A + ((((upper.charCodeAt(0) - A + key) % 26) + 26) % 26));
    return ch === upper ? out : out.toLowerCase();
  });
}
