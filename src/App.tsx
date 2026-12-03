import { useCallback, useEffect, useRef, useState } from "react";
import { AppFooter } from "./components/AppFooter";
import { AppHeader } from "./components/AppHeader";
import { RawViewToggle } from "./components/RawViewToggle";
import { ReaderControls } from "./components/ReaderControls";
import { ReaderView } from "./components/ReaderView";
import { UrlInput } from "./components/UrlInput";
import { useReaderSettings } from "./hooks/useReaderSettings";
import { LINE_WIDTH_MAP } from "./utils/constants";

interface ExtractResult {
  title: string;
  content: string;
  author?: string;
  published?: string;
  excerpt?: string;
  siteName?: string;
  wordCount: number;
  readingTimeMinutes: number;
  finalUrl?: string;
}

/**
 * Top-level Transporter shell composing the the-lal.net sticky header, URL extractor,
 * reader toolbar, scoped reading surface, always-mounted status toast, and footer.
 */
export function App() {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const [settings, updateSettings] = useReaderSettings(showToast);
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>("");

  const handleSubmit = useCallback(async (url: string) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setOriginalUrl(url);

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = (await res.json()) as ExtractResult & { error?: string };

      if (!res.ok) {
        setError(data.error || "Failed to extract article content.");
        return;
      }

      setResult(data);
      if (data.finalUrl) setOriginalUrl(data.finalUrl);
    } catch {
      setError("Failed to connect to the extraction server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Sync typography CSS custom properties whenever reader settings change.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--reader-font-size", `${settings.fontSize}px`);
    root.style.setProperty("--reader-line-height", String(settings.lineHeight));
    root.style.setProperty("--reader-max-width", LINE_WIDTH_MAP[settings.lineWidth]);
  }, [settings.fontSize, settings.lineHeight, settings.lineWidth]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <AppHeader />

      {/* Always-mounted live region for toast feedback (STANDARDS.md §3). */}
      <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 max-w-sm px-4 sm:px-0">
        {toast && (
          <div className="bg-slate-900/95 backdrop-blur border border-cyan-500/40 text-cyan-200 px-4 py-2.5 rounded-xl shadow-2xl text-xs sm:text-sm font-medium">
            {toast}
          </div>
        )}
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-10 space-y-6">
        <UrlInput onSubmit={handleSubmit} loading={loading} error={error} />

        {result && (
          <div className="space-y-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <ReaderControls
                fontSize={settings.fontSize}
                lineHeight={settings.lineHeight}
                lineWidth={settings.lineWidth}
                theme={settings.theme}
                onFontSizeChange={(size) => updateSettings({ fontSize: size })}
                onLineHeightChange={(height) => updateSettings({ lineHeight: height })}
                onLineWidthChange={(width) => updateSettings({ lineWidth: width })}
                onThemeChange={(theme) => updateSettings({ theme })}
              />
              <RawViewToggle
                rawMode={settings.rawMode}
                rawContent={result.content}
                onToggle={(raw) => updateSettings({ rawMode: raw })}
                onNotify={showToast}
              />
            </div>

            {settings.rawMode ? (
              <pre className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 overflow-x-auto text-xs text-slate-300 font-mono leading-relaxed">
                {result.content}
              </pre>
            ) : (
              <ReaderView
                title={result.title}
                content={result.content}
                author={result.author}
                published={result.published}
                siteName={result.siteName}
                wordCount={result.wordCount}
                readingTimeMinutes={result.readingTimeMinutes}
                originalUrl={originalUrl}
                theme={settings.theme}
              />
            )}
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
