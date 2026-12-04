import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { readTokens, type ChartTokens } from "./tokens";

type EChartsModule = typeof import("./echarts").default;
type Instance = ReturnType<EChartsModule["init"]>;
let loader: Promise<EChartsModule> | null = null;
const loadECharts = () => (loader ??= import("./echarts").then((m) => m.default));

export interface TableView { columns: string[]; rows: (string | number)[][]; }

interface Props {
  option: (t: ChartTokens) => object;
  label: string; // accessible summary
  table: TableView; // the same data as a table
  height?: number;
  onClick?: (params: { dataIndex: number; name: string; seriesIndex: number }) => void;
  overlay?: ComponentChildren;
  showTable?: boolean;
}

export function Chart({ option, label, table, height = 260, onClick, overlay, showTable = false }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const inst = useRef<Instance | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (showTable) return;
    let disposed = false;
    let ro: ResizeObserver | undefined;
    const render = () => inst.current?.setOption(option(readTokens()) as never, true);
    const onTheme = () => render();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    loadECharts().then((echarts) => {
      if (disposed || !el.current) return;
      inst.current = echarts.init(el.current, undefined, { renderer: "svg" });
      render();
      if (onClick) inst.current.on("click", (p) => onClick(p as never));
      ro = new ResizeObserver(() => inst.current?.resize());
      ro.observe(el.current);
      addEventListener("aranz-theme", onTheme);
      mq.addEventListener("change", onTheme);
    }).catch(() => setFailed(true));
    return () => {
      disposed = true;
      ro?.disconnect();
      removeEventListener("aranz-theme", onTheme);
      mq.removeEventListener("change", onTheme);
      inst.current?.dispose();
      inst.current = null;
    };
  }, [showTable]);

  if (showTable) {
    return (
      <div class="table-wrap" tabIndex={0} role="region" aria-label={`${label} (table)`}>
        <table class="data">
          <caption class="sr-only">{label}</caption>
          <thead><tr>{table.columns.map((c, i) => <th class={i ? "num" : ""}>{c}</th>)}</tr></thead>
          <tbody>{table.rows.map((r) => <tr>{r.map((c, i) => <td class={i ? "num" : ""}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return (
    <div class="donut-wrap" style={{ "--chart-h": `${height}px` }}>
      {failed ? <div class="chart-fallback">Chart could not render. Use "View as table".</div>
        : <div ref={el} class="chart" role="img" aria-label={label} />}
      {overlay}
    </div>
  );
}

// Panel with a title and a chart/table toggle (dataviz: every chart has a table view).
export function ChartPanel(props: Omit<Props, "showTable"> & { title: string; sub?: string; class?: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section class={`panel ${props.class ?? ""}`} aria-label={props.title} data-chart={props.title}>
      <div class="panel-head">
        <div><h2>{props.title}</h2>{props.sub && <p class="p-sub">{props.sub}</p>}</div>
        <button class="link-btn" type="button" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? "View as chart" : "View as table"}</button>
      </div>
      <Chart {...props} showTable={asTable} />
    </section>
  );
}
