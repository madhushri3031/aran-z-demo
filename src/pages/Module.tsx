// Generic module page. Loaded as its own chunk on first visit to any module.
// Order: header, KPI tiles, centrepiece widget, chart grid, findings table, capabilities.
import { useEffect, useMemo, useState } from "preact/hooks";
import full from "../../data/modules.json";
import nav from "../../data/nav.json";
import { config } from "../config";
import { moduleHealth } from "../data/home";
import { buildModule, type Kpi, type ModuleData } from "../data/modules/build";
import { WIDGET_MODULES } from "../data/widgets";
import { ChartPanel } from "../charts/Chart";
import { viewOf } from "../charts/views";
import { useCountUp } from "../ui/useCountUp";
import { Findings, type DrawerControl } from "./module/Findings";
import { NotFound } from "./Stubs";

function KpiTile({ k }: { k: Kpi }) {
  const shown = useCountUp(k.value, 900, k.digits);
  const unit = k.unit;
  const good = k.delta === null ? null : k.goodWhenDown ? k.delta < 0 : k.delta > 0;
  const d = k.delta ?? 0;
  const deltaText = `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toLocaleString("en-GB", { maximumFractionDigits: k.digits })}${unit.trim() === "%" ? " pts" : unit}`;
  return (
    <div class="panel kpi span-3 mod-kpi" data-kpi={k.label}>
      <span class="k-label">{k.label}</span>
      <span class="k-value">{shown}{unit && <small>{unit}</small>}</span>
      <span class="k-sub">{k.delta !== null && <><span class={`delta ${good ? "good" : "bad"}`}>{deltaText}</span> </>}{k.sub}</span>
    </div>
  );
}

// The capabilities listed for this module, in order.
function Capabilities({ caps }: { caps: { seq: number; name: string }[] }) {
  return (
    <section class="panel span-12" aria-labelledby="caps-title">
      <div class="panel-head">
        <div>
          <h2 id="caps-title">Capabilities</h2>
          <p class="p-sub">The {caps.length} capabilities in this module, in order.</p>
        </div>
      </div>
      <ol class="caps">
        {caps.map((c) => (
          <li><span class="cap-seq">{c.seq}</span><span class="cap-name">{c.name}</span></li>
        ))}
      </ol>
    </section>
  );
}

// Centrepiece widgets load as their own chunk.
type WidgetT = typeof import("../widgets/Widgets").Widget;
let widgetChunk: Promise<WidgetT> | null = null;
const loadWidget = () => (widgetChunk ??= import("../widgets/Widgets").then((m) => m.Widget));
const HAS_WIDGET = new Set<string>(WIDGET_MODULES);

function Centrepiece({ id, d }: { id: string; d: ModuleData }) {
  const [W, setW] = useState<WidgetT | null>(null);
  useEffect(() => { loadWidget().then((w) => setW(() => w)).catch(() => setW(null)); }, []);
  return W ? <W id={id} d={d} /> : <div class="panel span-12 widget-loading" aria-busy="true" />;
}

export function ModulePage({ id, finding, control }: { id: string; finding?: string; control?: DrawerControl }) {
  const navMod = nav.modules.find((m) => m.id === id);
  const m = full.modules.find((x) => x.id === id);
  const d = useMemo(() => navMod && buildModule({ id, short: navMod.short, archetype: navMod.archetype,
    seedVersion: config.seedVersion, demoDate: config.demoDate, open: moduleHealth(navMod).open }), [id]);
  if (!navMod || !m || !d) return <NotFound path={`/m/${id}`} />;

  // Two charts per row when they pair up evenly, otherwise three.
  const span = d.charts.length % 2 === 0 ? "span-6" : "span-4";

  return (
    <>
      <header class="page-head mod-head">
        <div>
          <h1>{m.name}</h1>
          <p class="sub">{m.purpose}</p>
        </div>
      </header>

      <div class="grid">
        {d.kpis.map((k) => <KpiTile k={k} />)}
        {HAS_WIDGET.has(id) && <Centrepiece id={id} d={d} />}

        {d.charts.map((c) => {
          const v = viewOf(c);
          return (
            <ChartPanel class={span} title={c.spec.t} sub={c.spec.s} label={v.label} table={v.table} option={v.option} height={v.height}
              overlay={c.spec.k === "sev" && v.total !== undefined ? <div class="donut-center" aria-hidden="true"><b>{v.total.toLocaleString("en-GB")}</b><span>open</span></div> : undefined} />
          );
        })}

        <Findings moduleId={id} cols={d.cols} rows={d.findings} openId={finding} control={control} />
        <Capabilities caps={m.capabilities} />
      </div>
    </>
  );
}
