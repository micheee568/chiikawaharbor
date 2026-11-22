/**
 * App-wide settings read by `index.tsx`. This module has no side effects, so `index.tsx` can read it in both the
 * normal build and the gallery build. (Importing `MainApp.tsx` would boot its hard-coded scene, and the app state can
 * only be created once per page.)
 */
export const MainAppConfigs = {
    /**
     * Whether to render the app inside `<React.StrictMode>`. In development, StrictMode runs every effect twice. That
     * breaks leva's `useToggle`: the control panel keeps the height it had at first render, so controls added
     * afterward are clipped. Leave it off unless you are specifically checking for StrictMode problems.
     */
    USE_STRICT_MODE: false
}
