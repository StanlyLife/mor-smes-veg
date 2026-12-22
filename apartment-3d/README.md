# Mor Smes veg 11C planner

Editable 3D model and interactive renovation budget for the apartment, built from the FINN listing (floor plan dimensions + photos).

- Online (Claude Artifact): https://claude.ai/artifact/Uv3hhKhGY39zxmSYjnJj7f (designs save to your Claude account; Kostnader opens an in-app budget summary)
- Local: run `node apartment-3d/serve.js` from the repository root and open http://localhost:8765/apartment-3d/
  (with the listing photos in `listing/images/` the local copy also shows them and can overlay the original floor plan in Plan view)

## Build, dist & verify

Edit the sources in `src/`, then run:

```sh
node apartment-3d/build.js   # regenerates the planner, budget, purchases and guides
node apartment-3d/dist.js    # collects public site in dist/ for Vercel
node apartment-3d/check.js   # verifies Excel sync, budget invariants, 3D room reconciliation, JS syntax & dist/
```

Vercel runs all three steps automatically via `vercel.json`.

## Sharing projects across computers

Choose **Del** in the planner or **Mine forslag → Del prosjekt**. The current design is included, even before autosave. Select **Alle … forslag** to send every design in the same project. Saved floor measurements, trial pieces, checklists, budget settings and ceiling calibration are included by default. Contractor quotes and contact details require a separate opt-in. Device preferences, photos and older backup files stay local.

Use **Kopier lenke** and open the complete link on the second computer. Check the summary, then choose **Åpne som kopi**. All imported designs get new IDs and a separate set of budget and guide records. Open the guides again after switching projects. The recipient can continue editing and send a new snapshot back. Each link captures one point in time.

The data is in the URL fragment after `#prosjekt=`. The web server does not receive the fragment. Anyone with the link can read the data. Links cannot be revoked. For apps that truncate long links, use **Last ned prosjektfil** and **Del → Åpne lenke eller fil → Velg prosjektfil**. This dialog also accepts pasted URLs and older `#design=` links.

On a hosted site the link targets the current page. A loopback or file URL normally targets the public Vercel site, which needs the same build. To test before publishing, serve the generated `dist/` on loopback and run `node apartment-3d/serve-share.js` after building. On the sender, keep using the same local origin where your designs are saved. Open **Del** again. It reads the temporary Wi-Fi address from `dist/src/share-site.json`. Only the public build is served on the private interface, under a random path on port 8778. Use a trusted network and keep the Mac awake. Stop with Ctrl+C. Restart after rebuilding. Past links can still be pasted into **Del → Åpne lenke eller fil** on an updated copy of the app.

## Shared measurements

Edit [src/survey.js](src/survey.js) for the apartment's baseline dimensions in millimetres. The editor, floor guide, printable plan and Blender read the same room outlines, openings and fixed cabinet footprints. The budget reads a checked export of this survey. After a measurement change, close Excel and run the following from the repository root before rebuilding the pages.

```sh
python3 apartment-3d/budget/sync-workbook.py --apply-survey
python3 apartment-3d/budget/sync-workbook.py --check
```

See [budget/README.md](budget/README.md) for the recalculation runtime. Rebuild the lighting maps below if the shell or fixed cabinetry changes. Rebuild the site and run the checks above. The checks report any new recommended dry-fit offsets after a dimension change.

The baseline describes the whole room. For example, the budget allows for the full 7.881 m² kitchen. The installation study uses the 4.455 m² footprint clear of fixed cabinets, including empty appliance bays, before edge gaps. The entrance is 1,090 mm deep with a 1,070 mm clear passage on the plan.

Saved designs and trial measurements are separate overrides. Opening a design only migrates recognised, unedited legacy openings. When that changes walls or furniture, **Mine forslag → Last ned kopi fra før nye mål** downloads the pre-migration file from this browser. Use **Nytt fra Palermo** to see the empty kitchen bays without changing the furniture saved in older designs.

## Innkjøp

The [shopping list](./innkjop.html) records the 18 December 2026 BAUHAUS Uddevalla purchase in SEK. It is separate from the estimated NOK budget. Edit `src/innkjop.json` and rebuild. Each row holds the quantity, unit price in öre before discount, any discount for the entire row, and candidate BAUHAUS product links. Identical lines are combined only at the same unit price. Search works with Norwegian names and Swedish receipt text. No card or order identifiers are included.

## Leggeguide for Palermo

Open [Målerunde](./gulvguide.html#maal) on a phone to record 34 floor-level distances, starting at the dining room arch. For a temporary local link, run `node apartment-3d/build.js` and then `node apartment-3d/serve-guide.js` on the Mac. Open the printed URL on the same trusted Wi-Fi. This read-only HTTP server shares the guide and its bundled assets. Keep the Mac awake while loading or reloading. Ctrl+C stops sharing and a restart gives a new link.

Safari on iPhone cannot read LiDAR depth directly. Type a distance, paste one reading from Apple's Measure app, or use **Foto** for a rough estimate. Photograph a flat A4 sheet and the endpoints on the same plane, mark the four corners starting with a long side, then A and B. Photos stay in memory on the phone. Check dimensions with a tape before cutting. **Se i 3D** previews changes for approval. Drafts are browser-local. To transfer them to another browser or back them up, use **Lagre målefil**, then **Åpne målefil** in the receiving guide to review and apply the JSON.

Start in **Byggeguider → Leggeguide · Palermo** or [open the dining room](./gulvguide.html#spisestue-1-akse). Mark the centre of the arch. Check the row of V tips from the balcony side through the arch to the living room. [A1](./gulvguide.html#spisestue-1) is the first whole plank in the dining room dry fit. The [finished view](./gulvguide.html#spisestue-1-ferdig) shows the shared grid for dining room, kitchen and living room. A single 107.95 mm trial border follows the walls, cabinets and jambs. Both openings remain clear of transverse borders. Bedrooms and the L-shaped entrance have independent trial fields pending measurements of the connections.

Use **Rommål** for millimetre dimensions at floor level. The opposite sides and diagonals check the rectangular approximation. The planned arch position follows the left offset unless a distance from the end cabinets to the centre line overrides it. Blank fields use drawing or photo estimates where available, including 1,935 mm at the arch, 895 mm at the kitchen opening and 610 mm at the cooker bay. The 1,000 mm worktop gap leaves the clear width at floor level unknown. The [kitchen guide](./gulvguide.html#kjokken-1) keeps the original cabinets and omits the cooker, dishwasher, fridge and freezer. Measure cabinet runs in step 1, the opening, depth and first jamb in [step 4](./gulvguide.html#kjokken-4), recesses in step 5 and the axis in step 8.

The guide compares 153 longitudinal placements at 1 mm intervals per independent trial field without moving the V-tip axis sideways. Dining, living and kitchen share one position. The entrance and bedrooms have their own positions. It checks five positions within ±2 mm of each candidate and weighs small pieces, offcuts before reuse and balance. The suggestion is a dry-fit comparison. Apply it explicitly to change the saved position. Legacy links ending in `-test` preview the default position without overwriting the saved shift.

**Første kapp** opens a 3D bench with the blank, cut lines and a yellow mark on the retained piece. The [default first dining cut](./gulvguide.html#spisestue-9-kapp) can change with the dimensions. Print a paper trial template on A4 at 100%, check the 100 mm reference with a ruler and match registration lines before testing the fit. Planks crossing an opening share one ID and one check mark. The CSV lists each piece once. Checks and resume state depend on the geometry, placement and border option.

The [11 standard 5G exercises](./gulvguide.html#ovelse-1) illustrate an unbordered start from A1, B2 and A3 through four rows and the starter cut. Room numbers describe the dry fit. The guide does not verify lock clearance, the starting wall or the order of installation across openings. Get a written joint detail and laying sequence from BerryAlloc before cutting or locking the proposed border. [Questions for BerryAlloc](./gulvguide.html#ramme) include the site dimensions.

The eight chapters cover Zenn Click Comfort 55 Herringbone 60002246 in six dry rooms. Run `node build.js` to assemble the guide and baseline areas from `src/survey.js`. Serve over HTTP. Three.js r160 and its MIT license ship in `guides/vendor/`. The guide renders on demand, respects reduced motion and keeps text available without WebGL. The generated oak is illustrative. Measurements and progress stay in this browser, separately from the budget and 3D editor.

## Palermo and Blender assets

New installations open **Palermo · Mørk eik**. On an existing installation, choose it from the design menu. **Opplev** opens the walkthrough. The six dry rooms show 609.6 × 107.95 mm herringbone planks with a one-board border. The border is a design study pending a joint detail from the manufacturer. The tiled bathroom and the Gerflor estimate in **Planlagt oppussing (budsjett)** are unchanged.

The exported models and daylight map are checked in. To regenerate them from the repository root with Blender 5.3.1, run

```sh
blender --background --factory-startup --python-exit-code 1 --python apartment-3d/blender/build_hero_assets.py
blender --background --factory-startup --python-exit-code 1 --python apartment-3d/blender/build_env_and_lightmaps.py -- --maps-only
blender --background --factory-startup --python-exit-code 1 --python apartment-3d/blender/build_indirect.py
```

The first command exports 13 Draco-compressed models, including the sectional, bed, olive tree and curtains. The second bakes occlusion into the floor and ceiling maps. The third bakes window light into `lightmaps/daylight.webp` with Cycles. The scripts use Node on PATH or the NODE environment variable to read the shared survey. The planner drops the baked map when the wall layout, openings or ceiling no longer match. Lamps and sun direction are controlled in the browser. In the high-quality walkthrough, a single reflection target serves the largest visible mirror in the current room while the camera is still.

## 3D performance

The editor limits high-quality stills to 1.9 million pixels. During an orbit it skips costly post-processing and adjusts the image between 0.44 and 0.96 million pixels as frame times change, subject to the viewport size. The detailed view returns after 130 ms of inactivity. On slower Macs, turn off **Myke skygger (høy kvalitet)** under **Bygg → Visning og innstillinger** for a simpler 1.05-million-pixel maximum.

To compare machines, open [the local benchmark](http://localhost:8765/apartment-3d/?perf) with the same design and window size. Wait for the model count to settle, then run **Test 3D-ytelse** twice. The camera returns to its starting angle. The panel reports browser animation frame timing during rotation, the 95th percentile frame time, draw calls and triangles. Display refresh rate limits the measured frame rate. The benchmark runs locally.

## 3D Planner features

- **Kontroller** in the header or `?` opens an illustrated guide to 3D, Plan, Gå inn and furniture. Choose Styreflate (default) or Mus. The browser remembers that choice locally.
- **Move around in 3D and Plan.** Swipe with two fingers or use WASD to pan. Hold Shift with WASD for faster movement. Pinch toward the pointer to zoom. In 3D, drag on empty space or hold Shift and swipe to orbit and tilt. Comma and period rotate the camera even with a selected object. In Plan, drag to pan. Use +/− to zoom and 0 to fit the view. Mouse mode uses the scroll wheel for zoom. The hand, Space-drag and right-drag still pan in 3D. The wall tool is now T and measuring is M.
- **Walk through rooms.** In Gå inn, tap the floor, use the thumbstick or walk with WASD. Drag to look around. Two-finger scrolling moves forward and back or turns sideways. Q and E turn the camera. In Opplev, Escape restores the previous editing view.
- **Arrange furniture.** Select a piece before dragging it. Use `Flytt`, `Dupliser` or `Bytt` to preview the result. Tap the floor, adjust with the arrows (1 cm, or 10 cm with Shift), and confirm with the primary button or Enter. R turns right 90°, Shift+R turns left and Q/E turn by 15°. Escape cancels the preview. A confirmed replacement retains the position and orientation unless adjusted, and can be undone in one step.
- **Design presets** include `Palermo · Mørk eik`, `As listed`, `Planlagt oppussing (budsjett)` (Gerflor herringbone vinyl, rehab walls, Genesis Dove 60×60 + Terra Chiaro 5×5 bathroom, Deco HDPS light-oak `spiletak` in bathroom + hallway, and IKEA METOD + Noremax + SÄLJAN U-kitchen), `Oppussing`, and `Renovated`.
- **Furniture catalog & filtering:** 87 catalog pieces (24 JYSK Norway, 40 IKEA Norway, 22 Studio and the Gear4music SDP-2 digital piano), plus built-in fixtures with distinct 3D geometry (curved bouclé cloud sofa, U-shaped sectional, oak daybed, POÄNG bentwood, Wishbone Y-chair, cantilever leather, fluted pillar & X-trestle tables, arched & MILSBO glass vitrines, String wall shelving, curved fluted TV console, built-in media wall, nesting & pebble coffee tables, arched lamp, linear 3-globe & layered pendants, indoor olive tree, leaning arch mirror). Compact sticky filter bar with single-line Room & Type strips, collapsible Brand / Shape & Style / Width / Sort drawer, removable active filter chips, Norwegian search, and 1-click expandable 3-column gallery mode (`↔`).
- **Studio editor** — Warm ivory and green by default, with a saved dark theme. The 3D editor opens in `Kveld` with a charcoal backdrop and an amber edge around the selected room. With lamps enabled, nearby surfaces pick up warm light from the fixtures. The moon button remembers your preview preference in this browser. The sun controls still take precedence, and the preview leaves the saved apartment, walkthrough, comparison and film unchanged. Select an apartment label or a numbered row to focus a room. `Hele boligen` clears the selection, while the fit control frames the whole apartment in 3D and keeps the inspector open. `Planlegg` restores the previous editing view after a walkthrough in `Opplev`. On phones the room controls open below the model.
- **Room controls** — `Materialer` shows the selected finishes, room styles and the room budget. Switch to `Detaljer` for measurements, ceiling height, trim and photos. Arrow keys switch between tabs. Undo and redo preserve the open swatch group. The balcony has its own view and finishes, outside the indoor room budget.
- **Before / After Compare (`B`):** Real-time 3D split-screen wipe slider or full-screen peek against `As listed` or any preset/saved design from any 3D or Walk angle.
- **Plan clearances:** Architectural 2D 90° door-swing arcs in Plan view with live furniture clash detection.
- **Camera views:** Curated room viewpoints (`Kameravinkel`) matching the apartment's key sightlines and listing angles.
- **Project sharing** uses compressed links and portable files. See [Sharing projects across computers](#sharing-projects-across-computers).
- **Live room budget & calibration sync:** Room Inspector displays live room cost estimates linked directly to `kostnader.html`, and light/dark theme + measured ceiling height stay synced across both pages.

## Renovation budget (`kostnader.html`)

The **Kostnader** link in the planner opens the interactive room-by-room budget at `kostnader.html`:

- Toggle individual rooms, **+15 % reserve**, **DIY vs. contractor labour**, new **IKEA METOD kitchen**, and **Deco HDPS slatted ceilings (`spiletak`)** in real time.
- Compare **Bathroom tile-on-tile** (Excel baseline) against a **Full wet-room rehab (TG3 fix)** allowance, plus toggleable/editable allowances for unpriced essentials (painting/primer, trim/mouldings, floor prep, electrical, TG2 kitchen pipes).
- Calibrate ceiling height (synced with the 3D planner), log contractor quotes vs. budget (**Tilbudssporing**), and export per-trade contractor briefs (**Anbudsgrunnlag**).
- The editable workbook and exported baseline data live in `budget/`. After editing and recalculating `Oppussingsbudsjett.xlsx`, run `python3 apartment-3d/budget/sync-workbook.py` (or `--check` to verify). See `budget/README.md` and `budget/priskontroll.md` for audit notes dated 30 October 2026.

The listing photos, and the AI stages and videos made from them, belong to the broker's photographer and are not in this repository.

Model notes: walls follow the Anticimex sketch (marked "not to scale"), so expect a few centimetres of error until laser-measured. Default ceiling height is 2.40 m (editable via Calibration). Top of the plan faces east (balcony, lake view).
