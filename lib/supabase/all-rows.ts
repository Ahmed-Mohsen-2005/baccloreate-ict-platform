type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
const SIZE = 1000; // Supabase never returns more than this at once, and does not say that it cut the list.

/** Every row of a list that can grow past 1000. The query needs a stable order. */
export async function allRows<T>(page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += SIZE) {
    const { data, error } = await page(from, from + SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data ?? []).length < SIZE) return rows;
  }
}
