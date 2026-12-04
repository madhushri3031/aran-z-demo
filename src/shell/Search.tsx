import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import nav from "../../data/nav.json";
import { navigate } from "../router";
import { IconSearch } from "../ui/icons";

interface Hit { key: string; title: string; meta: string; path: string; }
type Full = typeof import("../../data/modules.json");
let full: Promise<Full> | null = null;
const loadFull = () => (full ??= import("../../data/modules.json").then((m) => (m as unknown as { default: Full }).default));

export function Search({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [caps, setCaps] = useState<Hit[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea, select");
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  const warm = () => loadFull().then((d) => setCaps(d.modules.flatMap((m) => m.capabilities.map((c) => ({
    key: `${m.id}-${c.seq}`, title: c.name, meta: `Capability in ${m.short}`, path: `/m/${m.id}` })))));

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const mods = nav.modules.filter((m) => `${m.short} ${m.name}`.toLowerCase().includes(s))
      .map((m) => ({ key: m.id, title: m.name, meta: "Module", path: `/m/${m.id}` }));
    const c = caps.filter((h) => h.title.toLowerCase().includes(s)).slice(0, 12);
    return [...mods, ...c].slice(0, 16);
  }, [q, caps]);

  const go = (h: Hit) => { navigate(h.path); setQ(""); input.current?.blur(); onClose(); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && hits[active]) { e.preventDefault(); go(hits[active]); }
    else if (e.key === "Escape") { setQ(""); input.current?.blur(); onClose(); }
  };
  const showList = focused && q.trim().length > 0;

  return (
    <div class="search" data-open={open} role="search">
      <span class="s-icon"><IconSearch /></span>
      <label class="sr-only" for="global-search">Search modules and capabilities</label>
      <input id="global-search" ref={input} type="search" autocomplete="off" placeholder="Search modules and capabilities"
        {...({ role: "combobox" } as object)} aria-expanded={showList} aria-controls="search-results" aria-autocomplete="list"
        aria-activedescendant={showList && hits[active] ? `sr-${hits[active].key}` : undefined}
        value={q} onInput={(e) => { setQ((e.target as HTMLInputElement).value); setActive(0); }}
        onFocus={() => { setFocused(true); if (!caps.length) warm(); }} onBlur={() => setTimeout(() => setFocused(false), 150)} onKeyDown={onKeyDown} />
      <kbd aria-hidden="true">/</kbd>
      {showList && (
        <ul class="search-results" id="search-results" role="listbox" aria-label="Search results">
          {hits.length === 0 && <li class="r-empty" role="option" aria-selected="false">No module or capability matches "{q}".</li>}
          {hits.map((h, i) => (
            <li id={`sr-${h.key}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); go(h); }}>
              <span class="r-title">{h.title}</span><span class="r-meta">{h.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
