// ADDED (mobile nav): track a CSS media query. Reads it synchronously on first render so a phone never
// flashes the desktop sidebar. Where matchMedia doesn't exist (old browsers, tests) it returns `fallback`.
import { useEffect, useState } from "react";

// Tailwind's `lg` breakpoint: the sidebar shows from here up, the bottom tab bar below it
export const DESKTOP_QUERY = "(min-width: 1024px)";

const getMatch = (query, fallback) =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query).matches
    : fallback;

const useMediaQuery = (query, fallback = true) => {
  const [matches, setMatches] = useState(() => getMatch(query, fallback));

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    // Safari < 14 only has addListener
    if (mql.addEventListener) mql.addEventListener("change", onChange);
    else mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener("change", onChange);
      else mql.removeListener(onChange);
    };
  }, [query]);

  return matches;
};

export default useMediaQuery;
