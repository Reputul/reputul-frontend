// ADDED (mobile nav): boolean state remembered in localStorage, so the sidebar's collapsed state
// survives page changes and reloads. Storage errors (private mode, quota) fall back to plain state.
import { useCallback, useState } from "react";

export const SIDEBAR_COLLAPSED_KEY = "reputul.sidebarCollapsed";

const read = (key, initial) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? initial : raw === "true";
  } catch {
    return initial;
  }
};

const usePersistentBoolean = (key, initial = false) => {
  const [value, setValue] = useState(() => read(key, initial));

  const update = useCallback(
    (next) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        try {
          window.localStorage.setItem(key, String(resolved));
        } catch {
          // ignore: the value still applies for this page view
        }
        return resolved;
      });
    },
    [key]
  );

  return [value, update];
};

export default usePersistentBoolean;
