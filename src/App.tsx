import { useCallback, useEffect, useState } from "react";
import UrlInput from "./components/UrlInput";
import ReaderView from "./components/ReaderView";
import ReaderControls from "./components/ReaderControls";
import RawViewToggle from "./components/RawViewToggle";
import { useReaderSettings } from "./hooks/useReaderSettings";
import { BRAND } from "./utils/constants";

interface ExtractResult {
  title: string;
  content: string;
  author?: string;
  published?: string;
  wordCount: number;
  readingTimeMinutes: number;
}

export default function App() {
  const [settings, updateSettings] = useReaderSettings();
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>("");

  const handleSubmit = useCallback(
    async (url: string) => {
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

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Failed to extract content");
          return;
        }

        setResult(data);
      } catch {
        setError("Failed to connect to server. Make sure the backend is running.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const applyTheme = useCallback(
    (theme: "light" | "sepia" | "dark") => {
      const root = document.documentElement;
      root.classList.remove("light", "sepia", "dark");

      if (theme === "light") {
        root.classList.add("light");
        root.style.backgroundColor = "#ffffff";
        root.style.color = "#1e293b";
      } else if (theme === "sepia") {
        root.classList.add("sepia");
        root.style.backgroundColor = "#faf6f0";
        root.style.color = "#5c4b3a";
      } else {
        root.classList.add("dark");
        root.style.backgroundColor = "";
        root.style.color = "";
      }

      updateSettings({ theme });
    },
    [updateSettings]
  );

  const applySettings = useCallback(() => {
    document.documentElement.style.setProperty("--reader-font-size", `${settings.fontSize}px`);
    document.documentElement.style.setProperty("--reader-line-height", `${settings.lineHeight}rem`);
  }, [settings.fontSize, settings.lineHeight]);

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme, applyTheme]);

  useEffect(() => {
    applySettings();
  }, [settings.fontSize, settings.lineHeight, applySettings]);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 px-4 py-8 sm:py-12">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-200 tracking-tight">
            {BRAND.name}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{BRAND.description}</p>
        </div>

        <UrlInput onSubmit={handleSubmit} loading={loading} error={error} />

        {result && (
          <div className="w-full max-w-4xl mx-auto mt-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ReaderControls
                fontSize={settings.fontSize}
                lineHeight={settings.lineHeight}
                theme={settings.theme}
                rawMode={settings.rawMode}
                onFontSizeChange={(size) => updateSettings({ fontSize: size })}
                onLineHeightChange={(height) => updateSettings({ lineHeight: height })}
                onThemeChange={applyTheme}
                onRawModeChange={(raw) => updateSettings({ rawMode: raw })}
              />
              <RawViewToggle
                rawMode={settings.rawMode}
                rawContent={result.content}
                onToggle={(raw) => updateSettings({ rawMode: raw })}
              />
            </div>

            {settings.rawMode ? (
              <pre className="bg-slate-900 border border-slate-800 rounded-lg p-4 overflow-x-auto text-xs text-slate-400 font-mono">
                {result.content}
              </pre>
            ) : (
              <ReaderView
                title={result.title}
                content={result.content}
                author={result.author}
                published={result.published}
                wordCount={result.wordCount}
                readingTimeMinutes={result.readingTimeMinutes}
                originalUrl={originalUrl}
              />
            )}
          </div>
        )}
      </main>

      <footer className="px-4 py-4 text-center text-xs text-slate-600">
        {BRAND.name} v{__APP_VERSION__} — Zero tracking, zero ads.
      </footer>
    </div>
  );
}
