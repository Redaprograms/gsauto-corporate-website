"use client";

import { useSyncExternalStore } from "react";
import { BASE_CURRENCY, isCurrency, type CurrencyCode, type Rates } from "@/lib/currency";

/**
 * Client-side currency preference (localStorage) and exchange rates
 * (fetched once from /api/rates). Both are external stores read with
 * useSyncExternalStore, so server HTML always renders USD and every
 * component updates together after hydration.
 */

const STORAGE_KEY = "gsauto-currency";
const EVENT = "gsauto-currency-change";

function readCurrency(): CurrencyCode {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isCurrency(value) ? value : BASE_CURRENCY;
  } catch {
    return BASE_CURRENCY;
  }
}

function subscribeCurrency(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useCurrency(): CurrencyCode {
  return useSyncExternalStore(subscribeCurrency, readCurrency, () => BASE_CURRENCY);
}

export function setCurrency(code: CurrencyCode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  window.dispatchEvent(new Event(EVENT));
}

// ---------------------------------------------------------------------------

let rates: Rates | null = null;
let requested = false;
const listeners = new Set<() => void>();

function subscribeRates(onChange: () => void) {
  listeners.add(onChange);
  if (!requested) {
    requested = true;
    fetch("/api/rates")
      .then((res) => (res.ok ? res.json() : { rates: null }))
      .then((body: { rates: Rates | null }) => {
        rates = body.rates;
        listeners.forEach((l) => l());
      })
      .catch(() => {
        /* keep USD */
      });
  }
  return () => listeners.delete(onChange);
}

export function useRates(): Rates | null {
  return useSyncExternalStore(
    subscribeRates,
    () => rates,
    () => null,
  );
}
