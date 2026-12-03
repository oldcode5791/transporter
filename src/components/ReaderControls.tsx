import { useId } from "react";
import {
  MAX_FONT_SIZE,
  MAX_LINE_HEIGHT,
  MIN_FONT_SIZE,
  MIN_LINE_HEIGHT,
  type ReaderLineWidth,
  type ReaderTheme,
} from "@/utils/constants";
import { InfoTooltip } from "./InfoTooltip";

interface ReaderControlsProps {
  fontSize: number;
  lineHeight: number;
  lineWidth: ReaderLineWidth;
  theme: ReaderTheme;
  onFontSizeChange: (size: number) => void;
  onLineHeightChange: (height: number) => void;
  onLineWidthChange: (width: ReaderLineWidth) => void;
  onThemeChange: (theme: ReaderTheme) => void;
}

const THEME_OPTIONS: { value: ReaderTheme; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "sepia", label: "Sepia" },
  { value: "light", label: "Light" },
];

const WIDTH_OPTIONS: { value: ReaderLineWidth; label: string }[] = [
  { value: "narrow", label: "Narrow" },
  { value: "medium", label: "Medium" },
  { value: "wide", label: "Wide" },
];

/**
 * Typography, line width, and reading surface theme toolbar.
 * Uses data-driven option groups with accessible labels and plain-English InfoTooltips.
 */
export function ReaderControls({
  fontSize,
  lineHeight,
  lineWidth,
  theme,
  onFontSizeChange,
  onLineHeightChange,
  onLineWidthChange,
  onThemeChange,
}: ReaderControlsProps) {
  const fontId = useId();
  const spacingId = useId();
  const widthLabelId = useId();
  const themeLabelId = useId();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 text-xs" role="toolbar" aria-label="Reader settings">
      {/* Font size slider */}
      <div className="flex items-center gap-2">
        <label htmlFor={fontId} className="text-slate-300 font-medium inline-flex items-center gap-1">
          <span>Font</span>
          <InfoTooltip text={`Adjust article text size between ${MIN_FONT_SIZE}px and ${MAX_FONT_SIZE}px.`} />
        </label>
        <input
          id={fontId}
          type="range"
          min={MIN_FONT_SIZE}
          max={MAX_FONT_SIZE}
          step={1}
          value={fontSize}
          onChange={(e) => onFontSizeChange(Number(e.target.value))}
          className="w-20 sm:w-24 accent-cyan-500 cursor-pointer"
        />
        <span className="text-slate-400 w-9 text-right tabular-nums font-mono">{fontSize}px</span>
      </div>

      {/* Unitless line spacing slider */}
      <div className="flex items-center gap-2">
        <label htmlFor={spacingId} className="text-slate-300 font-medium inline-flex items-center gap-1">
          <span>Spacing</span>
          <InfoTooltip text="Adjust vertical line spacing relative to the current font size." />
        </label>
        <input
          id={spacingId}
          type="range"
          min={MIN_LINE_HEIGHT}
          max={MAX_LINE_HEIGHT}
          step={0.1}
          value={lineHeight}
          onChange={(e) => onLineHeightChange(Number(e.target.value))}
          className="w-20 sm:w-24 accent-cyan-500 cursor-pointer"
        />
        <span className="text-slate-400 w-7 text-right tabular-nums font-mono">{lineHeight.toFixed(1)}</span>
      </div>

      {/* Column line width selector */}
      <div className="flex items-center gap-1.5">
        <span id={widthLabelId} className="text-slate-300 font-medium inline-flex items-center gap-1">
          <span>Width</span>
          <InfoTooltip text="Choose how wide the article column stretches across the page." />
        </span>
        <div
          role="group"
          aria-labelledby={widthLabelId}
          className="inline-flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800"
        >
          {WIDTH_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => onLineWidthChange(value)}
              aria-pressed={lineWidth === value}
              className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                lineWidth === value
                  ? "bg-cyan-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scoped reading surface theme selector */}
      <div className="flex items-center gap-1.5">
        <span id={themeLabelId} className="text-slate-300 font-medium inline-flex items-center gap-1">
          <span>Paper</span>
          <InfoTooltip text="Switch the article reading surface between Dark, warm Sepia, and bright Light." />
        </span>
        <div
          role="group"
          aria-labelledby={themeLabelId}
          className="inline-flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800"
        >
          {THEME_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => onThemeChange(value)}
              aria-pressed={theme === value}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                theme === value
                  ? "bg-cyan-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
