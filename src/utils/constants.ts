/**
 * Shared constants, storage keys, reader limits, and the-lal.net brand URLs.
 */

export type ReaderTheme = "dark" | "sepia" | "light";
export type ReaderLineWidth = "narrow" | "medium" | "wide";

export interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  lineWidth: ReaderLineWidth;
  theme: ReaderTheme;
  rawMode: boolean;
}

/** Namespaced, versioned localStorage key per STANDARDS.md §7. */
export const STORAGE_KEY = "the_lal_transporter_reader_settings_v1";

export const DEFAULT_SETTINGS: ReaderSettings = {
  fontSize: 18,
  lineHeight: 1.7,
  lineWidth: "medium",
  theme: "dark",
  rawMode: false,
};

export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 28;
export const MIN_LINE_HEIGHT = 1.4;
export const MAX_LINE_HEIGHT = 2.6;
export const MAX_URL_LENGTH = 2048;

export const LINE_WIDTH_MAP: Record<ReaderLineWidth, string> = {
  narrow: "36rem",
  medium: "46rem",
  wide: "60rem",
};

export const BRAND = {
  name: "Transporter",
  monogram: "TR",
  subtitle: "Distraction-Free Article Reader",
  extendedSubtitle: "Readability Extraction, Custom Typography & Zero Tracking",
  appShowcaseUrl: "https://apps.the-lal.net",
  supportUrl: "https://buymeacoffee.com/curiouslyso",
} as const;
