# __tests__

Jest specs for the [components](../README.md) module.

## Contents:
- [./ControlPanelStaleValues.test.tsx](./ControlPanelStaleValues.test.tsx): Renders `RenewStore` against a real leva store (no `LevaPanel` UI) and checks what happens when control paths are re-registered after mount. A new registration (different `onChange`, or a changed value/settings) starts from its own value: a per-selection folder, a path that leaves and comes back, a shrunk or widened slider range, colors, nested folders, new select options, and raw values. The previous `onChange` is never called with the new value. The same spec object keeps a user's edit. Buttons get their new callback. Same-target re-registration (same group and name, so the same `onChange` forwarder) keeps the value: clamped into a shrunk range, or set to the spec's value when a selected option is removed. Cases through a real `AAppState`: re-adding with a constant `initialValue`, the re-register-then-sync pattern, per-object groups with plain keys, and dict folders (which reset). Also pins the known gap: a shared `onChange` counts as the same target.
