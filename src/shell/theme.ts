// Theme: "system" (default), "light" or "dark". Stored per viewer; storage may be unavailable.
export type ThemeChoice = "system" | "light" | "dark";
const KEY = "aranz-theme";

export function readTheme(): ThemeChoice {
  try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark") return v; } catch { /* storage blocked */ }
  return "system";
}
export function applyTheme(t: ThemeChoice) {
  const root = document.documentElement;
  if (t === "system") delete root.dataset.theme; else root.dataset.theme = t;
  try { if (t === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch { /* storage blocked */ }
  dispatchEvent(new CustomEvent("aranz-theme"));
}
export const nextTheme = (t: ThemeChoice): ThemeChoice => (t === "system" ? "light" : t === "light" ? "dark" : "system");
