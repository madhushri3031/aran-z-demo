// Guided tour: one incident (INC-0427) walked across 7 screens, plus a summary.
// Captions are templates with NO digits: every number, id and title is filled from facts() that read
// the same generated data the pages show, so captions cannot drift from the screens.
// Pure and Node-runnable (explicit .ts imports), so unit tests check every step.
import type { Finding } from "../data/modules/build.ts";
import { ACCOUNTS, BUCKETS, CLUSTERS, IDENTITIES, WORKLOADS } from "../data/entities.ts";
import { INCIDENT, INCIDENT_FINDINGS } from "../data/incident.ts";

import { createModuleContext, type ModuleContext, type ModuleContextInput } from "../data/context.ts";
export type StoryInput = ModuleContextInput;
export type StoryContext = ModuleContext;
export const createStoryContext = createModuleContext;

export { fmt } from "../data/context.ts";
import { fmt } from "../data/context.ts";
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export type Focus = { type: "kpi" | "chart" | "panel" | "account" | "row"; key: string };
export interface Link { module: string; id?: string; label: string } // label is a template too
export interface StoryStep {
  theme: string; // short title, shown as "Step n: theme"
  screen: string; // module id, or "home" for the Command Center
  finding?: string; // opened in the drawer (desktop and phone) and highlighted in the table
  focus: Focus[];
  text: string; // 1-3 sentences, template
  look: string; // what to look at, template
  also: Link[]; // deep links that open the related finding in another module
  talk: string[]; // presenter talking points, templates
  seconds: number; // target time in presenter mode
  entities: string[]; // shared entities (src/data/entities.ts) this step names
  facts: (c: StoryContext) => Record<string, string | number>;
}

const BUCKET = "acme-prod-invoices", WORKLOAD = "payments-api", ROLE = "svc-deploy", PROD = "acme-prod";

export const STEPS: StoryStep[] = [
  {
    theme: "Connect accounts", screen: "home", focus: [{ type: "panel", key: "accounts" }, { type: "account", key: PROD }],
    text: "Acme Corp connects {accounts} cloud accounts, each with read-only access. Production runs in {prod}, with {prodAssets} assets.",
    look: "The Connected accounts table, row {prod}.",
    also: [],
    talk: ["Meet Acme Corp and its cloud accounts.", "Read-only: the platform never changes anything in a cloud account."],
    seconds: 10, entities: [PROD],
    facts: () => ({ accounts: ACCOUNTS.length, prod: PROD, prodAssets: fmt(ACCOUNTS.find((a) => a.id === PROD)!.assets) }),
  },
  {
    theme: "Discover assets", screen: "cspm", focus: [{ type: "kpi", key: "Checks evaluated" }, { type: "kpi", key: "Failing checks" }, { type: "row", key: "CSPM-1042" }],
    text: "CSPM evaluates {checks} checks and {failing} are failing. Two assets matter today: the {workload} workload and the {bucket} bucket.",
    look: "The KPI tiles, then {bucket} in the findings table.",
    also: [],
    talk: ["Posture first: what exists, and what is set up wrong.", "Keep two names in mind: {workload} and {bucket}."],
    seconds: 12, entities: [WORKLOAD, BUCKET],
    facts: (c) => ({ checks: c.kv("cspm", "Checks evaluated"), failing: c.kv("cspm", "Failing checks"), workload: WORKLOAD, bucket: BUCKET }),
  },
  {
    theme: "Posture", screen: "cspm", finding: "CSPM-1042", focus: [{ type: "row", key: "CSPM-1042" }],
    text: "{title}: {resource} lets anyone on the internet read its objects. It is the end of today's attack path.",
    look: "The finding drawer: what we found, how to fix it, and the related findings on the same path.",
    also: [{ module: "kspm", id: "KSPM-0318", label: "Next on the path: {next}" }],
    talk: ["A {sev} finding with a one-line fix.", "On its own it looks like one bad setting. The next steps show why it is worse."],
    seconds: 14, entities: [BUCKET],
    facts: (c) => { const x = c.f("cspm", "CSPM-1042"); return { title: x.title, resource: x.resource, sev: x.severity, next: c.f("kspm", "KSPM-0318").title }; },
  },
  {
    theme: "Kubernetes", screen: "kspm", finding: "KSPM-0318", focus: [{ type: "chart", key: "Failures by namespace" }, { type: "row", key: "KSPM-0318" }],
    text: "In the {ns} namespace on {cluster}, {workload} runs as privileged and mounts its service-account token. A compromised pod can use that token.",
    look: "Failures by namespace, then the drawer for {id}.",
    also: [{ module: "cwpp", id: "CWPP-2207", label: "Next: the image behind {workload}" }],
    talk: ["Same workload, now seen from the cluster.", "Privileged plus a mounted token: the pod's identity is reachable."],
    seconds: 13, entities: [WORKLOAD],
    facts: (c) => { const x = c.f("kspm", "KSPM-0318"); return { ns: x.where, cluster: x.extra, workload: WORKLOAD, id: x.id }; },
  },
  {
    theme: "Workloads and images", screen: "cwpp", finding: "CWPP-2207", focus: [{ type: "chart", key: "Vulnerabilities by severity" }, { type: "row", key: "CWPP-2207" }],
    text: "The {image} image carries {title}. At runtime a second alert follows: {alert}.",
    look: "The drawer, and the runtime alert under Related findings.",
    also: [{ module: "cwpp", id: "CWPP-RT-0091", label: "Runtime alert: {alert}" }],
    talk: ["A fixable vulnerability, and proof it is being used: the pod called the metadata address.", "The fix is a rebuild on a patched package."],
    seconds: 15, entities: [WORKLOAD],
    facts: (c) => { const x = c.f("cwpp", "CWPP-2207"); return { image: x.extra, title: x.title, alert: lower(c.f("cwpp", "CWPP-RT-0091").title) }; },
  },
  {
    theme: "Application code", screen: "aspm", finding: "ASPM-0815", focus: [{ type: "row", key: "ASPM-0815" }],
    text: "The way in is in the code: {title} in {repo}, at {loc} ({cwe}).",
    look: "The drawer for {id}: the line of code and the fix.",
    also: [],
    talk: ["Root cause: user input decides which URL the server fetches.", "That is how an attacker reaches the metadata address from outside."],
    seconds: 15, entities: [WORKLOAD],
    facts: (c) => { const x = c.f("aspm", "ASPM-0815"); return { title: lower(x.title), repo: x.resource, loc: x.where, cwe: x.extra, id: x.id }; },
  },
  {
    theme: "Identity", screen: "ciem", finding: "CIEM-0001-SD", focus: [{ type: "chart", key: "Riskiest identities" }, { type: "row", key: "CIEM-0001-SD" }],
    text: "The pod can assume {role} in {account}. CIEM flags that role twice: {first}, and {second}.",
    look: "Riskiest identities, then the drawer for {role}.",
    also: [{ module: "ciem", id: "CIEM-0003-SD", label: "{second}" }],
    talk: ["This is where a small foothold becomes a big one.", "Two identity findings on one role, both critical. Next: the summary, then explore any module."],
    seconds: 14, entities: [ROLE, PROD],
    facts: (c) => { const a = c.f("ciem", "CIEM-0001-SD"), b = c.f("ciem", "CIEM-0003-SD"); return { role: a.resource, account: a.where, first: lower(a.title), second: lower(b.title) }; },
  },
];

// Every finding the story touches, by module: the opened one plus the deep links.
export function storyFindings(): { module: string; id: string }[] {
  const out: { module: string; id: string }[] = [];
  for (const s of STEPS) {
    if (s.finding) out.push({ module: s.screen, id: s.finding });
    for (const l of s.also) if (l.id) out.push({ module: l.module, id: l.id });
  }
  return out.filter((x, i) => out.findIndex((y) => y.id === x.id) === i);
}

export const SUMMARY = {
  theme: "Summary",
  text: "Across {steps} steps, {findings} findings in {modules} modules lined up into one attack path. {open} fixes are still open in their modules.",
  talk: ["One incident, many lenses: that is the platform.", "Explore any module from the list."],
  seconds: 10,
  facts: (c: StoryContext) => {
    const touched = storyFindings();
    const rows = touched.map((t) => c.f(t.module, t.id));
    return {
      steps: STEPS.length,
      modules: new Set(touched.map((t) => t.module)).size,
      findings: rows.length, // c.f() above throws if any linked finding is missing
      open: INCIDENT_FINDINGS.filter((x) => c.f(x.module, x.id).status === "Open").length,
    };
  },
  byModule: (c: StoryContext) => {
    const by = new Map<string, Finding[]>();
    for (const t of storyFindings()) by.set(t.module, [...(by.get(t.module) ?? []), c.f(t.module, t.id)]);
    return [...by].map(([module, list]) => ({ module, findings: list.length, critical: list.filter((x) => x.severity === "critical").length }));
  },
};

// Fills {name} placeholders. Throws on a missing fact, so a typo cannot ship.
export function fill(template: string, facts: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (!(k in facts)) throw new Error(`story: missing fact {${k}} in "${template}"`);
    const v = facts[k];
    return typeof v === "number" ? fmt(v) : v;
  });
}

export const ENTITY_IDS = new Set<string>([
  ...ACCOUNTS.map((a) => a.id), ...WORKLOADS.map((w) => w.id), ...IDENTITIES.map((i) => i.id), ...BUCKETS, ...CLUSTERS.map((c) => c.id),
]);

export const TOTAL_STEPS = STEPS.length + 1; // the steps and the summary
export const story = { INCIDENT };
