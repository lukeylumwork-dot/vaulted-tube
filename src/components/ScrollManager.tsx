import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useCatalog } from "@/context/CatalogContext";

/** Opens each page at its top, or at the row its link names. Back and forward keep their place. */
export default function ScrollManager() {
  const { pathname, hash, key, state } = useLocation();
  const navigationType = useNavigationType();
  const { loading } = useCatalog();
  const handled = useRef<{ key: string; pathname: string }>();

  useEffect(() => {
    // A row can't be scrolled to until the library has loaded.
    if (loading || handled.current?.key === key) return;
    const previous = handled.current;
    handled.current = { key, pathname };
    if (previous && navigationType === "POP") return;
    if ((state as { keepScroll?: boolean } | null)?.keepScroll) return;

    const behavior = previous?.pathname === pathname ? "smooth" : "auto";
    const row = hash && document.getElementById(hash.slice(1));
    if (row) row.scrollIntoView?.({ behavior, block: "start" });
    else if (previous) window.scrollTo({ top: 0, behavior });
  }, [hash, key, loading, navigationType, pathname, state]);

  return null;
}
