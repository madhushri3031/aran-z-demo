// Story mode ("Guided tour"). Each step shows the real screen from navigation mode, opens or
// highlights what matters, and adds a caption card. The URL holds the step (#/story/n).
// Keys: Right / Space / Enter = next, Left = back, Esc = exit, P = presenter notes.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import nav from "../../data/nav.json";
import { config } from "../config";
import { CommandCenter } from "../pages/CommandCenter";
import { ModulePage } from "../pages/Module";
import { href, navigate } from "../router";
import { prefersReducedMotion } from "../ui/useCountUp";
import { createStoryContext, fill, STEPS, story, SUMMARY, TOTAL_STEPS, type StoryContext, type StoryStep } from "./steps";

let ctxCache: StoryContext | null = null;
const storyContext = () => (ctxCache ??= createStoryContext({ modules: nav.modules, seedVersion: config.seedVersion, demoDate: config.demoDate }));
const navOf = (id: string) => nav.modules.find((m) => m.id === id)!;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const screenName = (s: StoryStep) => (s.screen === "home" ? "Command Center" : navOf(s.screen).short);

// Presenter clock survives step changes; Restart resets it.
let presenterStart = 0;

function selectorOf(type: string, key: string): string {
  const k = CSS.escape(key);
  return type === "kpi" ? `[data-kpi="${k}"]` : type === "chart" ? `[data-chart="${k}"]` : type === "panel" ? `[data-panel="${k}"]`
    : type === "account" ? `tr[data-account="${k}"]` : `tr[data-finding="${k}"]`;
}

export function StoryMode({ n }: { n: number }) {
  const step = Math.min(Math.max(1, Math.round(n) || 1), TOTAL_STEPS);
  const s: StoryStep | null = step <= STEPS.length ? STEPS[step - 1] : null;
  const c = storyContext();
  const facts = useMemo(() => (s ? s.facts(c) : SUMMARY.facts(c)), [step]);
  const [override, setOverride] = useState<{ step: number; id?: string } | null>(null);
  const drawerId = override?.step === step ? override.id : s?.finding;
  const [presenter, setPresenter] = useState(false);
  const [now, setNow] = useState(Date.now());
  const stepStart = useRef(Date.now());
  const dock = useRef<HTMLDivElement>(null);

  const go = (k: number) => { if (k >= 1 && k <= TOTAL_STEPS && k !== step) navigate(`/story/${k}`); };
  const exit = () => navigate(!s ? "/" : s.screen === "home" ? "/" : `/m/${s.screen}${drawerId ? `?f=${drawerId}` : ""}`);
  const restart = () => { presenterStart = Date.now(); navigate("/story/1"); };

  useEffect(() => { if (n !== step) location.replace(`#/story/${step}`); }, [n, step]);

  // Body class: page padding under the caption, and the drawer sits above it on smaller screens.
  useEffect(() => {
    document.body.classList.add("story-on");
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--story-h", `${dock.current?.offsetHeight ?? 0}px`));
    if (dock.current) ro.observe(dock.current);
    return () => { ro.disconnect(); document.body.classList.remove("story-on"); document.documentElement.style.removeProperty("--story-h"); };
  }, []);

  // Highlight this step's targets and bring the first one into view.
  useEffect(() => {
    stepStart.current = Date.now();
    if (!s) return;
    let marked: Element[] = [];
    const raf = requestAnimationFrame(() => {
      marked = s.focus.flatMap((f) => [...document.querySelectorAll(selectorOf(f.type, f.key))]);
      marked.forEach((el) => el.classList.add("story-focus"));
      const first = marked[0] as HTMLElement | undefined;
      if (first) {
        const top = first.getBoundingClientRect().top + scrollY - 56 - 16;
        scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
    });
    return () => { cancelAnimationFrame(raf); marked.forEach((el) => el.classList.remove("story-focus")); };
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, select")) return;
      const onControl = !!t.closest?.("button, a, summary");
      if (e.key === "ArrowRight") { e.preventDefault(); go(step + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(step - 1); }
      else if ((e.key === " " || e.key === "Enter") && !onControl) { e.preventDefault(); go(step + 1); }
      else if (e.key === "Escape") { e.preventDefault(); exit(); }
      else if (e.key === "p" || e.key === "P") { e.preventDefault(); setPresenter((p) => { if (!p && !presenterStart) presenterStart = Date.now(); return !p; }); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [step, drawerId]);

  useEffect(() => {
    if (!presenter) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [presenter]);

  const theme = s ? s.theme : SUMMARY.theme;
  const text = fill(s ? s.text : SUMMARY.text, facts);
  const next = step < STEPS.length ? STEPS[step] : null;
  const nextLabel = step < STEPS.length ? `Next: ${screenName(next!)} · ${next!.theme}` : step === STEPS.length ? "Next: Summary" : null;
  const talk = (s ? s.talk : SUMMARY.talk).map((x) => fill(x, facts));
  const target = s ? s.seconds : SUMMARY.seconds;
  const total = STEPS.reduce((a, x) => a + x.seconds, 0) + SUMMARY.seconds;
  const counter = s ? `Step ${step} of ${STEPS.length}` : "Summary";

  return (
    <>
      {s?.screen === "home" && <CommandCenter />}
      {s && s.screen !== "home" && (
        <ModulePage key={s.screen} id={s.screen} finding={drawerId}
          control={{ open: (id) => setOverride({ step, id }), close: () => setOverride({ step, id: undefined }) }} />
      )}
      {!s && <Summary />}

      <div class="story-dock" ref={dock}>
        {presenter && (
          <section class="presenter" aria-label="Presenter notes">
            <div class="pr-head"><b>Presenter</b><span>Press P to hide</span></div>
            <dl class="pr-time">
              <div><dt>This step</dt><dd class={(now - stepStart.current) / 1000 > target ? "over" : ""}>{clock((now - stepStart.current) / 1000)} <small>/ {clock(target)}</small></dd></div>
              <div><dt>Total</dt><dd>{clock(presenterStart ? (now - presenterStart) / 1000 : 0)} <small>/ {clock(total)}</small></dd></div>
            </dl>
            <ul>{talk.map((x) => <li>{x}</li>)}</ul>
          </section>
        )}
        <section class="story" aria-label="Guided tour">
          <div class="st-top">
            <span class="st-count">{counter}</span>
            <span class="st-inc">{story.INCIDENT.id}</span>
            <button class="link-btn" type="button" onClick={exit} aria-keyshortcuts="Escape">Exit</button>
          </div>
          <div class="st-progress" role="progressbar" aria-label="Story progress" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step} aria-valuetext={counter}>
            <i style={{ width: `${(step / TOTAL_STEPS) * 100}%` }} />
          </div>
          <ol class="st-dots" aria-label="Steps">
            {[...STEPS.map((x) => x.theme), SUMMARY.theme].map((t, i) => (
              <li><button type="button" class={i + 1 < step ? "done" : ""} aria-current={i + 1 === step ? "step" : undefined} aria-label={`${i < STEPS.length ? `Step ${i + 1}` : "Summary"}: ${t}`} title={t} onClick={() => go(i + 1)} /></li>
            ))}
          </ol>
          <h2>{s ? `${step}. ${theme}` : theme}</h2>
          <p class="st-text">{text}</p>
          {s && <p class="st-look"><b>Look at:</b> {fill(s.look, facts)}</p>}
          {s && s.also.length > 0 && (
            <ul class="st-links" aria-label="Related findings in other screens">
              {s.also.map((l) => (
                <li><a href={href(`/m/${l.module}${l.id ? `?f=${l.id}` : ""}`)}>{fill(l.label, facts)}</a> <span class="st-mod">{navOf(l.module).short}</span></li>
              ))}
            </ul>
          )}
          <div class="st-nav">
            <button class="btn btn-secondary" type="button" onClick={() => go(step - 1)} disabled={step === 1} aria-keyshortcuts="ArrowLeft">Back</button>
            <button class="btn btn-secondary" type="button" onClick={restart}>Restart</button>
            {nextLabel ? <button class="btn btn-primary st-next" type="button" onClick={() => go(step + 1)} aria-keyshortcuts="ArrowRight">{nextLabel}</button>
              : <a class="btn btn-primary st-next" href={href("/")}>Explore the Command Center</a>}
          </div>
          <p class="st-keys" aria-hidden="true">← → move · Esc exit · P presenter</p>
        </section>
      </div>
      <p class="sr-only" aria-live="polite" aria-atomic="true">{`${counter}: ${theme}. ${text}`}</p>
    </>
  );
}

function Summary() {
  const c = storyContext();
  const rows = SUMMARY.byModule(c);
  const facts = SUMMARY.facts(c);
  return (
    <>
      <header class="page-head">
        <div><h1>What the platform found</h1><p class="sub">{fill(SUMMARY.text, facts)}</p></div>
      </header>
      <div class="grid">
        <section class="panel span-12" aria-labelledby="sum-found">
          <div class="panel-head"><div><h2 id="sum-found">Findings on the {story.INCIDENT.id} path, by module</h2><p class="p-sub">Each row opens that module.</p></div></div>
          <div class="table-wrap" tabIndex={0} role="region" aria-label="Findings by module">
            <table class="data">
              <thead><tr><th>Module</th><th class="num">Findings on the path</th><th class="num">Critical</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr><td><a href={href(`/m/${r.module}`)}>{navOf(r.module).name}</a></td><td class="num">{r.findings}</td><td class="num">{r.critical}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
        <section class="panel span-12" aria-labelledby="sum-explore">
          <div class="panel-head"><div><h2 id="sum-explore">Explore any module</h2><p class="p-sub">All {nav.modules.length} modules.</p></div></div>
          <ul class="explore">
            {nav.modules.map((m) => <li><a href={href(`/m/${m.id}`)}>{m.name}</a></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
