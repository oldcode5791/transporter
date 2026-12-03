import { useState, useCallback, useEffect } from "react";
import { STORAGE_KEY, DEFAULT_SETTINGS } from "@/utils/constants";

interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  theme: "light" | "sepia" | "dark";
  rawMode: boolean;
}

function loadSettings(): ReaderSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ReaderSettings>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    // Corrupted data — fall back to defaults
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or unavailable — silently ignore
  }
}

export type UpdateSettings = (partial: Partial<ReaderSettings>) => void;

export function useReaderSettings(): [ReaderSettings, UpdateSettings] {
  const [settings, setSettings] = useState<ReaderSettings>(loadSettings);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = useCallback((partial: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  return [settings, update];
}
