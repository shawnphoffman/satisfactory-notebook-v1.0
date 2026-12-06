# Satisfactory Notebook

A printable A5 booklet of every Satisfactory item, recipe, building, generator, miner, resource, and schematic. Built with Next.js (App Router), Tailwind, and a static data pipeline that reads the game's own `Docs.json`.

Game data is current as of **Satisfactory 1.2**: 195 items, 860 recipes, 543 buildings, and 462 schematics.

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

`yarn data:refresh` rebuilds every static data file the site reads. It copies the latest `Docs.json` out of your local Satisfactory install, regenerates `src/data/output.json` and `src/data/imageMapping.json`, then pulls any missing icons from [greeny/SatisfactoryTools](https://github.com/greeny/SatisfactoryTools) and emits AVIF + WebP siblings via sharp.

There is no canonical community mirror of raw `Docs.json` for current game versions, so the local install is the source of truth. When a patch drops, the steps below give the same result every time.

### Step 1. Update Satisfactory in Steam (or Epic)

Wait until Steam reports the game as fully patched. The file we care about is `<Satisfactory>/CommunityResources/Docs/Docs.json`.

### Step 2. Run the refresh

From the repo root:

```sh
yarn data:refresh
```

The script will print:

```
🛰  Detecting Satisfactory install...
   found: <path>/Docs.json (steam-macos|steam-windows|steam-linux|epic-windows)
📄 Copying Docs.json → src/data/en-US.json
🛠  Running parseDocs...
   items: 195, recipes: 860, buildings: 543
   ...
🖼  Resolving icons against greeny/SatisfactoryTools...
   added: N, kept: M, missing: K
🗜  Optimizing icons (sharp → AVIF + WebP)...
   processed: N, skipped: M, errors: 0
✅ Refresh complete. Review src/data/diff.txt for the data delta.
```

If auto-detect fails, the error message lists every path it tried. Re-run with one of:

```sh
# Point at the Docs.json directly
yarn data:refresh --docs "/Volumes/Games/SteamLibrary/steamapps/common/Satisfactory/CommunityResources/Docs/Docs.json"

# Point at the install root
yarn data:refresh --game-dir "/Volumes/Games/SteamLibrary/steamapps/common/Satisfactory"

# Or set an env var instead
SATISFACTORY_DOCS="/path/to/Docs.json" yarn data:refresh
SATISFACTORY_DIR="/path/to/Satisfactory" yarn data:refresh
```

Auto-detect searches these locations:

| Platform | Path |
|---|---|
| macOS Steam | `~/Library/Application Support/Steam/steamapps/common/Satisfactory/` |
| Linux Steam | `~/.steam/steam/steamapps/common/Satisfactory/`, `~/.local/share/Steam/steamapps/common/Satisfactory/` |
| Windows Steam | `C:\Program Files (x86)\Steam\steamapps\common\Satisfactory\` (also D:, E:, F: and `SteamLibrary\steamapps\common\Satisfactory\`) |
| Windows Epic | `C:\Program Files\Epic Games\SatisfactoryEarlyAccess\`, `…\SatisfactoryExperimental\` (also D:, E:, F:) |

### Step 3. Review the data delta

`src/data/diff.txt` contains a human-readable list of every item / recipe / building / schematic added, removed, or changed since the last refresh. This file is gitignored - it's a per-run artifact, not source of truth.

Spot-check a few new entries by browsing to `/item/<className>` or `/building/<className>` in `yarn dev`, or searching with Cmd+K (`/`).

### Step 4. Review the icon delta

The refresh prints a `missing: K` count when greeny doesn't have a PNG for some new className. Drop those PNGs into `public/images/<filename>` manually (use the exact `short` name printed in the summary), then re-run:

```sh
yarn data:refresh
```

Existing icons are never overwritten - the resolver only fills gaps. To force a full re-pull from greeny (for example, if greeny released higher-quality art), use:

```sh
yarn data:refresh --refresh-icons
```

To skip icon work entirely on a quick data-only refresh:

```sh
yarn data:refresh --skip-icons
```

### Step 5. Verify and commit

```sh
yarn typecheck
yarn lint
yarn test
yarn build
git add src/data/en-US.json src/data/output.json src/data/imageMapping.json public/images
git status   # confirm only data + icons changed
git commit -m "chore(data): refresh to Satisfactory <version>"
```

`src/data/en-US.json`, `src/data/output.json`, `src/data/imageMapping.json`, and `public/images/` are the only files that should appear in the diff for a normal refresh. If a code file shows up, parseDocs picked up a new NativeClass that needs wiring (see `src/scripts/bin/parseDocs.ts`'s switch statement).

### When a patch adds new content

A major patch (1.2 was one) usually needs a few parser touch-ups on top of the data refresh. Check each of these after running it:

| Symptom | Fix |
|---|---|
| parseDocs ends with a red `NativeClass group(s) were not processed` list | Add each listed class to the switch in `src/scripts/bin/parseDocs.ts`. New buildables go in the big `parseBuildings` case; groups the notebook does not show (for example `FGCustomizationRecipe`) get an empty case. |
| A building has no icon or no build recipe | Its `Build_` class name does not match its descriptor's name. Add the pair to `wrongMapping` in `src/scripts/bin/parseDocs/building.ts`. |
| A FICSMAS or other event item shows on the main recipes page | Add its class name to the `seasonal` set in `src/scripts/bin/parseDocs/itemDescriptor.ts` so it moves to `/seasonal`. Buildings need no list: any building whose build recipe uses a seasonal item is tagged seasonal automatically. |

Re-run `yarn bin:data` after any parser change (it regenerates the JSON from the existing `src/data/en-US.json` without touching the game install or icons), then commit the parser change together with the regenerated data.

Buildables that are still in `Docs.json` but can no longer be built (Pillar Top, the two Perpendicular Wall Conveyors, a legacy steel Tilted Wall) are excluded through the `ignored` list in `building.ts` and `ignoredRecipes` in `src/scripts/bin/parseDocs/recipe.ts`. They have no icon in the game data, which is the usual sign of one.

## Print the booklet

The site is designed to print to A5 pages with 1mm margins.

1. Open [http://localhost:3000/printables](http://localhost:3000/printables) for the cover + legend, and [http://localhost:3000/](http://localhost:3000/) for the item booklet body.
2. Use Chromium-based browser print preview (Cmd+P / Ctrl+P).
3. Choose **Save as PDF**, paper size **A5**, margins **None** (the `@page` rule in `globals.css` provides 1mm internal margins).
4. The sidebar (hidden in print) toggles six body classes that change the booklet's layout:

| Toggle | Effect |
|---|---|
| `multiple-per-page` | Pack multiple item cards per A5 page instead of one-per-page. Recipe cards never split. |
| `hide-alternates` | Hide every Alternate recipe so the booklet only shows the primary path. |
| `hide-cycle-rates` | Suppress the per-cycle rate next to each ingredient/product. |
| `use-decimals` | Render rates as decimals instead of fractions. |
| `hide-description` | Drop the description text from each card and shrink its icon. |
| `show-no-recipes` | Show the items nothing produces (Wood, Leaves, Power Slugs and so on). They are hidden by default so they do not print as near-empty pages. |

Every class is off when the page loads except `use-decimals`. The "Hide Items Without Recipes" checkbox starts checked, and unchecking it adds `show-no-recipes`. An item's own page (`/item/<className>`) always shows it.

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

- `src/app/(pages)/` - the App Router routes: `/`, `/buildings`, `/seasonal`, `/item/[className]`, `/building/[className]`, `/printables`, `/temp` (theme preview, dev only)
- `src/components/` - `Item`, `Building`, `Recipe`, `RecipePart`, `Fraction`, `ItemImage`, `CommandPalette`, `Sidebar/`
- `src/data/` - generated `output.json`, `imageMapping.json`, plus `helpers.ts` (lookups + production-rate math)
- `src/scripts/bin/parseDocs.ts` - the Docs.json → output.json transformer (exported as `runParseDocs`)
- `src/scripts/refresh/` - the `yarn data:refresh` entry point and helpers (`detectInstall`, `iconResolver`, `greenyMirror`)
- `src/scripts/icons/optimize.ts` - sharp wrapper that emits AVIF + WebP for every PNG
- `tests/print.spec.ts` - Playwright print-PDF assertions
