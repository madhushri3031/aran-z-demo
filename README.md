# Aran_Z

Aran_Z is a front-end prototype of the Aran_Z platform: a cloud-native application protection
platform (CNAPP) that brings cloud posture, workloads, identity, Kubernetes and application code
into one place, so one attack path can be followed from end to end.

It is a static site. It has no backend, makes no network requests at runtime, and never connects
to a cloud account.

## What is in it

- **Command Center**: overall risk, the module-health wall, top risks and connected accounts.
- **5 modules**: CSPM, CWPP, CIEM, KSPM and ASPM. Each has KPI tiles, charts (every chart has a
  table view), a findings table with search, filters and a detail panel, and the module's
  capabilities.
- **Guided tour**: 7 steps that follow one incident across the modules, then a summary.

## Run it

You need Node.js 22 or later.

```sh
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # writes the static site to dist/
npm run preview  # serves dist/ at http://127.0.0.1:4173/aran-z-demo/
```

Other scripts: `npm run typecheck`, `npm run test:unit`, `npm run qa` (Playwright and axe checks
against `npm run preview`), and `npm run scan` (secret scan).

## The guided tour

Select **Guided tour** in the top bar or on the Command Center. Each step opens the real module
screen, highlights what matters and opens the related finding. The address bar holds the step
(for example `#/story/3`), so a step can be shared or reloaded.

| Key | Action |
|---|---|
| Right arrow, Space, Enter | Next step |
| Left arrow | Previous step |
| Esc | Leave the tour and stay on the current screen |
| P | Presenter notes: talking points, a timer and a target time per step (under two minutes in total) |

The tour also has Back, Next and Restart buttons and step dots. It respects reduced-motion settings.

## Deployment

`.github/workflows/pages.yml` builds the site on every push to `main` and publishes `dist/` to
GitHub Pages. The site is served at `/aran-z-demo/`, which is set in `site.config.json`.

## Licence

To be decided.
