# __tests__

Jest specs for the [controlpanel](../README.md) module.

## Contents:
- [./AControlSpecGroup.test.ts](./AControlSpecGroup.test.ts): Tests `AControlSpecGroup`: registering every control type, `addSliderIfMissing` (only adds a slider that isn't there yet), how `onChange` callbacks combine, nesting (a plain spec dict or an already-built group), `mergeControlSpecGroup`, the shapes `getRawSpec`/`getFolderSpec` return, `findControlPath` for every folder-nesting and key-suffixing case, and `addFilePickerControl` (records the file name before calling `onFile` with the real `File`; no `onChange`). Also checks that each `(group, name)` keeps one stable `onChange` forwarder across re-registrations, which calls the latest callback, and that a new group gets a new one. The control panel uses that identity to decide whether a re-registered control keeps its value.
