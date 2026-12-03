import InfoTooltip from "./InfoTooltip";

interface ReaderControlsProps {
  fontSize: number;
  lineHeight: number;
  theme: "light" | "sepia" | "dark";
  rawMode: boolean;
  onFontSizeChange: (size: number) => void;
  onLineHeightChange: (height: number) => void;
  onThemeChange: (theme: "light" | "sepia" | "dark") => void;
  onRawModeChange: (raw: boolean) => void;
}

export default function ReaderControls({
  fontSize,
  lineHeight,
  theme,
  rawMode,
  onFontSizeChange,
  onLineHeightChange,
  onThemeChange,
  onRawModeChange,
}: ReaderControlsProps) {
  const themes: { value: "light" | "sepia" | "dark"; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "sepia", label: "Sepia" },
    { value: "dark", label: "Dark" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm" role="toolbar" aria-label="Reader settings">
      <div className="flex items-center gap-2">
        <label htmlFor="font-size-slider" className="text-slate-400 flex items-center gap-1">
          Font
          <InfoTooltip text="Adjust the article font size between 14px and 28px." />
        </label>
        <input
          id="font-size-slider"
          type="range"
          min={14}
          max={28}
          step={1}
          value={fontSize}
          onChange={(e) => onFontSizeChange(Number(e.target.value))}
          className="w-24 accent-cyan-500"
          aria-valuemin={14}
          aria-valuemax={28}
          aria-valuenow={fontSize}
        />
        <span className="text-slate-500 w-8 text-right tabular-nums">{fontSize}px</span>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="line-height-slider" className="text-slate-400 flex items-center gap-1">
          Spacing
          <InfoTooltip text="Adjust line spacing for comfortable reading." />
        </label>
        <input
          id="line-height-slider"
          type="range"
          min={1.4}
          max={3}
          step={0.1}
          value={lineHeight}
          onChange={(e) => onLineHeightChange(Number(e.target.value))}
          className="w-24 accent-cyan-500"
          aria-valuemin={1.4}
          aria-valuemax={3}
          aria-valuenow={lineHeight}
        />
        <span className="text-slate-500 w-10 text-right tabular-nums">{lineHeight.toFixed(1)}</span>
      </div>

      <div className="flex items-center gap-1" role="group" aria-label="Theme">
        {themes.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => onThemeChange(value)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              theme === value
                ? "bg-cyan-600 text-white"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
            }`}
            aria-pressed={theme === value}
          >
            {label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onRawModeChange(!rawMode)}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          rawMode
            ? "bg-cyan-600 text-white"
            : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
        }`}
        aria-pressed={rawMode}
      >
        Raw
      </button>
    </div>
  );
}
