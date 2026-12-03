import { useState, useCallback, useId } from "react";
import { InfoTooltip } from "./InfoTooltip";

interface RawViewToggleProps {
  rawMode: boolean;
  rawContent: string;
  onToggle: (raw: boolean) => void;
  onNotify?: (message: string) => void;
}

/**
 * Segmented Clean View / Raw HTML switcher with a one-click Copy HTML action.
 */
export function RawViewToggle({ rawMode, rawContent, onToggle, onNotify }: RawViewToggleProps) {
  const [copied, setCopied] = useState(false);
  const groupLabelId = useId();

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rawContent);
      setCopied(true);
      onNotify?.("Copied sanitized article HTML to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.("Could not access clipboard. Select and copy the HTML manually.");
    }
  }, [rawContent, onNotify]);

  return (
    <div className="flex items-center gap-2 text-xs">
      <span id={groupLabelId} className="sr-only">
        Article display mode
      </span>
      <div
        role="group"
        aria-labelledby={groupLabelId}
        className="inline-flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800"
      >
        <button
          type="button"
          onClick={() => onToggle(false)}
          aria-pressed={!rawMode}
          className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
            !rawMode ? "bg-cyan-600 text-white" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Clean View
        </button>
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-pressed={rawMode}
          className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
            rawMode ? "bg-cyan-600 text-white" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Raw HTML
        </button>
      </div>

      <InfoTooltip text="Switch between the formatted reader view and the sanitized HTML markup extracted by Readability." />

      {rawMode && (
        <button
          type="button"
          onClick={handleCopy}
          title="Copy the sanitized HTML to your clipboard"
          className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white font-medium transition-colors cursor-pointer"
        >
          {copied ? "Copied!" : "Copy HTML"}
        </button>
      )}
    </div>
  );
}
