"use client";

import { Check, Share } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ShareAction({ url, title, labels }: { url: string; title: string; labels: { share: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={share}
        className="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-fog-300 bg-knockout text-[15px] font-bold text-navy-900 transition-colors hover:bg-fog-100"
      >
        <Share aria-hidden="true" className="size-[18px] flex-none" strokeWidth={2} />
        {labels.share}
      </button>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center">
        {copied ? (
          <span className="enter-toast flex h-11 items-center gap-2 rounded-xl bg-navy-900 px-[18px] text-[15px] font-semibold text-knockout">
            <Check aria-hidden="true" className="size-[18px] flex-none text-success" strokeWidth={2} />
            {labels.copied}
          </span>
        ) : null}
      </div>
    </>
  );
}
