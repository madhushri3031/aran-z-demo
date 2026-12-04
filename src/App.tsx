import { useEffect, useState } from "preact/hooks";
import { config } from "./config";
import { useRoute } from "./router";
import { Shell } from "./shell/Shell";
import { CommandCenter } from "./pages/CommandCenter";
import { NotFound } from "./pages/Stubs";
import nav from "../data/nav.json";

// The module template, its data and the taxonomy load as one chunk on the first module visit.
type ModulePageT = typeof import("./pages/Module").ModulePage;
let moduleChunk: Promise<ModulePageT> | null = null;
const loadModulePage = () => (moduleChunk ??= import("./pages/Module").then((m) => m.ModulePage));

function LazyModule({ id, finding }: { id: string; finding?: string }) {
  const [Page, setPage] = useState<ModulePageT | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadModulePage().then((p) => setPage(() => p)).catch(() => setFailed(true)); }, []);
  if (failed) return <p class="notice">This page could not load. Reload to try again.</p>;
  return Page ? <Page key={id} id={id} finding={finding} /> : <p class="loading" aria-busy="true">Loading module…</p>;
}

// Story mode loads as its own chunk (it shares the module template with the module pages).
type StoryT = typeof import("./story/Story").StoryMode;
let storyChunk: Promise<StoryT> | null = null;
const loadStory = () => (storyChunk ??= import("./story/Story").then((m) => m.StoryMode));

function LazyStory({ n }: { n: number }) {
  const [Story, setStory] = useState<StoryT | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadStory().then((p) => setStory(() => p)).catch(() => setFailed(true)); }, []);
  if (failed) return <p class="notice">The guided tour could not load. Reload to try again.</p>;
  return Story ? <Story n={n} /> : <p class="loading" aria-busy="true">Loading the guided tour…</p>;
}

export function App() {
  const route = useRoute();
  useEffect(() => {
    const name = route.name === "module" ? nav.modules.find((m) => m.id === route.id)?.short ?? "Not found"
      : route.name === "story" ? "Guided tour" : route.name === "home" ? "Command Center" : "Not found";
    document.title = `${name} · ${config.displayName}`;
  }, [route]);
  return (
    <Shell route={route}>
      {route.name === "home" && <CommandCenter />}
      {route.name === "module" && (nav.modules.some((m) => m.id === route.id) ? <LazyModule id={route.id} finding={route.finding} /> : <NotFound path={`/m/${route.id}`} />)}
      {route.name === "story" && <LazyStory n={route.step} />}
      {route.name === "notfound" && <NotFound path={route.path} />}
    </Shell>
  );
}
