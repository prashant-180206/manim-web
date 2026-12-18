# AGENTS.md — project handoff and engineering rules

This file is the orientation guide for the next agent working on **web-manim**.
The user-facing overview lives in [`README.md`](./README.md); this file records
the invariants, file map and verification steps that are easy to break.

The repo is a React 19 + Vite 7 + Tailwind 4 + shadcn/ui editor around a custom
Canvas 2D engine in `src/manim` and a three.js 3D engine in `src/manim3d`. The
2D editor is mounted at `/` and `/scene`; the 3D editor is `/scene3d`. The
legacy playground is `/playground` and the value lab is `/values`.

**Current state:** the 2D editor is usable end to end (create, arrange, inspect,
animate, save/open scenes). Canvas click-to-select and modifier-click
multi-selection are wired. Dragging, marquee selection and z-order changes still
happen through the panels. The 3D editor can create, select, inspect, transform,
save/open and undo/redo cubes, spheres, cylinders, cones, prisms, tori, arrows,
lines, dots and parametric surfaces; 3D animations, trackers and grouping are
not implemented.

## Verification

```bash
deno task check    # type-check (tsc --noEmit)
deno task build    # tsc && vite build
```

There are no browser/smoke tests in this repo. The user has explicitly preferred
code-level verification; do not start a dev server or browser unless asked.
The production build emits a >500 kB chunk warning — that is expected.

### Local environment (this checkout)

The repo is opened from WSL but Deno is installed on Windows (Scoop). If `deno`
is not on the WSL `PATH`, use the Windows executable directly:

```bash
DENO="/mnt/c/Users/Prashant Suthar/scoop/shims/deno.exe"

"$DENO" task check
"$DENO" task build
```

If the project scripts are not wired as Deno tasks, run the underlying tools
with Deno/npm compatibility as needed (for example `"$DENO" run -A npm:typescript/tsc --noEmit -p tsconfig.json`).
Do not leave dev servers or background processes running.

## Architecture at a glance

```text
ManimProvider (src/context/manimContext.tsx)
└── one shared Scene on an offscreen canvas
    ├── RenderLoop
    ├── Camera
    ├── MobjectManager → MobjectTree
    ├── SelectionManager
    ├── AnimationSystem
    └── TrackerSystem

EditorShell (src/components/editor/EditorShell.tsx)
├── renders one sidebar panel at a time
├── CanvasPane + SceneCanvas (mounts scene.canvas)
├── bottom tabs: Timeline / Console
├── File menu: Save / Open / Close, Undo / Redo
└── EditorContext = { scene, refresh(), log() }
```

The 3D editor mirrors the shape on a separate stack:

```text
Scene3DProvider (src/context/scene3dContext.tsx)
└── one Scene3D on its own WebGL canvas
    ├── renderer.setAnimationLoop + THREE.Timer
    ├── Camera3D
    ├── Mobject3DManager → flat root list
    ├── Selection3D (raycast)
    └── light rig

Editor3DShell (src/components/editor3d/Editor3DShell.tsx)
├── views: Scene / Inspector / Camera
├── CanvasPane + Scene3DCanvas (mounts scene3d.canvas)
├── bottom panel: Console
├── File menu: Save / Open / Close, Undo / Redo
└── Editor3DContext = { scene, refresh(), log() }
```

### Important files

| File | Responsibility |
| --- | --- |
| `src/context/manimContext.tsx` | Creates/disposes the single shared `Scene`; `useManim()` |
| `src/components/SceneCanvas.tsx` | Mounts the shared canvas, handles resize + DPR |
| `src/components/editor/EditorShell.tsx` | Layout, views, shortcuts, file menu, console, footer |
| `src/components/editor/editorContext.tsx` | `EditorContext`, `useEditor`, log/types helpers |
| `src/components/editor/editorActions.ts` | Selection, delete, seek, group helpers used by panels |
| `src/components/editor/sceneFiles.ts` | Download/read scene files, empty-scene check |
| `src/components/editor/SceneTreePanel.tsx` | Creation palette, rename, group/ungroup, visibility/lock |
| `src/components/editor/ScenePropertiesPanel.tsx` | Background colour/opacity, aspect ratio, frame measurements |
| `src/components/editor/LayersPanel.tsx` | Front-to-back tree, DnD and arrange actions |
| `src/components/editor/InspectorPanel.tsx` | Property editing, unit hints, center action |
| `src/components/editor/AnimationsPanel.tsx` | Animation creation/removal |
| `src/components/editor/TrackersPanel.tsx` | Tracker creation (number/vector), values, expression rules |
| `src/components/editor/TrackerLinksPanel.tsx` | Per-tracker property bindings and `TrackerTo` animations |
| `src/components/editor/TimelinePanel.tsx` | Playback and timeline scrubbing |
| `src/components/editor/ConsolePanel.tsx` | Log display |
| `src/components/editor/sceneHistory.ts` | Snapshot-based undo/redo for editor mutations |
| `src/manim/scene.ts` | Canvas/camera ownership, render loop, tree rendering |
| `src/manim/camera.ts` | **Only** world↔pixel conversion point |
| `src/manim/sceneProperties.ts` | Background/aspect-ratio model, presets and ratio helpers |
| `src/manim/utils/units.ts` | `PIXELS_PER_UNIT = 50`, conversion helpers, unit rules |
| `src/manim/mobject/mobect.ts` | Base transform, `worldToLocal`, `applyStrokeWidth` |
| `src/manim/mobject/plane.ts` | Grid/axes/labels plane with feature-aware hit testing |
| `src/manim/mobject/polarPlane.ts` | Rings/spokes/labels polar plane with feature-aware hit testing |
| `src/manim/mobject/helpers/mobjectmanager.ts` | Tree mutation, grouping, restore, z-order APIs |
| `src/manim/mobject/helpers/MobjectTree.ts` | `MobjectNode`, `roots` order, parent/children |
| `src/manim/mobject/helpers/mobjectregistry.ts` | Constructs mobjects by `MobjectName` |
| `src/manim/serialization/sceneSerializer.ts` | Format v3, validation, restore, v1/v2 migration |
| `src/manim3d/scene3d.ts` | 3D renderer/scene/lights/loop, canvas input, selection ownership |
| `src/manim3d/camera3d.ts` | **Only** 3D world↔screen conversion point |
| `src/manim3d/utils/selection3d.ts` | Raycast picking, click + modifier multi-selection |
| `src/manim3d/mobject/helpers/mobject3dManager.ts` | Flat root list, ids, add/delete/rename/restore |
| `src/manim3d/serialization/scene3dSerializer.ts` | Format v1 serialize/parse/apply/clear |
| `src/manim3d/UI/mobject3dUI.ts` | 3D creation palette and flat tree/action data |
| `src/manim3d/README.md` | 2D→3D file map, conventions and next steps |
| `src/context/scene3dContext.tsx` | Creates/disposes the single `Scene3D`; `useScene3D()` |
| `src/components/Scene3DCanvas.tsx` | Mounts the 3D canvas, handles resize + DPR |
| `src/pages/scene3d.tsx` | `/scene3d` loading page and editor mount |
| `src/components/editor3d/Editor3DShell.tsx` | 3D layout, views, shortcuts, file menu, history, console |
| `src/components/editor3d/editor3dContext.tsx` | `Editor3DContext`, `useEditor3D` |
| `src/components/editor3d/Scene3DTreePanel.tsx` | 3D creation palette, flat list, rename, visibility/lock |
| `src/components/editor3d/Inspector3DPanel.tsx` | 3D property editing, unit hints, `sync()` |
| `src/components/editor3d/Camera3DPanel.tsx` | FOV and focus-target controls |
| `src/components/editor3d/scene3dFiles.ts` | Download/read 3D scene files, empty-scene check |
| `src/components/editor3d/scene3dHistory.ts` | Snapshot-based undo/redo for 3D mutations |
| `src/manim/tracker/tracker.ts` | Scalar tracker plus vector parent/component model |
| `src/manim/tracker/trackerSystem.ts` | Tracker registry, bindings, expression rules, vector channel routing |
| `src/manim/tracker/trackerAnimationRegistry.ts` | `TrackerTo` animation factory for numeric/vector trackers |
| `src/manim/UI/trackerUI.ts` | Tracker UI data, vector creation, animation and expression adapters |
| `src/manim/UI/mobjectUI.ts` | Tree UI data and pre-order `zIndex` |
| `src/manim/utils/value.ts` | `Value<T>`, `ValueType`, `Values` factories |
| `src/components/valueEditors.tsx` | Editor per `ValueType`, including color picker |
| `src/App.tsx` | Route table |

## Invariants — do not break these

### 3D module (wired at `/scene3d`)

`src/manim3d/` is the three.js counterpart of `src/manim/`; the file table and
conventions live in [`src/manim3d/README.md`](./src/manim3d/README.md).
`Scene3D` owns the WebGL renderer, scene graph, lights, loop, canvas input and
selection. `Camera3D` is the only 3D world↔screen conversion point.
`Mobject3DManager` keeps a flat root list.

- The 3D editor is a separate stack: `Scene3DProvider` owns exactly one
  `Scene3D`, `Scene3DCanvas` mounts its canvas, and
  `src/components/editor3d/` provides the shell and panels. Do not reuse
  `ManimProvider`, `EditorContext`, `EditorShell` or any 2D-only panel for 3D.
- `Scene3D` attaches canvas input itself: click replaces the selection,
  Shift/Ctrl/Cmd-click toggles the multi-selection. Picking skips hidden,
  locked and zero-opacity mobjects. Do not add drag, marquee or pan assumptions.
- Reuse `Signal`, `Value`/`Values`, `ValueType` and `PIXELS_PER_UNIT`. 3D-only
  factories live in `values3d.ts`. `position`/`scale`/`radius`/`width`/`height`/
  `depth`/`side`/`tube`/`length`/`shaftRadius`/`headRadius`/`headLength`/
  `uMin`/`uMax`/`vMin`/`vMax` stay in world units, `opacity` is unitless and
  `rotation` is radians.
- Built-in 3D primitives live in `src/manim3d/mobject/`: `Cube3D`, `Sphere3D`,
  `Cylinder3D`, `Cone3D`, `Box3D` (surfaced in the UI as **Prism** for file
  compatibility), `Torus3D`, `Arrow3D`, `Line3D`, `Dot3D` and `Surface3D`.
  `Arrow3D` and `Line3D` point along local `+y` and are centred on the origin;
  `Surface3D` evaluates `xExpression`/`yExpression`/`zExpression` over a
  `(u, v)` grid with `expr-eval` and keeps the last good mesh on a parse error.
- The 3D scene format is separate: `manim-web-scene3d` v1 in
  `serialization/scene3dSerializer.ts` (serialize/parse/apply/clear). Do not
  extend the 2D v3 document with 3D fields.
- `parseScene3DDocument` validates before mutation. `applyScene3D` clears the
  scene on restore failure, never leaving it half-built.
- `Mobject3D.sync()` pushes properties to three.js; mutating a `Value` alone
  does nothing. Inspector edits must call `sync()` explicitly. Materials are
  disposed by the base class, geometry by the primitive.
- `VectorValueEditor` renders a Z control only when the stored vector has a
  numeric `z`, so 2D x/y editing stays unchanged.
- Grouping, animations, trackers, OrbitControls and a 3D timeline are
  deliberately absent. Adding them is a separate task; extend the README and
  this section when they land.

### 1. One scene instance

`ManimProvider` owns a single `Scene`. Panels must not construct their own
scenes. Use `useEditor()` inside editor panels and `useManim()` outside them.
If the provider's canvas is not mounted, the scene still renders offscreen.

### 2. World coordinates and the camera

- Origin is the **viewport centre**, `+x` right, `+y` **up**.
- `1 unit = 50 CSS pixels` (`PIXELS_PER_UNIT` in `src/manim/utils/units.ts`).
- `Scene.render()` clears in device space, installs the camera transform, then
  draws the tree in world units.
- Mobject geometry (`position`, `radius`, `width`, `height`, `vertices`, and
  any new geometry property) is expressed in **world units**.
- `position` is relative to the parent group; root objects are relative to the
  world origin. Rendering and hit testing must account for the ancestor chain.
- `Mobject.contains(x, y)` receives coordinates in the parent's space. Call
  `this.worldToLocal(x, y)` before local hit testing. `SelectionManager`
  converts the world click point into the node's parent space first.
- Do not manually add `scene.width / 2` / `scene.height / 2` to positions.
  New objects spawn at the world origin (`{ x: 0, y: 0 }`).
- Scene-wide composition lives on `scene.properties` (`SceneProperties`):
  `backgroundColor`, `backgroundOpacity` and `aspectRatio`. They are authored
  through `ScenePropertiesPanel` and serialized with the scene.
- `aspectRatio` is `"free"` or a `"W:H"` string. `Camera.setAspectRatio()`
  letterboxes the authored `camera.frame`; `worldToScreen`, `screenToWorld`,
  `bounds`, `applyTransform` and `Scene.frameRect` must all use that frame.
  Keep the `50 px/unit` world scale unchanged.
- `Scene.render()` paints the background/matte and frame border in device space,
  then clips mobjects to the frame before applying the world transform. Clicks
  on the matte return `null` instead of selecting clipped mobjects.

### 3. Screen styles are not geometry

These stay in **CSS pixels** and must not be converted by the camera or by
`PIXELS_PER_UNIT`:

- `strokeWidth` — also cancels the object's own scale via
  `Mobject.applyStrokeWidth()`
- `fontSize`
- `opacity` is unitless; `scale` is unitless

`Text` and `LatexText` compensate for the y-up camera inside their own render
methods. If you add a renderer, decide explicitly whether each property is
geometry or a screen style and document it in the Inspector via `unitHint()`.

### 4. Colors use `ValueType.color`

- Create colors with `Values.color("#rrggbb")`, never `Values.string(...)`.
- The Inspector/`ValueEditor` renders a native `<input type="color">`.
- `toHexColor()` in `src/components/valueEditors.tsx` normalises named/rgb/
  3-digit colors for the picker.
- Scene v1 files with string colors are migrated to `color` automatically.

### 5. Z-order is tree order, not a property

There is **no `zIndex` field on mobjects or nodes**.

- Rendering is pre-order over `mobjectManager.tree.roots`.
- Later siblings render **in front** of earlier siblings.
- `MobjectUI.getMobjectTreeUIData()` assigns a derived pre-order `zIndex` used
  only for display and the Layers panel's `zN` badge.
- `MobjectManager` is the only place that mutates ordering; it keeps
  `Group.children` synchronised with the tree after every move.
- Do not add a separate z-index property or sort render order by anything else.

### 6. Layers panel is front-to-back

`LayersPanel` reverses sibling arrays for display. Therefore:

- drop **above** a row → `moveInFrontOf(dragged, target)`
- drop **below** a row → `moveBehind(dragged, target)`
- drop **middle of a Group** → `moveIntoGroup(target, dragged)`
- root drop zone → `moveToRoot(dragged)` (front of the root layer)

Reject drops onto self or descendants (`isDescendantOf`).

### 7. Scene file format v3

`SCENE_FILE_FORMAT = "manim-web-scene"`, `SCENE_FILE_VERSION = 3`.

The document covers the mobject tree (including order, ids, visibility, lock,
all properties), animations, trackers (including vector component ids/values),
property bindings (including optional per-axis `yExpression`), tracker
connections, timeline time and `sceneProperties` (background colour/opacity and
authored aspect ratio). Serialization order preserves z-order and ids preserve
animation/tracker targets.

Public API:

```ts
serializeScene(scene, name)     // → SceneDocument
parseSceneDocument(input)       // validates, migrates v1/v2 → v3
applyScene(scene, document)     // clears then restores; throws on failure
clearScene(scene)               // removes all mobjects, animations, trackers
```

Rules:

- Validate everything before mutating the scene.
- If restore fails, `applyScene` must leave the scene empty, not half-built.
- When adding a mobject property or animation param, update serialization and
  the v1/v2 migration logic if the unit semantics differ.
- V3 stores child positions relative to their parent group; v1/v2 files store
  world positions and are converted during parsing.
- Bump `SCENE_FILE_VERSION` for incompatible changes and add a migration path.
- `sceneProperties` is optional on load: missing keys fall back to the defaults
  (`#0b0b0f`, opacity `1`, `"free"`), so existing v1–v3 files keep opening
  without a version bump. Validation rejects out-of-range opacity and malformed
  ratios. `clearScene()` resets the properties, and undo/redo signatures include
  them.

### 8. Vector trackers and tracker expressions

- A vector tracker is one public `Tracker` with `components.x` and
  `components.y`. The children are real scalar `Tracker`s with their own ids.
- Only the parent appears in `getTrackerInfo()`, `TrackerUI.getTrackers()` and
  the serialized `trackers` array. Components stay registered in `TrackerSystem`
  for dependency tracking but are internal to the editor.
- `Tracker.set()` throws on a vector parent; use `setVector()` or a child's
  `set()`. `rename()` keeps child names as `<parent>.x` / `<parent>.y`.
- Bindings live on the parent. A vector-property binding stores one expression
  per axis; `yExpression` defaults to the x expression. A numeric tracker bound
  to a vector property feeds the same source value to both axes.
- Property bindings resolve through
  `mobject.trackerConnector.getConnectorFactory(property).getValue()`. Register
  per-kind connectors in `TrackerConnectorRegistry.registerMobjectConnectors`
  and keep the target a `Value<number>` or `Value<Vector>`; the provider owns
  the definitive list shown in the Links panel.
- Vector trackers cannot bind numeric properties; reject those cases with
  explicit errors.
- Vector properties serialise with `kind: "vector"` and component ids/values,
  plus optional `yExpression` on bindings.
  `restoreVectorTracker()` must restore and reserve both component ids.
- Tracker-to-tracker links are expression rules stored globally in
  `TrackerSystem`. A rule targets a parent tracker as a whole vector or one
  `.x`/`.y` channel, and may depend on several trackers. Components are channels,
  never direct link endpoints; target the parent and pass `targetComponent`.
- Expressions use sanitized tracker names plus `.x`/`.y`. Bare vector references
  are resolved per evaluated axis, so `tr1 = tr2 + tr3` is component-wise for a
  vector target. A bare vector in a numeric/single-channel expression is
  rejected. Optional assignment syntax (`tr1 = ...`) is stripped by
  `stripTargetAssignment`.
- The legacy single-source `from` field stays supported as `t`; new rules store
  the resolved `variables` alias → tracker-id map so restore does not depend on
  tracker names. Deleting any involved tracker/component removes the rule.
- `TrackerTo` lives in `TrackerAnimationRegistry`, so tracker targets share the
  mobject timeline, serialization and playback. It interpolates a numeric
  value or both vector components.

### 9. Reactive UI updates after mutations

Panels mutate the engine directly, then call `refresh()` from `useEditor()`.
Engine signals are connected once in `EditorShell` and trigger refresh/logs.
When adding a mutation path, emit the right engine signal or call `refresh()`;
otherwise the panel will show stale data.

Use `log(level, message)` from `useEditor()` for user-visible console output.
During scene restore `suppressEngineLogs` avoids per-object noise; keep that
behaviour.

### 10. Styling conventions

- Use shadcn/ui primitives from `src/components/ui`.
- Use semantic design tokens (`bg-background`, `bg-sidebar`,
  `text-muted-foreground`, `border-border`, `text-primary`, …); avoid raw
  palette classes in editor UI.
- The editor shell is dark and uses the `dark` class + `colorScheme: "dark"`.
- `components.json` is the shadcn config (`base-maia`, `@base-ui/react` under
  the hood). The `.agents/skills/shadcn` skill is available and gitignored.

## Common change recipes

### Add a sidebar panel

1. Create `src/components/editor/XPanel.tsx` using `PanelHeader` and
   `useEditor()`.
2. Add an entry to `views` (id, label, icon, shortcut) in `EditorShell.tsx`.
3. Extend the `EditorView` union and `renderPanel()` switch.
4. If it needs a new shortcut digit, keep `1`–`7` order intuitive.

### Add an editable mobject property

1. Add a typed `Value` to the property interface and constructor defaults.
2. Decide geometry (world units) vs. screen style (px/unitless). Update
   `unitHint()` in `InspectorPanel.tsx`.
3. Render it using the camera space; use `applyStrokeWidth()` for strokes.
4. It will serialise automatically because serialization iterates properties.
5. If it changes units relative to v1, extend `migrateMobjectV1`.
6. To let trackers drive it, add a `TrackerConnectionName`, register it in
   `TrackerConnectorRegistry.registerMobjectConnectors`, and update the README
   connector table. `Value<Range>` needs the `RangeBoundValue` adapter pattern.

### Add a new mobject kind

1. Implement the class in `src/manim/mobject/` extending `Mobject`.
2. Implement `render` and world-space `contains` (use `worldToLocal`).
3. Add the kind to `MobjectName`, `MobjectRegistry`, and the creation palette
   data in `MobjectUI` (icon, label).
4. Ensure the registry constructor signature is `(id, name)` and that ids are
   generated through `MobjectManager` / `IdGenerator`, never hard-coded.
5. Scene restore uses `kind`, so keep the enum value stable.

### Add an animation

1. Add the name to `AnimationName`.
2. Register a factory in `AnimationRegistry.registerBaseAnimations` for mobjects
   or `TrackerAnimationRegistry.registerBaseAnimations` for tracker targets.
3. Ensure its params are serialisable (prefer `Value<T>` inputs).
4. Update `AnimationsPanel` / `TrackersPanel` if it needs custom controls.
5. Existing scene files name the animation; do not rename enum values without a
   migration.
6. Tracker animations serialise `targetType: "tracker"`; keep mobject target
   inference working for older v3 files that omit the field.

## Known traps / current limitations

- **Canvas pointer input is selection-only.** `Scene.initializeInput()` wires
  `pointerdown` for click and modifier-click selection. `InputManager` /
  `SceneEvents` are not wired; do not assume drag, marquee, pan or zoom works.
- **The 3D canvas is also selection-only.** `Scene3D` owns its own
  `pointerdown` handler and `Selection3D`; there is no drag, marquee, pan or
  OrbitControls. Raycast picking ignores hidden, locked and zero-opacity
  objects.
- **3D scenes are flat.** `Mobject3DManager` keeps a single root list in
  insertion order; there is no grouping, reparenting, layers panel or z-order
  API. The Scene panel lists roots only.
- **The 3D editor has no animations, trackers or timeline.** Only Scene,
  Inspector and Camera panels exist, and the bottom panel is Console only.
  Do not wire 2D-only panels into `Editor3DShell`.
- **3D inspector edits need `sync()`.** Mutating a `Value` alone does not update
  the three.js node; `Inspector3DPanel` calls `mobject.sync()` after edits.
- **3D undo/redo is snapshot-based and resets on open/close.** It lives in
  `components/editor3d/scene3dHistory.ts`, excludes `savedAt` and viewport size
  from the signature, and restores selection separately from the scene.
- **No autosave.** Save downloads JSON, Open uses a file input, Close confirms
  only when the scene is non-empty. Undo/redo is snapshot-based and session-only
  (`sceneHistory.ts`), and is reset when a scene is opened or closed.
- **`Scale`, `Rotate`, `Transform` are enum-only.** No factory is registered.
- **Tracker expression rules target the parent tracker.** Choose a whole-vector
  or `.x`/`.y` channel; components are not direct link endpoints. `TrackerTo`
  animations target the parent as well.
- **Tracker expression aliases come from sanitized names.** Spaces and symbols
  become `_`; duplicate names get `_2`, `_3`, … suffixes. The Trackers panel
  lists the usable aliases.
- **Tracker bindings only accept number/vector connectors.** Strings, booleans,
  colors and raw `Range` values are not bindable; expose scalar min/max adapters
  when a range should be animatable.
- **Groups propagate position and opacity.** Child positions are stored
  relative to their parent group, so moving a group moves its subtree and group
  opacity multiplies child opacity. `Group.render()` stays empty because the
  scene applies the transform while traversing children.
- **Group scale is not inherited.** Only position and opacity flow down; child
  stroke widths and font sizes stay in CSS pixels.
- **Z-order is relative to the parent.** Reparenting changes which siblings an
  object is compared against.
- **`pnpm build` warning** about >500 kB chunks is expected.
- **Filename spellings are intentional/legacy:** `mobect.ts`,
  `proprertytypes.ts`, `MobjectTree.ts`, `animationsystem.ts`,
  `mobjectmanager.ts`. Match existing imports rather than renaming casually.
- The repo may contain unrelated uncommitted user changes. Do not revert or
  overwrite files outside the task. Check `git status` before and after.
- `.agents/*` contains gitignored agent skills. Tracked documentation belongs in
  `README.md` and this file, not in `.agents`.

## Quick sanity checklist before finishing

- [ ] `pnpm exec tsc --noEmit` passes.
- [ ] `pnpm build` passes (chunk-size warning is fine).
- [ ] New geometry is in world units; stroke widths/font sizes are CSS pixels.
- [ ] Reparenting keeps child positions stable by converting between parent and
      world space.
- [ ] New colors use `Values.color` and appear as color pickers.
- [ ] Ordering changes go through `MobjectManager` and keep group children synced.
- [ ] New persisted state is added to `SceneDocument` + validation + restore.
- [ ] Vector tracker changes preserve parent/component ids, bindings and both
      axis expressions across save/restore.
- [ ] Tracker expression rules round-trip target channel, expression, variables
      and optional legacy `from`.
- [ ] Tracker-targeted animations round-trip `targetType: "tracker"` and restore
      after trackers exist.
- [ ] Panels call `refresh()` after mutating engine state.
- [ ] `git status` shows only intended changes.
