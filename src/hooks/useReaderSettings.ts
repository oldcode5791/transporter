import { useState, useCallback, useEffect } from "react";
import {
  DEFAULT_SETTINGS,
  MAX_FONT_SIZE,
  MAX_LINE_HEIGHT,
  MIN_FONT_SIZE,
  MIN_LINE_HEIGHT,
  STORAGE_KEY,
  type ReaderLineWidth,
  type ReaderSettings,
  type ReaderTheme,
} from "@/utils/constants";

const VALID_THEMES = new Set<ReaderTheme>(["dark", "sepia", "light"]);
const VALID_WIDTHS = new Set<ReaderLineWidth>(["narrow", "medium", "wide"]);

/**
 * Defensively validates parsed localStorage JSON so corrupted or out-of-range
 * entries fall back to safe defaults (STANDARDS.md §7).
 */
function sanitizeStoredSettings(raw: unknown): ReaderSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
  const candidate = raw as Record<string, unknown>;

  const fontSize =
    typeof candidate.fontSize === "number" &&
    Number.isFinite(candidate.fontSize) &&
    candidate.fontSize >= MIN_FONT_SIZE &&
    candidate.fontSize <= MAX_FONT_SIZE
      ? Math.round(candidate.fontSize)
      : DEFAULT_SETTINGS.fontSize;

  const lineHeight =
    typeof candidate.lineHeight === "number" &&
    Number.isFinite(candidate.lineHeight) &&
    candidate.lineHeight >= MIN_LINE_HEIGHT &&
    candidate.lineHeight <= MAX_LINE_HEIGHT
      ? Number(candidate.lineHeight.toFixed(1))
      : DEFAULT_SETTINGS.lineHeight;

  const lineWidth =
    typeof candidate.lineWidth === "string" && VALID_WIDTHS.has(candidate.lineWidth as ReaderLineWidth)
      ? (candidate.lineWidth as ReaderLineWidth)
      : DEFAULT_SETTINGS.lineWidth;

  const theme =
    typeof candidate.theme === "string" && VALID_THEMES.has(candidate.theme as ReaderTheme)
      ? (candidate.theme as ReaderTheme)
      : DEFAULT_SETTINGS.theme;

  const rawMode =
    typeof candidate.rawMode === "boolean" ? candidate.rawMode : DEFAULT_SETTINGS.rawMode;

  return { fontSize, lineHeight, lineWidth, theme, rawMode };
}

function loadSettings(): ReaderSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_SETTINGS };
    return sanitizeStoredSettings(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export type UpdateSettings = (partial: Partial<ReaderSettings>) => void;

/**
 * Persists reader typography, line width, theme, and raw-view settings in localStorage.
 * Calls `onSaveError` if storage is unavailable or full (STANDARDS.md §7).
 */
export function useReaderSettings(
  onSaveError?: (message: string) => void
): [ReaderSettings, UpdateSettings] {
  const [settings, setSettings] = useState<ReaderSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      onSaveError?.("Could not save reader settings to browser storage.");
    }
  }, [settings, onSaveError]);

  const update = useCallback((partial: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  return [settings, update];
}
