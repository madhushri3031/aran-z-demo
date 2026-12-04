import { SevShape } from "./icons";

const SEV_LABEL: Record<string, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low", info: "Info" };
export const sevLabel = (s: string) => SEV_LABEL[s] ?? s;

export function Sev({ s }: { s: string }) {
  return <span class={`sev sev-${s}`}><SevShape s={s} />{sevLabel(s)}</span>;
}
