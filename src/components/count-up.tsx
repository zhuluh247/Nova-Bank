"use client";

import { useEffect, useRef, useState } from "react";
import { fmtUSD } from "@/lib/money";

export function CountUp({
  cents,
  duration = 900,
  className,
}: {
  cents: number;
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(cents);
  const prev = useRef(cents);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const from = prev.current;
    const to = cents;
    prev.current = cents;
    if (from === to || reduced.current) {
      setDisplay(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cents, duration]);

  return (
    <span className={className} suppressHydrationWarning>
      {fmtUSD(display)}
    </span>
  );
}
