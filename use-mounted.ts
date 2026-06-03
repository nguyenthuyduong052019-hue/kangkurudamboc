import { useEffect, useState } from "react";

/**
 * Returns true after first client-side mount.
 * Use to gate rendering of UI that depends on browser-only state
 * (theme, localStorage, window.location) to avoid SSR hydration mismatches.
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}