// Authored icons: one 24px grid, 1.75 stroke, round joins. No icon font, no emoji.
import type { JSX } from "preact";

const S = (props: { children: JSX.Element | JSX.Element[] }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{props.children}</svg>
);
export const IconSearch = () => <S><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></S>;
export const IconMenu = () => <S><path d="M4 7h16M4 12h16M4 17h16" /></S>;
export const IconClose = () => <S><path d="M6 6l12 12M18 6L6 18" /></S>;
export const IconSun = () => <S><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></S>;
export const IconMoon = () => <S><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" /></S>;
export const IconSystem = () => <S><rect x="3" y="4.5" width="18" height="12" rx="1.5" /><path d="M8.5 20h7M12 16.5V20" /></S>;
export const IconPlay = () => <S><path d="M7 5l12 7-12 7z" /></S>;
export const IconHome = () => <S><path d="M4 11l8-6.5 8 6.5V20h-5.5v-5h-5v5H4z" /></S>;
export const IconFlask = () => <S><path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.3 1.3 0 001.1 2h11.8A1.3 1.3 0 0019 19l-5.5-9.5v-6" /><path d="M7.5 15h9" /></S>;
export const IconArrowRight = () => <S><path d="M5 12h14M13 6l6 6-6 6" /></S>;

// Severity shapes: diamond, triangle, square, circle, ring. Shape carries meaning with the word.
export const SevShape = ({ s }: { s: string }) => {
  const p = { viewBox: "0 0 12 12", "aria-hidden": true as const };
  if (s === "critical") return <svg {...p}><path fill="currentColor" d="M6 0l6 6-6 6-6-6z" /></svg>;
  if (s === "high") return <svg {...p}><path fill="currentColor" d="M6 .6L11.6 11H.4z" /></svg>;
  if (s === "medium") return <svg {...p}><rect fill="currentColor" x="1" y="1" width="10" height="10" rx="1" /></svg>;
  if (s === "low") return <svg {...p}><circle fill="currentColor" cx="6" cy="6" r="5" /></svg>;
  return <svg {...p}><circle fill="none" stroke="currentColor" stroke-width="2" cx="6" cy="6" r="4.5" /></svg>;
};
