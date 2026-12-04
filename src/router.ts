import { useEffect, useState } from "preact/hooks";

export type Route =
  | { name: "home" }
  | { name: "module"; id: string; finding?: string }
  | { name: "story"; step: number }
  | { name: "notfound"; path: string };

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  const params = new URLSearchParams(query);
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "m" && parts[1]) return { name: "module", id: parts[1], finding: params.get("f") ?? undefined };
  if (parts[0] === "story") return { name: "story", step: Math.max(1, Number(parts[1]) || 1) };
  return { name: "notfound", path };
}

const pathOf = (hash: string) => (hash.replace(/^#/, "") || "/").split("?")[0];

export const href = (path: string) => `#${path}`;
export const navigate = (path: string) => { location.hash = path; };

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => unknown };

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    let lastPath = pathOf(location.hash);
    const on = () => {
      const next = parseHash(location.hash);
      const path = pathOf(location.hash);
      // Only the query changed (a finding drawer opened or closed): no transition, keep the scroll position.
      if (path === lastPath) { setRoute(next); return; }
      lastPath = path;
      const doc = document as ViewTransitionDoc;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (doc.startViewTransition && !reduce) doc.startViewTransition(() => setRoute(next));
      else setRoute(next);
      window.scrollTo({ top: 0 });
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
}
