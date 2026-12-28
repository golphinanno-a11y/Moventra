import { z } from "zod";

export const ThemeModeSchema = z.enum(["dark", "light", "high-contrast", "auto"]);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;
