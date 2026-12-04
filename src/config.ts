import site from "../site.config.json";

export const config = {
  displayName: site.displayName, // "Aran_Z": change the product name here only
  slug: site.slug,
  showFooter: site.showFooter,
  footerLine: site.footerLine,
  seedVersion: site.seedVersion,
  // Fixed "today" for the demo, so dates and series never change between reloads.
  demoDate: "2026-11-16",
} as const;
