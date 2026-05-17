# Satisfactory Notebook

A printable A5 booklet of every Satisfactory item, recipe, building, generator, miner, resource, and schematic. Built with Next.js (App Router), Tailwind, and a static data pipeline that reads the game's own `Docs.json`.

![Sample print frame](docs/modframe.jpg)

## Run

Requires Node 22 LTS (see `.nvmrc`) and Yarn 1.

```sh
yarn install
yarn dev        # http://localhost:3000
yarn build      # production bundle
yarn start      # serve the production bundle
yarn typecheck  # tsc --noEmit
yarn lint       # next lint (ESLint 9 flat config)
yarn test       # vitest unit tests
yarn test:print # playwright print-PDF assertions (requires `yarn playwright install` once)
```

## Refresh game data

One command pulls the latest `Docs.json` straight from your local Satisfactory install, regenerates `src/data/output.json` and `src/data/imageMapping.json`, and resolves any missing icons from [greeny/SatisfactoryTools](https://github.com/greeny/SatisfactoryTools).

```sh
yarn data:refresh
```

The script auto-detects Steam (macOS / Windows / Linux) and Epic (Windows) installs. Override with any of:

```sh
yarn data:refresh --docs /path/to/Docs.json
yarn data:refresh --game-dir /path/to/Satisfactory
SATISFACTORY_DOCS=/path/to/Docs.json yarn data:refresh
SATISFACTORY_DIR=/path/to/Satisfactory yarn data:refresh
```

By default the icon resolver is non-destructive: existing PNGs in `public/images/` are preserved, and only missing icons are pulled from greeny's mirror. Sharp generates AVIF + WebP siblings for every PNG so `<picture>` tags can serve modern formats on screen and PNG on the print pipeline.

Force a full icon re-pull from greeny:

```sh
yarn data:refresh --refresh-icons
```

Skip icon work entirely (data only):

```sh
yarn data:refresh --skip-icons
```

There is no canonical community mirror of raw `Docs.json` for current game versions, which is why the refresh uses your local install as the source of truth. When Satisfactory 1.2 (or any future patch) drops, update the game in Steam, run `yarn data:refresh`, and commit the diff. The per-run delta is written to `src/data/diff.txt` (gitignored).

## Print the booklet

The site is designed to print to A5 pages with 1mm margins.

1. Open [http://localhost:3000/printables](http://localhost:3000/printables) for the cover + legend, and [http://localhost:3000/](http://localhost:3000/) for the item booklet body.
2. Use Chromium-based browser print preview (Cmd+P / Ctrl+P).
3. Choose **Save as PDF**, paper size **A5**, margins **None** (the `@page` rule in `globals.css` provides 1mm internal margins).
4. The sidebar (hidden in print) toggles four body classes that change the booklet's layout:

| Toggle | Effect |
|---|---|
| `multiple-per-page` | Pack multiple item cards per A5 page instead of one-per-page. Recipe cards never split. |
| `hide-alternates` | Hide every Alternate recipe so the booklet only shows the primary path. |
| `hide-cycle-rates` | Suppress the per-cycle rate next to each ingredient/product. |
| `use-decimals` | Render rates as decimals instead of fractions. |

Page-break behavior is driven by a small Tailwind idiom inside `Item.tsx` and `Recipe.tsx`:

- Default mode: every Item gets `break-after-page`, so one item per page.
- `multiple-per-page`: Items get `break-after-auto break-inside-avoid orphans:3 widows:3`, packing tightly while keeping recipes from splitting.
- Recipe cards carry `break-inside-avoid` so a recipe is always a single block.

The cover and legend each occupy a full A5 page via `print:h-[195mm]`.

## Pipeline overview

```
<Steam>/Satisfactory/CommunityResources/Docs/Docs.json
        │  (yarn data:refresh)
        ▼
src/data/en-US.json
        │  (parseDocs.ts via tsx)
        ▼
src/data/output.json         ← consumed by every page via helpers.ts
src/data/imageMapping.json   ← consumed by ItemImage.tsx
public/images/*.png|webp|avif ← icons pulled from greeny + sharp-optimized
```

## Project structure

- `src/app/(pages)/` - the App Router routes: `/`, `/item/[className]`, `/building/[className]`, `/printables`, `/temp` (theme preview, dev only)
- `src/components/` - `Item`, `Recipe`, `RecipePart`, `Fraction`, `ItemImage`, `CommandPalette`, `Sidebar/`
- `src/data/` - generated `output.json`, `imageMapping.json`, plus `helpers.ts` (lookups + production-rate math)
- `src/scripts/bin/parseDocs.ts` - the Docs.json → output.json transformer (exported as `runParseDocs`)
- `src/scripts/refresh/` - the `yarn data:refresh` entry point and helpers (`detectInstall`, `iconResolver`, `greenyMirror`)
- `src/scripts/icons/optimize.ts` - sharp wrapper that emits AVIF + WebP for every PNG
- `tests/print.spec.ts` - Playwright print-PDF assertions
