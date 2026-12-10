# Mor Smes veg 11C planner

Editable 3D model and interactive renovation budget for the apartment, built from the FINN listing (floor plan dimensions + photos).

- Online (Claude Artifact): https://claude.ai/artifact/Uv3hhKhGY39zxmSYjnJj7f (designs save to your Claude account; Kostnader opens an in-app budget summary)
- Local: run `node apartment-3d/serve.js` from the repository root and open http://localhost:8765/apartment-3d/
  (with the listing photos in `listing/images/` the local copy also shows them and can overlay the original floor plan in Plan view)

## Build, dist & verify

Edit the sources in `src/`, then run:

```sh
node apartment-3d/build.js   # regenerates planner.html (Artifact), index.html and kostnader.html
node apartment-3d/dist.js    # collects public site in dist/ for Vercel
node apartment-3d/check.js   # verifies Excel sync, budget invariants, 3D room reconciliation, JS syntax & dist/
```

Vercel runs all three steps automatically via `vercel.json`.

## 3D Planner features

- **Design presets:** `As listed`, `Planlagt oppussing (budsjett)` (matching the exact budgeted Gerflor herringbone vinyl, rehab walls, Genesis Dove 60×60 + Terra Chiaro 5×5 bathroom, Deco HDPS light-oak `spiletak` in bathroom + hallway, and IKEA METOD + Noremax + SÄLJAN U-kitchen), `Oppussing`, and `Renovated`.
- **Furniture catalog & filtering:** 86 branded & Studio sculptural pieces (24 JYSK Norway, 40 IKEA Norway, 22 Studio Nordic silhouettes + built-in fixtures) with distinct 3D geometry (curved bouclé cloud sofa, U-shaped sectional, oak daybed, POÄNG bentwood, Wishbone Y-chair, cantilever leather, fluted pillar & X-trestle tables, arched & MILSBO glass vitrines, String wall shelving, curved fluted TV console, built-in media wall, nesting & pebble coffee tables, arched lamp, linear 3-globe & layered pendants, indoor olive tree, leaning arch mirror). Compact sticky filter bar with single-line Room & Type strips, collapsible Brand / Shape & Style / Width / Sort drawer, removable active filter chips, Norwegian search, and 1-click expandable 3-column gallery mode (`↔`).
- **First-time decorator UX:** Guided Welcome Card with starter actions, decluttered single-row top bar + grouped `Tools` popover, decorator-first Room Inspector with 1-click Nordic palettes, live placement footprint guide, and contextual action bar.
- **Before / After Compare (`B`):** Real-time 3D split-screen wipe slider or full-screen peek against `As listed` or any preset/saved design from any 3D or Walk angle.
- **Plan clearances:** Architectural 2D 90° door-swing arcs in Plan view with live furniture clash detection.
- **Camera views:** Curated room viewpoints (`Views`) matching the apartment's key sightlines and listing angles.
- **Shareable links:** Zero-backend compressed URL sharing (`Copy share link` in the Designs menu) so designs can be shared directly on Vercel without manual JSON import/export.
- **Live room budget & calibration sync:** Room Inspector displays live room cost estimates linked directly to `kostnader.html`, and light/dark theme + measured ceiling height stay synced across both pages.

## Renovation budget (`kostnader.html`)

The **Kostnader** link in the planner opens the interactive room-by-room budget at `kostnader.html`:

- Toggle individual rooms, **+15 % reserve**, **DIY vs. contractor labour**, new **IKEA METOD kitchen**, and **Deco HDPS slatted ceilings (`spiletak`)** in real time.
- Compare **Bathroom tile-on-tile** (Excel baseline) against a **Full wet-room rehab (TG3 fix)** allowance, plus toggleable/editable allowances for unpriced essentials (painting/primer, trim/mouldings, floor prep, electrical, TG2 kitchen pipes).
- Calibrate ceiling height (synced with the 3D planner), log contractor quotes vs. budget (**Tilbudssporing**), and export per-trade contractor briefs (**Anbudsgrunnlag**).
- The editable workbook and exported baseline data live in `budget/`. After editing and recalculating `Oppussingsbudsjett.xlsx`, run `python3 apartment-3d/budget/sync-workbook.py` (or `--check` to verify). See `budget/README.md` and `budget/priskontroll.md` for audit notes dated 30 October 2026.

The listing photos, and the AI stages and videos made from them, belong to the broker's photographer and are not in this repository.

Model notes: walls follow the Anticimex sketch (marked "not to scale"), so expect a few centimetres of error until laser-measured. Default ceiling height is 2.40 m (editable via Calibration). Top of the plan faces east (balcony, lake view).
