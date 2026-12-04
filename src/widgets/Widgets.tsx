// Centrepiece widgets, one per module. Loaded as their own chunk.
// All values come from src/data/widgets.ts, which derives them from the generated data.
import { useEffect, useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { config } from "../config";
import type { ModuleData } from "../data/modules/build";
import { SEVS, SEV_WORD } from "../data/modules/build";
import { clusterTiles, frameworkScores, identityGraph, ruleMatrix, workloadView } from "../data/widgets";
import { href } from "../router";
import { Sev } from "../ui/chips";
import { prefersReducedMotion } from "../ui/useCountUp";

const findingHref = (module: string, id: string) => href(`/m/${module}?f=${id}`);

function Panel({ id, title, sub, children }: { id: string; title: string; sub: string; children: ComponentChildren }) {
  return (
    <section class="panel span-12 widget" aria-labelledby={`w-${id}`} data-panel={`widget-${id}`}>
      <div class="panel-head"><div><h2 id={`w-${id}`}>{title}</h2><p class="p-sub">{sub}</p></div></div>
      {children}
    </section>
  );
}

export function Widget({ id, d }: { id: string; d: ModuleData }) {
  switch (id) {
    case "cspm": return <Frameworks d={d} />;
    case "cwpp": return <Workloads d={d} />;
    case "ciem": return <IdentityGraph d={d} />;
    case "kspm": return <Clusters d={d} />;
    case "aspm": return <RuleMatrix d={d} />;
    default: return null;
  }
}

// CSPM
function Frameworks({ d }: { d: ModuleData }) {
  const w = useMemo(() => frameworkScores(d, config.seedVersion), [d]);
  const total = w.services.reduce((n, s) => n + s.value, 0) || 1;
  const half = Math.ceil(w.services.length / 2);
  return (
    <Panel id="cspm" title="Compliance by framework" sub="Share of passing checks per framework, and failing checks by service">
      <div class="w-two">
        <ul class="w-meters">{w.frameworks.map((f) => <li><span>{f.name}</span><span class="w-meter"><i style={{ width: `${f.score}%` }} /></span><b>{f.score}%</b></li>)}</ul>
        <div class="w-tree" role="img" aria-label={`Failing checks by service: ${w.services.map((s) => `${s.name} ${s.value}`).join(", ")}`}>
          {[w.services.slice(0, half), w.services.slice(half)].map((row) => {
            const rowTotal = row.reduce((n, s) => n + s.value, 0) || 1;
            return (
              <div class="w-tree-row" style={{ flexGrow: rowTotal / total }}>
                {row.map((s, i) => <span style={{ flexGrow: s.value || 0.0001, "--k": `${Math.round(18 + (s.value / Math.max(...w.services.map((x) => x.value), 1)) * 34)}%` }} data-i={i}><b>{s.name}</b>{s.value}</span>)}
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}

// KSPM
function Clusters({ d }: { d: ModuleData }) {
  const t = useMemo(() => clusterTiles(d), [d]);
  const filter = (ns: string) => dispatchEvent(new CustomEvent("aranz-filter", { detail: { where: ns } }));
  return (
    <Panel id="kspm" title="Clusters and namespaces" sub="Failing checks per namespace. Select a namespace to filter the findings table.">
      <div class="w-clusters">
        {t.clusters.map((c) => (
          <div class="w-cluster">
            <div class="w-cluster-head"><b class="mono">{c.id}</b><span class="w-meta">{c.nodes} nodes · v{c.version} · {c.total} failing</span></div>
            <div class="w-tiles">{c.namespaces.map((n) => (
              <button type="button" class="w-tile" style={{ "--k": `${Math.round((n.failures / t.max) * 42)}%` }} onClick={() => filter(n.ns)}>
                <span>{n.ns}</span><b>{n.failures}</b><span class="sr-only"> failing on {c.id}. Filter the table</span></button>
            ))}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// CWPP
function Workloads({ d }: { d: ModuleData }) {
  const w = useMemo(() => workloadView(d, config.seedVersion), [d]);
  const [shown, setShown] = useState(prefersReducedMotion() ? w.feed.length : 1);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) { setShown(w.feed.length); return; }
    setShown(1);
    const id = setInterval(() => setShown((n) => { if (n >= w.feed.length) { clearInterval(id); return n; } return n + 1; }), 1200);
    return () => clearInterval(id);
  }, [run]); // replays once per click; never loops
  return (
    <Panel id="cwpp" title="Images and runtime alerts" sub="Critical vulnerabilities per image, and runtime alerts as they arrived">
      <div class="w-two">
        <ul class="w-meters">{w.images.map((i) => <li><span class="mono">{i.tag}</span><span class="w-meter"><i class="crit" style={{ width: `${(i.critical / w.max) * 100}%` }} /></span><b>{i.critical}</b></li>)}</ul>
        <div>
          <ol class="w-feed" aria-label="Runtime alerts, oldest first">
            {w.feed.slice(0, shown).map((f) => (
              <li><span class="w-time">{f.minutesAgo} min ago</span><Sev s={f.severity} /><a href={findingHref("cwpp", f.id)}>{f.title}</a><span class="w-meta mono">{f.namespace}/{f.workload}</span></li>
            ))}
          </ol>
          {shown >= w.feed.length && !prefersReducedMotion() && <button class="link-btn" type="button" onClick={() => setRun(run + 1)}>Replay</button>}
        </div>
      </div>
    </Panel>
  );
}

// CIEM
function IdentityGraph({ d }: { d: ModuleData }) {
  const g = useMemo(() => identityGraph(d), [d]);
  const rowH = 44, h = Math.max(g.identities.length, g.rules.length) * rowH + 8;
  const yL = (i: number) => 24 + i * rowH, yR = (i: number) => 24 + i * rowH;
  return (
    <Panel id="ciem" title="Identity risk graph" sub="Identities and the permission risks their findings put on them. Thick red lines are critical or high.">
      <svg class="w-graph" viewBox={`0 0 720 ${h}`} role="img" aria-label={`Identity risk graph: ${g.edges.map((e) => `${e.from} to ${e.to}`).join("; ")}`}>
        {g.edges.map((e) => {
          const a = g.identities.findIndex((x) => x.id === e.from), b = g.rules.findIndex((x) => x.name === e.to);
          return <path class={e.risky ? "risky" : "edge"} d={`M250 ${yL(a)} C 360 ${yL(a)}, 360 ${yR(b)}, 470 ${yR(b)}`} />;
        })}
        {g.identities.map((x, i) => (
          <g><circle cx={250} cy={yL(i)} r={6} class="node" /><text x={238} y={yL(i) + 5} text-anchor="end">{x.id}{x.score !== null ? ` · ${x.score}` : ""}</text></g>
        ))}
        {g.rules.map((x, i) => (
          <g><rect x={466} y={yR(i) - 6} width={12} height={12} rx={2} class="node" /><text x={488} y={yR(i) + 5}>{x.name} · {x.findings}</text></g>
        ))}
      </svg>
      <ul class="w-graph-list">{g.edges.map((e) => <li><Sev s={e.severity} /><span class="mono">{e.from}</span> → {e.to}</li>)}</ul>
    </Panel>
  );
}

// ASPM
function RuleMatrix({ d }: { d: ModuleData }) {
  const m = useMemo(() => ruleMatrix(d, config.seedVersion), [d]);
  return (
    <Panel id="aspm" title="Findings by rule and severity" sub="Most common rules, split by severity, with totals">
      <div class="table-wrap" tabIndex={0} role="region" aria-label="Findings by rule and severity table">
        <table class="data w-heat">
          <thead><tr><th>Rule</th>{SEVS.map((s) => <th class="num">{SEV_WORD[s]}</th>)}<th class="num">Total</th></tr></thead>
          <tbody>
            {m.rows.map((r) => (
              <tr><td class="mono">{r.rule}</td>{r.bySev.map((v, j) => <td class="num" style={{ "--c": `var(--sev-${SEVS[j]})`, "--k": `${Math.round((v / m.max) * 40)}%` }}>{v}</td>)}<td class="num"><b>{r.total}</b></td></tr>
            ))}
            <tr class="w-totals"><td>Total</td>{m.sevTotals.map((v) => <td class="num">{v}</td>)}<td class="num"><b>{m.sevTotals.reduce((a, b) => a + b, 0)}</b></td></tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
