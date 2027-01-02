export type ThemePreference = "light" | "system" | "dark";
export type ResolvedTheme = "light" | "dark";

export type ApplicationSettings = {
  volume: number;
  themePreference: ThemePreference;
};
