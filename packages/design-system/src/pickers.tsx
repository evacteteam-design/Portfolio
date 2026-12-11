"use client";

import { TextField, type TextFieldProps } from "./components.js";

export type ColorFieldProps = Omit<TextFieldProps, "type">;

/** Uses the browser's color picker and submits an opaque hexadecimal color. */
export function ColorField({ className = "", ...props }: ColorFieldProps) {
  return <TextField {...props} type="color" className={`av-color-input ${className}`.trim()} />;
}
