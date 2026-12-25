/** Vercel names the public address itself, so a wrong setting cannot send parents to a preview that asks for a Vercel account. */
export function publicSiteUrl(production: string | undefined, configured: string): string {
  return (production ? `https://${production}` : configured).replace(/\/+$/, "");
}
