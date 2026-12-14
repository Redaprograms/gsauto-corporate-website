"use client";

import { Download } from "lucide-react";

/** Opens the browser's print window, where "Save as PDF" makes the PDF. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-xs border border-signal-600 bg-white px-5 text-sm font-medium text-signal-700 transition-colors hover:bg-signal-600 hover:text-white print:hidden">
      <Download aria-hidden="true" className="size-4" /> {label}
    </button>
  );
}
