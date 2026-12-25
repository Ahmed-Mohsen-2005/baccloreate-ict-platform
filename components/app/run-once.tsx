"use client";

import { useEffect, useRef } from "react";

/** Tells the server that a person really opened this page. Link previews and prefetching do not run it. */
export function RunOnce({ action }: { action: () => Promise<unknown> }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    action().catch(() => {}); // not worth an error on screen; the next visit tries again
  }, [action]);
  return null;
}
