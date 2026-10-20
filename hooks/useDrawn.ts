import { useEffect, useState } from "react";

/**
 * False on the first paint, true one frame later. Charts start empty and
 * animate to their value once, instead of appearing already filled — and the
 * server render (which has no frame) stays the empty, stable version.
 */
export function useDrawn(): boolean {
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return drawn;
}
