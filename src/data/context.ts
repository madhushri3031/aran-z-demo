// Shared, cached access to every module's generated data. Pure (seed in, data out), so the
// guided tour, the centrepiece widgets and the unit tests all read the same numbers.
import { buildModule, type Finding, type Kpi, type ModuleData } from "./modules/build.ts";
import { healthOf } from "./health.ts";

export const fmt = (v: number, digits = 0) => v.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export interface NavModuleLite { id: string; short: string; name: string; archetype: string }
export interface ModuleContextInput { modules: NavModuleLite[]; seedVersion: string; demoDate: string }

export function createModuleContext(input: ModuleContextInput) {
  const cache = new Map<string, ModuleData>();
  const nav = (id: string) => {
    const m = input.modules.find((x) => x.id === id);
    if (!m) throw new Error(`unknown module ${id}`);
    return m;
  };
  const mod = (id: string): ModuleData => {
    let d = cache.get(id);
    if (!d) {
      const m = nav(id);
      d = buildModule({ id, short: m.short, archetype: m.archetype, seedVersion: input.seedVersion, demoDate: input.demoDate,
        open: healthOf(m, input.seedVersion).open });
      cache.set(id, d);
    }
    return d;
  };
  const f = (module: string, id: string): Finding => {
    const x = mod(module).findings.find((r) => r.id === id);
    if (!x) throw new Error(`finding ${id} not in ${module}`);
    return x;
  };
  const kpi = (module: string, label: string): Kpi => {
    const k = mod(module).kpis.find((x) => x.label === label);
    if (!k) throw new Error(`KPI "${label}" not in ${module}`);
    return k;
  };
  const kv = (module: string, label: string) => fmt(kpi(module, label).value, kpi(module, label).digits);
  return { nav, mod, f, kpi, kv };
}
export type ModuleContext = ReturnType<typeof createModuleContext>;

