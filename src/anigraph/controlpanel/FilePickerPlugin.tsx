import React, {useRef} from "react";
import {createPlugin, useInputContext, Components, styled} from "leva/plugin";

/**
 * Settings of a file-picker input, after normalization (what the plugin's component reads from
 * `useInputContext().settings`).
 */
export interface FilePickerSettings {
    /** Passed to the `<input>`'s `accept` attribute, e.g. `"image/*"` or `".obj,.ply"`. Default: any file. */
    accept?: string;
    /** Whether several files can be picked at once. `onFile` is called once per file. Default `false`. */
    multiple?: boolean;
    /** Text on the pick button. Default `"Choose file..."`. */
    buttonText?: string;
    /**
     * Called with each picked `File`. Set by {@link GUISpecs.FilePickerControl}. The `File` itself is never stored
     * in leva's store or in app state; only its name is (see {@link AControlSpecGroup.addFilePickerControl}).
     */
    onFile: (file: File) => void;
}

/** What a scene (or {@link GUISpecs.FilePickerControl}) passes to {@link filePicker} in a leva schema. */
export interface FilePickerInput extends Partial<FilePickerSettings> {
    onFile: (file: File) => void;
}

/** The pick button, styled with leva's theme tokens so it matches leva's own buttons. */
const PickButton = styled("button", {
    $reset: "",
    flexShrink: 0,
    height: "$rowHeight",
    padding: "0 $sm",
    borderRadius: "$sm",
    backgroundColor: "$accent2",
    color: "$highlight3",
    fontWeight: "$button",
    cursor: "pointer",
    "&:hover": {backgroundColor: "$accent3"},
    "&:active": {backgroundColor: "$accent1"},
    "&:disabled": {opacity: 0.5, cursor: "default"},
});

/** Shows the last picked file's name, cut off with an ellipsis when it doesn't fit. */
const FileNameText = styled("span", {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: "$highlight2",
});

/** Lays out the button and the file name side by side in the row's value column. */
const PickerContent = styled("div", {
    display: "flex",
    alignItems: "center",
    gap: "$colGap",
    minWidth: 0,
});

/**
 * Turns the scene's input into leva's `{value, settings}`. The value is the last picked file's name, and starts empty.
 * @param input the plugin input built by {@link GUISpecs.FilePickerControl}
 */
function normalize(input: FilePickerInput): {value: string, settings: FilePickerSettings} {
    return {
        value: "",
        settings: {
            accept: input.accept,
            multiple: input.multiple ?? false,
            buttonText: input.buttonText ?? "Choose file...",
            onFile: input.onFile,
        },
    };
}

/**
 * Accepts only strings (file names), the same way leva's own `string` input does. leva calls this on every value
 * written to the store, and expects a throw for a bad value.
 * @param v the value to check
 */
function sanitize(v: any): string {
    if (typeof v !== "string") {
        throw Error("Invalid file-picker value: expected a file name (string)");
    }
    return v;
}

/**
 * The row leva draws for a file-picker input: a label, a button that opens the browser's file dialog, and the last
 * picked file's name (or "none").
 */
function FilePickerComponent() {
    const {label, value, settings, onUpdate, disabled} =
        useInputContext<{settings: FilePickerSettings, value: string}>();
    const inputRef = useRef<HTMLInputElement>(null);

    /**
     * Hands every picked file to `settings.onFile`, then shows the last one's name. Resets the `<input>` so picking
     * the same file again still fires `change`.
     */
    const onFilesPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        for (const file of files) {
            settings.onFile(file);
        }
        if (files.length > 0) {
            onUpdate(files[files.length - 1].name);
        }
        e.target.value = "";
    };

    return (
        <Components.Row input>
            <Components.Label>{label}</Components.Label>
            <PickerContent>
                <PickButton type="button" disabled={disabled} onClick={() => inputRef.current?.click()}>
                    {settings.buttonText}
                </PickButton>
                <input
                    ref={inputRef}
                    type="file"
                    accept={settings.accept}
                    multiple={settings.multiple}
                    disabled={disabled}
                    style={{display: "none"}}
                    onChange={onFilesPicked}
                />
                <FileNameText title={value || undefined}>{value || "none"}</FileNameText>
            </PickerContent>
        </Components.Row>
    );
}

/**
 * A custom leva input for picking files. Use it through {@link GUISpecs.FilePickerControl} (or, from scene code,
 * `AAppState.addFilePickerControl`) rather than directly.
 *
 * `onFile` lives in the input's settings instead of leva's `onChange`: leva calls `onChange` once on mount with the
 * initial value, but `onFile` only runs when the user actually picks a file.
 */
export const filePicker = createPlugin({normalize, sanitize, component: FilePickerComponent});
