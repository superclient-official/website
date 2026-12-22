"use client";

import { useEffect, useState } from "react";

type RotatingWordProps = {
  words: readonly string[];
  intervalMs?: number;
  className?: string;
};

export function RotatingWord({ words, intervalMs = 2200, className = "" }: RotatingWordProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % words.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, words.length]);

  return (
    <span className="inline-flex items-baseline">
      <span className={`rotating-word ${className}`} key={`${words[index]}-${index}`} aria-hidden="true">
        {words[index]}
      </span>
      <span className="sr-only">{words.join(", ")}</span>
    </span>
  );
}
