import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import nav from "../../data/nav.json";
import { config } from "../config";
import { href, type Route } from "../router";
import { IconClose, IconHome, IconMenu, IconMoon, IconPlay, IconSearch, IconSun, IconSystem } from "../ui/icons";
import { Search } from "./Search";
import { applyTheme, nextTheme, readTheme, type ThemeChoice } from "./theme";

// Logo concept A, "Battlement": a rampart crowned by three merlons. The mark sits on the text
// baseline, so the wall's base and the underscore in the wordmark read as one line.
export function Mark() {
  return <svg class="brand-mark" viewBox="3 7 26 18" aria-hidden="true"><path fill="currentColor" d="M3 7h6v6h4.5V7h5v6H23V7h6v18H3z" /></svg>;
}
export function Brand() {
  const [name, rest] = config.displayName.split("_");
  return (
    <a class="brand" href={href("/")}>
      <Mark />
      <span>{rest !== undefined ? <>{name}<span class="us" aria-hidden="true" /><span class="sr-only">_</span>{rest}</> : name}</span>
    </a>
  );
}

function ThemeToggle() {
  const [t, setT] = useState<ThemeChoice>(readTheme());
  const label = t === "system" ? "Theme: system" : t === "light" ? "Theme: light" : "Theme: dark";
  return (
    <button class="icon-btn" type="button" title={`${label}. Change theme`} aria-label={`${label}. Change theme`}
      onClick={() => { const n = nextTheme(t); applyTheme(n); setT(n); }}>
      {t === "system" ? <IconSystem /> : t === "light" ? <IconSun /> : <IconMoon />}
    </button>
  );
}

function Nav({ route, open, onNavigate }: { route: Route; open: boolean; onNavigate: () => void }) {
  const current = route.name === "module" ? route.id : route.name === "home" ? "home" : "";
  return (
    <nav class="nav" id="site-nav" aria-label="Modules" data-open={open} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) onNavigate(); }}>
      <a class="n-home" href={href("/")} aria-current={current === "home" ? "page" : undefined}><IconHome />Command Center</a>
      <ul>
        {nav.modules.map((m) => (
          <li><a href={href(`/m/${m.id}`)} aria-current={current === m.id ? "page" : undefined}>
            <span class="n-label">{m.short}</span>
          </a></li>
        ))}
      </ul>
    </nav>
  );
}

export function Shell({ route, children }: { route: Route; children: ComponentChildren }) {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => { setNavOpen(false); }, [route]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setNavOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <div class="shell">
      <a class="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <header class="topbar">
        <button class="icon-btn menu-btn" type="button" aria-label={navOpen ? "Close navigation" : "Open navigation"} aria-expanded={navOpen} aria-controls="site-nav" onClick={() => setNavOpen(!navOpen)}>
          {navOpen ? <IconClose /> : <IconMenu />}
        </button>
        <Brand />
        <div class="grow"><Search open={searchOpen} onClose={() => setSearchOpen(false)} /></div>
        <button class="icon-btn search-toggle" type="button" aria-label="Search" onClick={() => setSearchOpen(!searchOpen)}><IconSearch /></button>
        <a class="btn btn-primary" href={href("/story/1")} aria-label="Guided tour"><IconPlay /><span class="run-label" aria-hidden="true">Guided tour</span></a>
        <ThemeToggle />
      </header>
      <Nav route={route} open={navOpen} onNavigate={() => setNavOpen(false)} />
      <div class="scrim" data-open={navOpen} onClick={() => setNavOpen(false)} />
      <main class="main" id="main" tabIndex={-1}>{children}</main>
      <footer class="footer">
        {config.showFooter && <span>{config.footerLine}</span>}
      </footer>
    </div>
  );
}
