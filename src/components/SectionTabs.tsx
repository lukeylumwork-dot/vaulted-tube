import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AllMenu from "@/components/AllMenu";
import { useCatalog } from "@/context/CatalogContext";
import { HOME_ROWS, useHomeSections } from "@/hooks/useHomeSections";
import { tabClass } from "@/lib/tabClass";

const PAGES = [
  { to: "/performers", detail: "/performer/", label: "Performers" },
  { to: "/tags", detail: "/tag/", label: "Categories" },
  { to: "/collections", detail: "/collection/", label: "Collections" },
];

/** The section of Home at the top of the screen. Undefined on other pages. */
function useCurrentSection(isHome: boolean, contents: unknown) {
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    if (!isHome) {
      setCurrent(undefined);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      const passed = [...document.querySelectorAll<HTMLElement>("[data-home-section]")].filter((section) => section.getBoundingClientRect().top <= line);
      setCurrent(passed.length ? passed[passed.length - 1].id : "featured");
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome, contents]);

  return current;
}

/** The header's second row: the rows on Home, then the pages. */
export default function SectionTabs() {
  const { pathname } = useLocation();
  const { loading } = useCatalog();
  const sections = useHomeSections();
  const current = useCurrentSection(pathname === "/", sections);
  const barRef = useRef<HTMLElement>(null);

  // Rows appear and go with the library. Loading shows them all, so the bar doesn't jump.
  const rows = HOME_ROWS.filter((row) => loading || sections.rows[row.id].length > 0);
  const links = [
    ...(loading || sections.featured ? [{ key: "featured", to: "/", label: "Featured", isActive: current === "featured" }] : []),
    ...rows.map((row) => ({ key: row.id, to: `/#${row.id}`, label: row.label, isActive: current === row.id })),
    ...PAGES.map((page) => ({ key: page.to, to: page.to, label: page.label, isActive: pathname === page.to || pathname.startsWith(page.detail) })),
  ];
  const activeKey = links.find((link) => link.isActive)?.key;

  // Keeps the current link in view where the row is too wide for the screen.
  useEffect(() => {
    const bar = barRef.current;
    const link = activeKey && bar?.querySelector<HTMLElement>(`[data-key="${activeKey}"]`);
    if (bar && link) bar.scrollTo?.({ left: link.offsetLeft - bar.clientWidth / 2 + link.clientWidth / 2, behavior: "smooth" });
  }, [activeKey]);

  return (
    <nav ref={barRef} aria-label="Main" className="scrollbar-none relative mx-auto flex max-w-[1800px] gap-5 overflow-x-auto px-[var(--page-x)] lg:gap-6">
      {links.map((link) => (
        <Link
          key={link.key}
          data-key={link.key}
          to={link.to}
          aria-current={link.isActive ? (link.to.startsWith("/#") || link.to === "/" ? "location" : "page") : undefined}
          className={`flex items-center ${tabClass(link.isActive)}`}
        >
          {link.label}
        </Link>
      ))}
      <AllMenu />
    </nav>
  );
}
