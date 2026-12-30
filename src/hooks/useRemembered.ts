import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const remembered = new Map<string, unknown>();

/** State that is still there when the owner comes back to the page with the Back button. */
export function useRemembered<T>(name: string, initial: T) {
  const key = `${useLocation().key}:${name}`;
  const [value, setValue] = useState<T>(() => (remembered.has(key) ? remembered.get(key) as T : initial));
  useEffect(() => { remembered.set(key, value); }, [key, value]);
  return [value, setValue] as const;
}
