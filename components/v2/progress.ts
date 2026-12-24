"use client";

import { useSyncExternalStore } from "react";

/** Prototype progress: lives only in this browser (no account, no database). */
export type DemoProgress = { steps: string[]; mastery: number | null };

const KEY = "v2-demo-progress";
const EMPTY: DemoProgress = { steps: [], mastery: null };
const listeners = new Set<() => void>();
let cache: DemoProgress | null = null;

function read(): DemoProgress {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<DemoProgress> | null;
    cache = v && Array.isArray(v.steps) ? { steps: v.steps.map(String), mastery: typeof v.mastery === "number" ? v.mastery : null } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: DemoProgress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private window: progress still works until the tab closes.
  }
  listeners.forEach((l) => l());
}

export function completeStep(step: string) {
  const now = read();
  if (!now.steps.includes(step)) write({ ...now, steps: [...now.steps, step] });
}

export function saveMastery(mastery: number) {
  const now = read();
  write({ steps: now.steps.includes("lesson") ? now.steps : [...now.steps, "lesson"], mastery });
}

export function resetDemo() {
  write(EMPTY);
}

export function useDemoProgress(): DemoProgress {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => EMPTY,
  );
}
