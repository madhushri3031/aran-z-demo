# Aran_Z design tokens (proposal)

Status: **proposal for review.** Tokens are applied only to the app shell and the Command Center (Stage B2).
They are not applied to the module pages until you approve them. Source of truth: `src/styles/tokens.css`.
Preview pages (dev server only): `design/preview.html` and `design/logo-concepts.html`.

## Direction

"Ruled broadsheet + rampart." Warm paper neutrals, hairline-ruled panels instead of floating cards,
ink as the action colour, tabular figures everywhere, and one signature element: module health drawn as a
rampart wall. Dense but calm, as an operator's tool.

## Which skill decided what

| Decision | Skill | Reasoning it supplied |
|---|---|---|
| Surface mode "operate": familiar navigation, standard controls, the style lends only type, palette, density and one signature move | impeccable | Mode rules for app and dashboard surfaces |
| Warm paper neutrals, hairline-ruled panels, tabular figures | impeccable | Its direction roll assigned a data-broadsheet world |
| Rampart wall as the one signature move | impeccable | "Name the signature move concretely" |
| Reserved colour for the incident path only | impeccable | Borrowed discipline from its orienteering challenger, where the course line rides over the map |
| Status shown by form (solid, half, dashed), not by colour alone | impeccable | Borrowed discipline from its emission-line challenger |
| Fixed rem type scale, ratio about 1.18, one sans family for UI | impeccable | Operate typography rules |
| Motion 120 to 240 ms, state only, no page-load choreography | impeccable | Operate motion rules |
| Data-dense dashboard style, 44 px touch targets on phones, visible focus, 375/768/1024/1440 checks | ui-ux-pro-max | Design-system search for an enterprise security dashboard |
| Source Sans 3 / Source Serif 4 / Source Code Pro | ui-ux-pro-max | Its "Corporate Trust" pairing (Source Sans 3), extended within one superfamily |
| 4 px spacing scale, nothing under 13 px, sentence case, no tracked capitals | design-taste-frontend | System rules |
| Ease curves without overshoot; hover lift 1 to 2 px; press 1 px | design-taste-frontend | Motion tokens |
| No violet or lavender in the interface; categorical chart slot 7 (violet) dropped | design-taste-frontend | "Never violet" rule |
| Ink as the only filled action colour; interface 90 to 95% neutral | design-taste-frontend | Colour rules |
| Severity palette, chart palettes, table view for every chart, legends, single y-axis | dataviz | Validator, color formula, anti-patterns |

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f6f5f1` | `#0f100e` | page plane |
| `--surface` | `#fdfcfa` | `#181917` | panels |
| `--surface-2` | `#efede7` | `#1f201d` | nav rail, top bar, table header |
| `--surface-3` | `#e6e3db` | `#2a2b27` | hover, selected |
| `--ink` | `#1c1b18` | `#ecebe5` | text, primary action, focus ring |
| `--ink-2` | `#47453f` | `#c4c2b9` | secondary text |
| `--muted` | `#67645c` | `#9b988e` | labels, meta |
| `--path` | `#0e7a7e` | `#3fbfc2` | incident path only |
| `--good` | `#1f7a3a` | `#3fae5f` | good deltas |

Contrast on panels: ink 16.8:1 and 14.8:1, ink-2 9.4:1 and 9.9:1, muted 5.8:1 and 6.1:1, path 5.0:1 and 7.9:1.

### Severity (dataviz validator: PASS in both modes)

| Severity | Light | Dark | Shape |
|---|---|---|---|
| Critical | `#a20222` | `#f84a54` | diamond |
| High | `#db5a00` | `#b24b0a` | triangle |
| Medium | `#c9ac3e` | `#a68a06` | square |
| Low | `#265496` | `#2f72b1` | circle |
| Info | `#67645c` | `#9b988e` | ring (neutral, not validated as a hue) |

Validator results, adjacent pairs in severity order:

| Mode | Lightness band | Chroma | Worst CVD ΔE | Worst normal-vision ΔE | Contrast |
|---|---|---|---|---|---|
| Light (surface `#fdfcfa`) | pass | pass | 11.8 (target 8) | 18.5 (floor 15) | Medium 2.2:1: relief via icon + word |
| Dark (surface `#181917`) | pass | pass | 9.5 | 15.1 | all at least 3:1 |

In light mode, colour darkens as severity rises. Severity never appears as colour alone: chips carry the shape and the word.

Chart categorical slots 1 to 6 come from the dataviz reference palette. Heatmaps use its one-hue blue ramp.

## Type

Source Sans 3 for UI and data, Source Serif 4 for page titles only, Source Code Pro for IDs and ARNs. All self-hosted.

| Token | Size | Use |
|---|---|---|
| `--fs-1` | 13 | labels, meta, axis ticks |
| `--fs-2` | 14 | table cells, dense UI |
| `--fs-3` | 16 | body, captions |
| `--fs-4` | 18 | panel titles |
| `--fs-5` | 21 | section titles |
| `--fs-6` | 25 | page title on phones |
| `--fs-7` | 30 | page title (serif) |
| `--fs-8` | 36 | KPI figure |
| `--fs-9` | 44 | global risk score |

## Spacing, density, radius, elevation, motion

| Group | Values |
|---|---|
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Density | compact (desktop): 36 px rows and controls; comfortable (phones, or `data-density`): 44 px |
| Radius | 2, 4, 6, 8 (squared, like cut stone) |
| Elevation | panels have none, only a hairline. `--e-1` for popovers, `--e-2` for drawers and dialogs |
| Motion | 120 fast, 180 base, 240 panel, 220 route, 600 chart entrance, 900 count-up. Ease `cubic-bezier(.2,.8,.2,1)`, no overshoot. All zero under reduced motion |
