# DialKit fork, developed here

A copy of [DonSober/dialkit](https://github.com/DonSober/dialkit), branch `mekwek-2.3`, at commit
`b6d3ece`, without `example/`, `examples/` and the lockfile. The playground runs it from source:
`vite.config.ts` aliases `dialkit/vanilla` and `dialkit/vanilla/styles.css` to `src/`, and
`tsconfig.json` points the `dialkit/vanilla` types here. Save changes still runs through the
`dialkit/vite` plugin from `node_modules`, which this fork leaves unchanged.

This folder keeps the fork's own code style; the project's lint and format skip `packages/`.

## What changed from `b6d3ece`

The fork put its panel upgrades into the React adapter and shared core. The plain-JavaScript
(`vanilla`) adapter, which the Solid 2 playground uses, was still upstream's. It now matches the React
panel:

- `src/vanilla/ControlRenderer.ts`: rows are kept by path, so controls slide in and out as
  `withVisibility` rules change and folders keep their state. Renders anchor, background
  (in a folder with reset), `_fields` rows, folder reset (sliders spring to the reset value),
  hints, slider units, segmented selects, pad `hideLabel` / `dragLabels`, and accordion folders.
- `src/vanilla/controls.ts`: folder reset button, header meta and actions, hints, scroll fades;
  segmented icons, group label and pill placed by fraction; slider units and reset spring; hints on
  toggle, text and slider.
- `src/vanilla/transitions.ts`: type row first, Bézier fields, Intensity, Presets folder, copy
  and paste, reset, hints, and spring durations up to 5 s.
- `src/vanilla/menus.ts`: `display: 'segmented'` selects with `hideLabel`; the version menu's
  rename, lock, drag to reorder and `noun`.
- `src/vanilla/DialRoot.ts`: `accordion` option, the "Hold H" tip, hint listeners and
  keyboard-only focus rings.

Not yet ported: the vanilla timeline (`src/vanilla/DialTimeline.ts`) has none of the React
timeline's changes.

## Sending it back to the fork

Copy `src/` over a checkout of `mekwek-2.3` (or `git diff` this folder and apply it there with
`--directory`), build, and tag a release as before.
