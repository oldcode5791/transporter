export const STORAGE_KEY = "transporter_reader_settings_v1";

export const DEFAULT_SETTINGS = {
  fontSize: 18,
  lineHeight: 2,
  theme: "dark" as const,
  rawMode: false,
};

export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 28;
export const MIN_LINE_HEIGHT = 1.4;
export const MAX_LINE_HEIGHT = 3;
export const MAX_URL_LENGTH = 2048;

export const BRAND = {
  name: "Transporter",
  description: "Clean article content, zero tracking.",
};
