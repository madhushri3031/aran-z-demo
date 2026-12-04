// ECharts options, table views and spoken summaries for every chart type the module template uses.
import type { Chart } from "../data/modules/build";
import { SEVS, SEV_WORD } from "../data/modules/build";
import { axisCommon, base, type ChartTokens } from "./tokens";
import type { TableView } from "./Chart";

export interface ChartView { option: (t: ChartTokens) => object; table: TableView; label: string; height: number; total?: number }

const fmt = (v: number) => v.toLocaleString("en-GB");
const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const clip = (s: string, n = 22) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// Severity series keep their severity colour; everything else takes the categorical order.
function seriesColour(name: string, i: number, t: ChartTokens): string {
  const sev = SEVS.find((s) => SEV_WORD[s] === name);
  return sev ? t.sev[sev] : t.cat[i % t.cat.length];
}
const legend = (t: ChartTokens) => ({ bottom: 0, left: 0, icon: "roundRect", itemWidth: 10, itemHeight: 10, itemGap: 14, textStyle: { color: t.ink2, fontSize: 13, fontFamily: t.font } });
const itemTip = (t: ChartTokens, unit = "") => ({ ...base(t).tooltip, trigger: "item", valueFormatter: (v: number) => `${fmt(v)}${unit}` });

export function viewOf(c: Chart): ChartView {
  const s = c.spec;
  switch (s.k) {
    case "sev": {
      const v = (c as Extract<Chart, { values: number[]; spec: { k: "sev" } }>).values;
      const total = v.reduce((a, b) => a + b, 0);
      return {
        height: 230, total,
        label: `${s.t}: ${SEVS.map((x, i) => `${v[i]} ${x}`).join(", ")}`,
        table: { columns: ["Severity", "Open"], rows: SEVS.map((x, i) => [SEV_WORD[x], v[i]]) },
        option: (t) => ({ ...base(t), tooltip: { ...itemTip(t), formatter: (p: { name: string; value: number; percent: number }) => `${p.name}: <b>${fmt(p.value)}</b> (${p.percent}%)` },
          series: [{ type: "pie", radius: ["60%", "84%"], padAngle: 1.5, itemStyle: { borderRadius: 3, borderColor: t.surface, borderWidth: 2 }, label: { show: false }, emphasis: { scale: false },
            data: SEVS.map((x, i) => ({ name: SEV_WORD[x], value: v[i], itemStyle: { color: t.sev[x] } })) }] }),
      };
    }
    case "bar": {
      const { cats, values } = c as Extract<Chart, { cats: string[] }>;
      const horizontal = cats.some((x) => x.length > 8);
      const unit = s.u ?? "";
      return {
        height: horizontal ? Math.max(200, cats.length * 34 + 16) : 240,
        label: `${s.t}: ${cats.map((x, i) => `${x} ${values[i]}${unit}`).join(", ")}`,
        table: { columns: [s.t.startsWith("Most") ? "Item" : "Category", "Count"], rows: cats.map((x, i) => [x, values[i]]) },
        option: (t) => {
          const cat = { type: "category", data: horizontal ? cats.slice().reverse() : cats, ...axisCommon(t), axisLine: { show: false }, splitLine: { show: false },
            axisLabel: { ...axisCommon(t).axisLabel, color: t.ink2, formatter: (x: string) => clip(x) } };
          const val = { type: "value", ...axisCommon(t), axisLine: { show: false }, axisLabel: { show: !horizontal, color: t.muted }, splitLine: { show: !horizontal, lineStyle: { color: t.grid } } };
          return { ...base(t), tooltip: { ...itemTip(t, unit), trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: t.grid + "66" } } },
            grid: { left: 8, right: horizontal ? 40 : 8, top: 8, bottom: 4, containLabel: true },
            xAxis: horizontal ? val : cat, yAxis: horizontal ? cat : val,
            series: [{ type: "bar", name: s.t, data: horizontal ? values.slice().reverse() : values, barMaxWidth: horizontal ? 16 : 28,
              itemStyle: { color: t.cat[0], borderRadius: horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0] },
              label: { show: horizontal, position: "right", color: t.ink2, fontSize: 13, formatter: (p: { value: number }) => fmt(p.value) } }] };
        },
      };
    }
    case "stack": {
      const { ser, values } = c as Extract<Chart, { ser: string[] }>;
      const cats = s.cats;
      return {
        height: Math.max(220, cats.length * 36 + 56),
        label: `${s.t}. ${cats.map((x, i) => `${x}: ${ser.map((n, j) => `${values[i][j]} ${n.toLowerCase()}`).join(", ")}`).join("; ")}`,
        table: { columns: ["", ...ser], rows: cats.map((x, i) => [x, ...values[i]]) },
        option: (t) => ({ ...base(t), legend: legend(t),
          tooltip: { ...base(t).tooltip, trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: t.grid + "66" } } },
          grid: { left: 8, right: 16, top: 4, bottom: 32, containLabel: true },
          xAxis: { type: "value", ...axisCommon(t), axisLine: { show: false } },
          yAxis: { type: "category", data: cats.slice().reverse(), ...axisCommon(t), axisLine: { show: false }, splitLine: { show: false }, axisLabel: { ...axisCommon(t).axisLabel, color: t.ink2, formatter: (x: string) => clip(x) } },
          series: ser.map((n, j) => ({ type: "bar", name: n, stack: "all", barMaxWidth: 18, data: values.map((row) => row[j]).reverse(),
            itemStyle: { color: seriesColour(n, j, t), borderColor: t.surface, borderWidth: 1 } })) }),
      };
    }
    case "line": case "area": {
      const { days, values } = c as Extract<Chart, { days: string[] }>;
      const unit = s.u ?? "";
      const d = s.d ?? 0;
      const f = (v: number) => `${v.toLocaleString("en-GB", { maximumFractionDigits: d, minimumFractionDigits: d })}${unit}`;
      return {
        height: 230,
        label: `${s.t}: from ${f(values[0])} to ${f(values[values.length - 1])} over 30 days`,
        table: { columns: ["Day", s.name], rows: days.map((x, i) => [x, f(values[i])]).filter((_, i) => i % 3 === 0 || i === days.length - 1) },
        option: (t) => {
          const lo = Math.min(...values), hi = Math.max(...values), pad = Math.max(1, (hi - lo) * 0.25);
          return { ...base(t), grid: { left: 8, right: 12, top: 12, bottom: 4, containLabel: true },
            tooltip: { ...base(t).tooltip, trigger: "axis", axisPointer: { type: "line", lineStyle: { color: t.rule } }, valueFormatter: (v: number) => f(v) },
            xAxis: { type: "category", data: days.map(fmtDay), boundaryGap: false, ...axisCommon(t), splitLine: { show: false }, axisLabel: { ...axisCommon(t).axisLabel, interval: 6 } },
            // scale: true lets ECharts pick round bounds near the data instead of starting at zero.
            yAxis: { type: "value", scale: true, min: lo - pad < 0 ? 0 : undefined, max: s.max && hi + pad > s.max ? s.max : undefined, splitNumber: 3, ...axisCommon(t), axisLine: { show: false },
              axisLabel: { ...axisCommon(t).axisLabel, formatter: (v: number) => `${fmt(v)}${unit.trim() === "%" ? "%" : ""}` } },
            series: [{ name: s.name, type: "line", data: values, showSymbol: false, smooth: 0.25, lineStyle: { width: 2, color: s.k === "area" ? t.cat[0] : t.ink }, itemStyle: { color: s.k === "area" ? t.cat[0] : t.ink },
              areaStyle: s.k === "area" ? { color: t.cat[0], opacity: 0.18 } : { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: t.ink + "1f" }, { offset: 1, color: t.ink + "00" }] } } }] };
        },
      };
    }
    case "heat": {
      const { values } = c as Extract<Chart, { values: number[][]; spec: { k: "heat" } }>;
      const max = Math.max(1, ...values.flat());
      return {
        height: Math.max(220, s.y.length * 34 + 90),
        label: `${s.t}. Highest: ${(() => { let b = [0, 0]; values.forEach((r, y) => r.forEach((v, x) => { if (v > values[b[0]][b[1]]) b = [y, x]; })); return `${s.y[b[0]]}, ${s.x[b[1]]} (${values[b[0]][b[1]]})`; })()}`,
        table: { columns: ["", ...s.x], rows: s.y.map((y, i) => [y, ...values[i]]) },
        option: (t) => ({ ...base(t), grid: { left: 8, right: 8, top: 4, bottom: 52, containLabel: true },
          tooltip: { ...itemTip(t), formatter: (p: { value: number[] }) => `<b>${s.y[p.value[1]]}</b> · ${s.x[p.value[0]]}<br/>${p.value[2]}` },
          xAxis: { type: "category", data: s.x, ...axisCommon(t), splitLine: { show: false }, axisLine: { show: false } },
          yAxis: { type: "category", data: s.y, inverse: true, ...axisCommon(t), splitLine: { show: false }, axisLine: { show: false }, axisLabel: { ...axisCommon(t).axisLabel, color: t.ink2, formatter: (x: string) => clip(x, 18) } },
          visualMap: { min: 0, max, calculable: false, orient: "horizontal", left: "center", bottom: 0, itemWidth: 12, itemHeight: 140, text: ["More", "Fewer"], textStyle: { color: t.muted, fontSize: 13 }, inRange: { color: t.seq } },
          series: [{ type: "heatmap", data: values.flatMap((r, y) => r.map((v, x) => [x, y, v])), itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 2 }, emphasis: { itemStyle: { borderColor: t.ink, borderWidth: 1 } } }] }),
      };
    }
  }
}
