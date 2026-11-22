# controlpanel

Building blocks for the Leva-based GUI control panel every AniGraph app
uses -- the actual stateful home for a panel is [`AAppState`](../appstate/README.md);
this module only provides the pieces
`AAppState` builds itself out of.

## Contents:
- [./__tests__/](./__tests__/README.md): Unit tests for `AControlSpecGroup` --
  registration for every control type, the `onChange` composition rule,
  nesting (both a plain pre-built spec dict and an already-built
  `AControlSpecGroup`), and `findControlPath()` against every
  folder-nesting/suffixing case in the codebase.
- [./GUISpecs.ts](./GUISpecs.ts): `GUISpecs`, a class of `static` pure
  builder functions (`SliderControl`, `ColorControl`, `ButtonControl`,
  `CheckboxControl`, `SelectionControl`) that each take an `onChange`
  callback and return a plain leva-shaped spec object,
  `FilePickerControl(onFile, {accept, multiple, buttonText})` (a spec for
  the custom file-picker input in `FilePickerPlugin.tsx`), plus
  `MakeFolder(name, spec, addFolderNameToKeys, collapsed)` (wraps a spec
  dict in leva's `folder()`, optionally suffixing each child key with
  `_<name>`) and `KeyNameInFolder`. Pure functions -- no registry, no
  notion of "already registered," no panel-refresh side effect.
  `AControlSpecGroup` calls these internally rather than reimplementing
  spec-shape logic.
- [./AControlSpecGroup.ts](./AControlSpecGroup.ts): `AControlSpecGroup`, a
  named, nestable group of control-panel specs -- the thing you build a
  group of controls with, in place of manually calling `GUISpecs`'
  builder functions and merging dicts by hand. `AAppState` owns one root
  `AControlSpecGroup` and every one of its `addXControl`/
  `addControlSpecGroup`/`setGUIControlSpecKey`/`updateControlSpecEntry`
  methods is a thin wrapper around it. Beyond `AAppState`, this is also what
  `ANodeModel.getInstanceControlSpecGroup()`/`static
  getClassControlSpecGroup()` and `AShaderModel`'s equivalents return, so
  a model can expose its own controls polymorphically instead of a scene
  hand-writing an `instanceof` chain over every subclass it knows about
  -- see `ABasicDiffuseShaderModel.getClassControlSpecGroup()` in
  `../rendering/shadermodels/` for a real class-wide one. Each group hands
  leva one stable `onChange` forwarder per control name, which calls the
  latest registered callback. The control panel uses that identity as the
  control's *target*: re-registering a name in the same group keeps its
  current value, and a new group (e.g. a fresh per-object group) starts
  from its own values (see `resetChangedPaths` in
  `../components/ControlPanel.tsx`).
- [./FilePickerPlugin.tsx](./FilePickerPlugin.tsx): `filePicker`, a custom
  leva input (built with `createPlugin` from `leva/plugin`) that shows a
  button opening the browser's file dialog and the last picked file's name.
  Each picked `File` goes to the `onFile` callback in the input's settings;
  the control's value is only the file name (a string). Use it through
  `GUISpecs.FilePickerControl` / `AAppState.addFilePickerControl`. leva's
  built-in `image` input isn't used because it only accepts images and
  replaces the `File` with a blob URL, losing the file name.
- [./index.ts](./index.ts): Barrel export for this module.
