import { useMemo } from "preact/hooks";
import { buildHome, SEVERITIES } from "../data/home";
import { INCIDENT } from "../data/incident";
import { ChartPanel } from "../charts/Chart";
import { axisCommon, base, type ChartTokens } from "../charts/tokens";
import { href, navigate } from "../router";
import { Sev, sevLabel } from "../ui/chips";
import { useCountUp } from "../ui/useCountUp";
import { IconPlay } from "../ui/icons";
import { Wall } from "./Wall";

const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const grade = (r: number) => (r >= 75 ? "critical" : r >= 55 ? "high" : r >= 30 ? "medium" : "low");
const GRADE_WORD: Record<string, string> = { critical: "Severe", high: "Elevated", medium: "Moderate", low: "Low" };

function Kpi({ k }: { k: ReturnType<typeof buildHome>["kpis"][number] }) {
  const digits = Number.isInteger(k.value) ? 0 : 1;
  const shown = useCountUp(k.value, 900, digits);
  const good = k.goodWhenDown ? k.delta < 0 : k.delta > 0;
  const sign = k.delta > 0 ? "+" : "−";
  return (
    <section class="panel kpi span-3" aria-label={k.label}>
      <span class="k-label">{k.label}</span>
      <span class="k-value">{shown}{k.unit && <small>{k.unit}</small>}</span>
      <span class="k-sub"><span class={`delta ${good ? "good" : "bad"}`}>{sign}{Math.abs(k.delta).toLocaleString("en-GB")}{k.unit.trim() ? ` ${k.unit.trim()}` : ""}</span> {k.id === "open" ? "vs 30 days ago" : k.id === "assets" ? `this month · ${k.sub}` : `in 30 days · ${k.sub}`}</span>
    </section>
  );
}

export function CommandCenter() {
  const d = useMemo(buildHome, []);
  const g = grade(d.risk);
  const riskShown = useCountUp(d.risk);
  // Share of the weighted open risk per module, same weights as the global score, in module order.
  const byModule = useMemo(() => {
    const rows = d.modules.map((m) => ({ id: m.id, short: m.short, crit: m.open.critical, high: m.open.high,
      w: m.open.critical * 10 + m.open.high * 4 + m.open.medium * 1.5 + m.open.low * 0.5 }));
    const total = rows.reduce((n, r) => n + r.w, 0) || 1;
    const max = Math.max(...rows.map((r) => r.w)) || 1;
    return rows.map((r) => ({ ...r, share: Math.round((100 * r.w) / total), bar: Math.round((100 * r.w) / max) }));
  }, [d]);
  const trend = (t: ChartTokens) => ({
    ...base(t),
    grid: { left: 36, right: 12, top: 16, bottom: 28 },
    tooltip: { ...base(t).tooltip, trigger: "axis", axisPointer: { type: "line", lineStyle: { color: t.rule } },
      valueFormatter: (v: number) => `${v} / 100` },
    xAxis: { type: "category", data: d.days.map(fmtDay), boundaryGap: false, ...axisCommon(t), splitLine: { show: false },
      axisLabel: { ...axisCommon(t).axisLabel, interval: 14 } },
    yAxis: { type: "value", min: 0, max: 100, splitNumber: 4, ...axisCommon(t), axisLine: { show: false } },
    series: [{ name: "Risk score", type: "line", data: d.riskSeries, showSymbol: false, smooth: 0.25,
      lineStyle: { width: 2, color: t.ink }, itemStyle: { color: t.ink },
      areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: t.ink + "22" }, { offset: 1, color: t.ink + "00" }] } },
      markLine: { symbol: "none", silent: true, label: { color: t.muted, fontSize: 13, formatter: "Elevated", position: "insideStartTop" }, lineStyle: { color: t.sev.high, type: "dashed", width: 1 }, data: [{ yAxis: 55 }] } }],
  });

  const donut = (t: ChartTokens) => ({
    ...base(t),
    tooltip: { ...base(t).tooltip, trigger: "item", formatter: (p: { name: string; value: number; percent: number }) => `${p.name}: <b>${p.value}</b> (${p.percent}%)` },
    series: [{ type: "pie", radius: ["60%", "84%"], padAngle: 1.5, itemStyle: { borderRadius: 3, borderColor: t.surface, borderWidth: 2 },
      label: { show: false }, emphasis: { scale: false },
      data: SEVERITIES.map((s) => ({ name: sevLabel(s), value: d.totals[s], itemStyle: { color: t.sev[s] } })) }],
  });

  const top = (t: ChartTokens) => {
    const items = d.topRisks.slice().reverse();
    return {
      ...base(t),
      grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
      tooltip: { ...base(t).tooltip, trigger: "item", formatter: (p: { dataIndex: number }) => {
        const x = items[p.dataIndex]; return `<b>${x.title}</b><br/>${x.moduleShort} · ${sevLabel(x.severity)} · risk ${x.score}<br/><span style="color:${t.muted}">${x.resource}</span>`; } },
      xAxis: { type: "value", max: 100, ...axisCommon(t), axisLabel: { show: false }, splitLine: { show: false }, axisLine: { show: false } },
      yAxis: { type: "category", data: items.map((x) => `${x.moduleShort} · ${x.title.length > 34 ? x.title.slice(0, 33) + "…" : x.title}`), ...axisCommon(t),
        axisLine: { show: false }, axisLabel: { ...axisCommon(t).axisLabel, color: t.ink2 } },
      series: [{ type: "bar", barWidth: 14, cursor: "pointer",
        data: items.map((x) => ({ value: x.score, itemStyle: { color: t.sev[x.severity as "critical"], borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: t.ink2, fontSize: 13 } }],
    };
  };

  const heat = (t: ChartTokens) => {
    const weeks = Array.from({ length: 12 }, (_, i) => (i === 11 ? "This week" : `W−${11 - i}`));
    const mods = d.modules;
    const data = mods.flatMap((m, y) => m.weeks.map((h, x) => [x, y, Math.round(100 - h)]));
    return {
      ...base(t),
      grid: { left: 8, right: 8, top: 8, bottom: 56, containLabel: true },
      tooltip: { ...base(t).tooltip, trigger: "item", formatter: (p: { value: number[] }) => `<b>${mods[p.value[1]].short}</b> · ${weeks[p.value[0]]}<br/>Open risk ${p.value[2]} / 100` },
      xAxis: { type: "category", data: weeks, ...axisCommon(t), splitLine: { show: false }, axisLine: { show: false } },
      yAxis: { type: "category", data: mods.map((m) => m.short), inverse: true, ...axisCommon(t), splitLine: { show: false }, axisLine: { show: false },
        axisLabel: { ...axisCommon(t).axisLabel, color: t.ink2 } },
      visualMap: { min: 0, max: 80, calculable: false, orient: "horizontal", left: "center", bottom: 0, itemWidth: 12, itemHeight: 160,
        text: ["More risk", "Less risk"], textStyle: { color: t.muted, fontSize: 13 }, inRange: { color: t.seq } },
      series: [{ type: "heatmap", data, itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 2 }, emphasis: { itemStyle: { borderColor: t.ink, borderWidth: 1 } } }],
    };
  };

  return (
    <>
      <header class="page-head">
        <div>
          <h1>Command Center</h1>
          <p class="sub">Acme Corp · {d.accounts.length} connected accounts · {d.modules.length} modules. One open incident: <a class="path-link" href={href("/story/1")}>{INCIDENT.id} {INCIDENT.name}</a>.</p>
        </div>
        <div class="actions"><a class="btn btn-primary" href={href("/story/1")}><IconPlay />Guided tour</a></div>
      </header>

      <div class="grid">
        <section class="panel span-5" aria-label="Global risk score">
          <div class="panel-head"><div><h2>Global risk score</h2><p class="p-sub">Weighted by open severity across all modules. Lower is better.</p></div></div>
          <div class="risk">
            <div class="r-score">{riskShown}<small> / 100</small></div>
            <div>
              <span class="r-grade"><Sev s={g} /> {GRADE_WORD[g]} risk</span>
              <p class="p-sub" style={{ marginTop: "6px" }}>Down {d.riskSeries[0] - d.risk > 0 ? Math.round(d.riskSeries[0] - d.risk) : 0} points in 90 days.</p>
            </div>
          </div>
          <div style={{ marginTop: "var(--s-4)" }}>
            <div class="meter" aria-hidden="true"><i style={{ left: `calc(${d.risk}% - 1px)` }} /></div>
            <div class="meter-scale" aria-hidden="true"><span>0 Low</span><span>30</span><span>55</span><span>75</span><span>100 Severe</span></div>
          </div>
          <h3 class="mod-risk-title">Risk by module</h3>
          <ul class="mod-risk">
            {byModule.map((m) => (
              <li>
                <a class="m-name" href={href(`/m/${m.id}`)}>{m.short}</a>
                <span class="m-meta">{m.crit} critical · {m.high} high</span>
                <span class="m-bar" aria-hidden="true"><i style={{ width: `${m.bar}%` }} /></span>
                <span class="m-val">{m.share}%<span class="sr-only"> of risk</span></span>
              </li>
            ))}
          </ul>
        </section>

        <ChartPanel class="span-7" title="Risk trend" sub="Global risk score, last 90 days"
          label={`Risk score fell from ${d.riskSeries[0]} to ${d.risk} over 90 days`}
          table={{ columns: ["Day", "Risk score"], rows: d.days.map((day, i) => [day, d.riskSeries[i]]).filter((_, i) => i % 7 === 0 || i === 89) }}
          option={trend} height={200} />

        {d.kpis.map((k) => <Kpi k={k} />)}

        <section class="panel span-12" aria-label="Module health">
          <div class="panel-head">
            <div><h2>Defence line: module health</h2><p class="p-sub">One merlon per module. Select one to open it.</p></div>
          </div>
          <Wall modules={d.modules} />
        </section>

        <ChartPanel class="span-4" title="Open findings by severity" sub="All modules"
          label={`Open findings: ${SEVERITIES.map((s) => `${d.totals[s]} ${s}`).join(", ")}`}
          table={{ columns: ["Severity", "Open"], rows: SEVERITIES.map((s) => [sevLabel(s), d.totals[s]]) }}
          option={donut} height={230}
          overlay={<div class="donut-center" aria-hidden="true"><b>{d.openTotal.toLocaleString("en-GB")}</b><span>open</span></div>} />

        <ChartPanel class="span-8" title="Top risks" sub={`Highest-scoring findings. Most sit on the ${INCIDENT.id} attack path. Select a bar to open the module.`}
          label={`Top risks: ${d.topRisks.map((x) => `${x.title} (${x.score})`).join("; ")}`}
          table={{ columns: ["Finding", "Module", "Severity", "Risk"], rows: d.topRisks.map((x) => [x.title, x.moduleShort, sevLabel(x.severity), x.score]) }}
          option={top} height={260}
          onClick={(p) => { const x = d.topRisks.slice().reverse()[p.dataIndex]; navigate(`/m/${x.module}?f=${x.id}`); }} />

        <section class="panel span-12" aria-label="Connected accounts" data-panel="accounts">
          <div class="panel-head"><div><h2>Connected accounts</h2><p class="p-sub">Read-only access in every case.</p></div></div>
          <div class="table-wrap" tabIndex={0} role="region" aria-label="Connected accounts table">
            <table class="data">
              <thead><tr><th>Account</th><th>Provider</th><th>Account or project ID</th><th>Environment</th><th class="num">Assets</th><th class="num">Posture</th><th class="num">Open critical</th><th>Access</th><th>Last scan</th></tr></thead>
              <tbody>
                {d.accounts.map((a) => (
                  <tr data-account={a.id}>
                    <td><b>{a.name}</b></td>
                    <td><span class="prov">{a.provider}</span></td>
                    <td class="mono">{a.ref}</td>
                    <td>{a.env}</td>
                    <td class="num">{a.assets.toLocaleString("en-GB")}</td>
                    <td class="num">{a.posture}%</td>
                    <td class="num">{a.critical > 0 ? <Sev s="critical" /> : null} {a.critical}</td>
                    <td>{a.connected}</td>
                    <td>{a.lastScanMin} min ago</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ChartPanel class="span-12" title="Module health over time" sub="Open risk per module, last 12 weeks. Darker means more risk."
          label={`Heatmap of open risk for ${d.modules.length} modules over 12 weeks`}
          table={{ columns: ["Module", ...Array.from({ length: 12 }, (_, i) => (i === 11 ? "This week" : `W−${11 - i}`))], rows: d.modules.map((m) => [m.short, ...m.weeks.map((h) => Math.round(100 - h))]) }}
          option={heat} height={120 + d.modules.length * 36} />
      </div>
    </>
  );
}
