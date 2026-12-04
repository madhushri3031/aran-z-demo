// Signature element: module health as one rampart, one merlon per module.
// Height = health score. Colour = worst open severity. All modules are drawn the same way.
import { useState } from "preact/hooks";
import type { ModuleHealth } from "../data/home";
import { href } from "../router";
import { sevLabel } from "../ui/chips";

export function Wall({ modules }: { modules: ModuleHealth[] }) {
  const [tip, setTip] = useState<{ m: ModuleHealth; x: number; y: number } | null>(null);
  const show = (m: ModuleHealth, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setTip({ m, x: Math.min(innerWidth - 290, Math.max(8, r.left - 100)), y: r.top - 8 });
  };
  return (
    <>
      <div class="wall" role="group" aria-label="Module health">
        <div class="merlons">
          {modules.map((m, i) => (
            <a class="merlon" href={href(`/m/${m.id}`)}
              style={{ "--h": `${Math.max(12, m.health)}%`, "--c": m.worst ? `var(--sev-${m.worst})` : "var(--good)", "--i": i }}
              aria-label={`${m.short}: health ${m.health} of 100, worst open ${m.worst ? sevLabel(m.worst) : "none"}`}
              onMouseEnter={(e) => show(m, e.currentTarget)} onFocus={(e) => show(m, e.currentTarget)}
              onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
          ))}
        </div>
        <div class="wall-names" aria-hidden="true">{modules.map((m) => <span>{m.short}</span>)}</div>
      </div>
      {tip && (
        <div class="wall-tip" role="tooltip" style={{ left: `${tip.x}px`, top: `${tip.y}px`, transform: "translateY(-100%)" }}>
          <b>{tip.m.short}</b>
          Health {tip.m.health}/100<br />
          Open: {tip.m.open.critical} critical, {tip.m.open.high} high, {tip.m.open.medium} medium
        </div>
      )}
      <div class="legend" aria-hidden="true">
        <span><i style={{ "--c": "var(--sev-critical)" }} />Critical open</span>
        <span><i style={{ "--c": "var(--sev-high)" }} />High</span>
        <span><i style={{ "--c": "var(--sev-medium)" }} />Medium</span>
        <span><i style={{ "--c": "var(--sev-low)" }} />Low</span>
        <span>Height: health score</span>
      </div>
    </>
  );
}
