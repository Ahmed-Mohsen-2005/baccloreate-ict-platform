/** What a server action tells the screen, so every save can say honestly whether it worked. */
export type ActionResult = { ok: boolean; /** Said instead of the usual "done" when the step stopped part of the way. */ notice?: string };

export function result(error: { message: string } | null | undefined, where: string): ActionResult {
  if (error) console.error(`[${where}]`, error.message);
  return { ok: !error };
}
