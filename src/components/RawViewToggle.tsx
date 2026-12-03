import { useState, useCallback } from "react";

interface RawViewToggleProps {
  rawMode: boolean;
  rawContent: string;
  onToggle: (raw: boolean) => void;
}

export default function RawViewToggle({ rawMode, rawContent, onToggle }: RawViewToggleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rawContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Copy failed — silently ignore
    }
  }, [rawContent]);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onToggle(!rawMode)}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          rawMode
            ? "bg-cyan-600 text-white"
            : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
        }`}
        aria-pressed={rawMode}
      >
        {rawMode ? "Clean View" : "Raw HTML"}
      </button>
      {rawMode && (
        <>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </>
      )}
    </div>
  );
}
