"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's saved vehicles (vehicle slugs), kept in localStorage on their
 * device. Read with useSyncExternalStore, so every heart button, the header
 * counter and the saved-vehicles page update together, also across tabs.
 */

const STORAGE_KEY = "gsauto-shortlist";
const EVENT = "gsauto-shortlist-change";
const EMPTY: string[] = [];

let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY;
  }
  // Same string, same array: useSyncExternalStore needs a stable snapshot.
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string").slice(0, 100) : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function write(list: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Private browsing without storage: the list simply is not kept.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Saved vehicle slugs, most recently saved first. Empty on the server. */
export function useShortlist(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(slug: string) {
  const list = read();
  write(list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list]);
}

export function removeSaved(slug: string) {
  write(read().filter((s) => s !== slug));
}

export function clearSaved() {
  write([]);
}
