// Findings table for the module template: search, sort, three filters, optional columns, and a detail drawer.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Finding, FindingStatus } from "../../data/modules/build";
import { SEVS, STATUSES } from "../../data/modules/build";
import type { Cols } from "../../data/modules/types";
import { INCIDENT, INCIDENT_FINDINGS } from "../../data/incident";
import { href, navigate } from "../../router";
import { Sev } from "../../ui/chips";
import { IconClose, IconSearch } from "../../ui/icons";
import nav from "../../../data/nav.json";

type Key = "severity" | "title" | "resource" | "where" | "status" | "id" | "extra" | "firstSeen";
const OPTIONAL: Key[] = ["id", "extra", "firstSeen"];
const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const shortOf = Object.fromEntries(nav.modules.map((m) => [m.id, m.short]));

function StatusTag({ s }: { s: FindingStatus }) {
  return <span class={`fstatus fs-${s.toLowerCase().replace(/ /g, "-")}`}>{s}</span>;
}

// In story mode the page is driven by the stepper: rows open the drawer in place and the drawer is not modal.
export interface DrawerControl { open: (id: string) => void; close: () => void }

export function Findings({ moduleId, cols, rows, openId, control }: { moduleId: string; cols: Cols; rows: Finding[]; openId?: string; control?: DrawerControl }) {
  const [q, setQ] = useState("");
  const [sev, setSev] = useState("");
  const [status, setStatus] = useState("");
  const [where, setWhere] = useState("");
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "severity", dir: 1 });
  const [shown, setShown] = useState<Set<Key>>(new Set());
  const opener = useRef<HTMLElement | null>(null);

  const label: Record<Key, string> = { severity: "Severity", title: cols.title, resource: cols.res, where: cols.where, status: "Status", id: "ID", extra: cols.extra, firstSeen: "First seen" };
  const whereValues = useMemo(() => [...new Set(rows.map((r) => r.where.replace(/:\d+$/, "")))].sort(), [rows]);
  const visible: Key[] = ["severity", "title", "resource", "where", ...OPTIONAL.filter((k) => shown.has(k)), "status"];

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out = rows.filter((r) => (!sev || r.severity === sev) && (!status || r.status === status) && (!where || r.where.replace(/:\d+$/, "") === where)
      && (!s || `${r.id} ${r.title} ${r.resource} ${r.where} ${r.extra}`.toLowerCase().includes(s)));
    const val = (r: Finding, k: Key) => (k === "severity" ? SEVS.indexOf(r.severity) : k === "status" ? STATUSES.indexOf(r.status) : r[k]);
    return out.sort((a, b) => {
      const x = val(a, sort.key), y = val(b, sort.key);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || SEVS.indexOf(a.severity) - SEVS.indexOf(b.severity);
    });
  }, [rows, q, sev, status, where, sort]);

  // A widget (KSPM namespace tiles) can set the module-specific filter.
  useEffect(() => {
    const on = (e: Event) => {
      const v = (e as CustomEvent<{ where: string }>).detail.where;
      setWhere(v);
      document.getElementById("findings-title")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    };
    addEventListener("aranz-filter", on);
    return () => removeEventListener("aranz-filter", on);
  }, []);

  const open = rows.find((r) => r.id === openId);
  const openRow = (r: Finding, el: HTMLElement) => { opener.current = el; if (control) control.open(r.id); else navigate(`/m/${moduleId}?f=${r.id}`); };
  const close = () => { if (control) control.close(); else navigate(`/m/${moduleId}`); requestAnimationFrame(() => opener.current?.focus()); };
  const reset = () => { setQ(""); setSev(""); setStatus(""); setWhere(""); };
  const filtered = q || sev || status || where;

  return (
    <section class="panel span-12" aria-labelledby="findings-title">
      <div class="panel-head">
        <div><h2 id="findings-title">Findings</h2><p class="p-sub">Select a row for details and the fix.</p></div>
        <details class="col-menu">
          <summary class="link-btn">Columns</summary>
          <div class="col-pop" role="group" aria-label="Optional columns">
            {OPTIONAL.map((k) => (
              <label><input type="checkbox" checked={shown.has(k)} onChange={() => { const n = new Set(shown); n.has(k) ? n.delete(k) : n.add(k); setShown(n); }} />{label[k]}</label>
            ))}
          </div>
        </details>
      </div>
      <div class="filters">
        <div class="f-search"><span class="s-icon"><IconSearch /></span>
          <label class="sr-only" for={`fq-${moduleId}`}>Search findings</label>
          <input id={`fq-${moduleId}`} type="search" placeholder="Search findings" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        </div>
        <label class="f-sel"><span>Severity</span><select value={sev} onChange={(e) => setSev((e.target as HTMLSelectElement).value)}><option value="">All</option>{SEVS.map((s) => <option value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></label>
        <label class="f-sel"><span>Status</span><select value={status} onChange={(e) => setStatus((e.target as HTMLSelectElement).value)}><option value="">All</option>{STATUSES.map((s) => <option>{s}</option>)}</select></label>
        <label class="f-sel"><span>{cols.where}</span><select value={where} onChange={(e) => setWhere((e.target as HTMLSelectElement).value)}><option value="">All</option>{whereValues.map((w) => <option>{w}</option>)}</select></label>
        <span class="f-count" role="status">{list.length === rows.length ? `${rows.length} findings` : `${list.length} of ${rows.length} findings`}</span>
        {filtered && <button class="link-btn" type="button" onClick={reset}>Clear filters</button>}
      </div>
      <div class="table-wrap" tabIndex={0} role="region" aria-label="Findings table">
        <table class="data findings">
          <thead><tr>{visible.map((k) => (
            <th aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : undefined} class={`c-${k}`}>
              <button type="button" class="th-sort" onClick={() => setSort({ key: k, dir: sort.key === k ? (-sort.dir as 1 | -1) : 1 })}>
                {label[k]}<span class="sort-i" aria-hidden="true">{sort.key === k ? (sort.dir === 1 ? "↑" : "↓") : ""}</span>
              </button>
            </th>))}</tr></thead>
          <tbody>
            {list.map((r) => (
              <tr class={r.incident ? "on-path" : ""} data-finding={r.id} aria-selected={r.id === openId} onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) openRow(r, e.currentTarget.querySelector("button.row-link") as HTMLElement); }}>
                {visible.map((k) => k === "severity" ? <td><Sev s={r.severity} /></td>
                  : k === "title" ? <td class="c-title"><button type="button" class="row-link" onClick={(e) => openRow(r, e.currentTarget)}>{r.title}</button>{r.incident && <span class="path-tag" title={`Part of ${INCIDENT.id}`}>{INCIDENT.id}</span>}</td>
                  : k === "status" ? <td><StatusTag s={r.status} /></td>
                  : k === "firstSeen" ? <td class="nowrap">{fmtDate(r.firstSeen)}</td>
                  : <td class={k === "id" || k === "resource" ? "mono c-res" : k === "where" ? "c-where" : ""}>{r[k]}</td>)}
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={visible.length} class="empty">No findings match these filters. <button class="link-btn" type="button" onClick={reset}>Clear filters</button></td></tr>}
          </tbody>
        </table>
      </div>
      {open && <Drawer moduleId={moduleId} f={open} cols={cols} rows={rows} onClose={close} modal={!control} />}
    </section>
  );
}

function Drawer({ moduleId, f, cols, rows, onClose, modal }: { moduleId: string; f: Finding; cols: Cols; rows: Finding[]; onClose: () => void; modal: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!modal) return; // story mode: the stepper keeps focus and owns Escape
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      if (e.key === "Tab" && panel.current) { // keep focus inside the dialog
        const items = [...panel.current.querySelectorAll<HTMLElement>("a[href], button")];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [f.id]);

  const related = f.related.map((id) => {
    const local = rows.find((r) => r.id === id);
    if (local) return { id, title: local.title, module: "", sev: local.severity };
    const inc = INCIDENT_FINDINGS.find((x) => x.id === id);
    return inc ? { id, title: inc.title, module: inc.module, sev: inc.severity } : null;
  }).filter((x) => x !== null);
  const moduleOf = (r: { module: string }) => r.module || moduleId;

  return (
    <>
      {modal && <div class="drawer-scrim" onClick={onClose} />}
      <div class={`drawer${modal ? "" : " drawer-story"}`} ref={panel} role={modal ? "dialog" : "region"} aria-modal={modal ? "true" : undefined} aria-labelledby="dr-title">
        <div class="dr-head">
          <div class="dr-meta"><Sev s={f.severity} /><StatusTag s={f.status} /><span class="mono dr-id">{f.id}</span></div>
          <button ref={closeBtn} class="icon-btn" type="button" aria-label="Close details" onClick={onClose}><IconClose /></button>
        </div>
        <h2 id="dr-title">{f.title}</h2>
        {f.incident && <p class="dr-path">Part of incident <a class="path-link" href={href("/story/1")}>{INCIDENT.id} {INCIDENT.name}</a></p>}
        <dl class="dr-facts">
          <dt>{cols.res}</dt><dd class="mono">{f.resource}</dd>
          <dt>{cols.where}</dt><dd>{f.where}</dd>
          <dt>{cols.extra}</dt><dd>{f.extra}</dd>
          <dt>First seen</dt><dd>{fmtDate(f.firstSeen)}</dd>
        </dl>
        <h3>What we found</h3>
        <p>{f.found}</p>
        <h3>How to fix</h3>
        <p>{f.fix}</p>
        <h3>Related findings</h3>
        {related.length ? (
          <ul class="dr-related">
            {related.map((r) => (
              <li><a href={href(`/m/${moduleOf(r)}?f=${r.id}`)}><Sev s={r.sev} /><span><b>{r.title}</b><span class="mono">{r.module ? `${shortOf[r.module]} · ` : ""}{r.id}</span></span></a></li>
            ))}
          </ul>
        ) : <p class="muted">None.</p>}
      </div>
    </>
  );
}
