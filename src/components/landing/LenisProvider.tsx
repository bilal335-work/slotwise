"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.16,
      wheelMultiplier: 1.45,
      autoRaf: true,
      respectReducedMotion: false,
    });

    return () => {
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
