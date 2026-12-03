import { useState, useCallback, useRef, useEffect, useId, type FormEvent } from "react";
import { MAX_URL_LENGTH } from "@/utils/constants";
import { InfoTooltip } from "./InfoTooltip";

interface UrlInputProps {
  onSubmit: (url: string) => void;
  loading: boolean;
  error: string | null;
}

/**
 * Prepends https:// when a user pastes a bare domain such as "example.com/post"
 * so standard article URLs do not fail validation.
 */
function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * URL submission card with clipboard paste-and-go, loading indicator, and accessible
 * status/error feedback.
 */
export function UrlInput({ onSubmit, loading, error }: UrlInputProps) {
  const [url, setUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const helpId = useId();

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const normalized = normalizeUrlInput(url);
      if (!normalized) return;
      setUrl(normalized);
      onSubmit(normalized);
    },
    [url, onSubmit]
  );

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      const normalized = normalizeUrlInput(text);
      if (!normalized) return;
      setUrl(normalized);
      onSubmit(normalized);
    } catch {
      // Clipboard access denied — focus the input so the user can paste manually.
      inputRef.current?.focus();
    }
  }, [onSubmit]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <section className="w-full max-w-3xl mx-auto bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center gap-1.5 mb-2">
          <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wide text-slate-300">
            Article URL
          </label>
          <InfoTooltip text="Paste any public article web address. Transporter strips ads, popups, and trackers into a clean reading view." />
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              inputMode="url"
              autoComplete="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/article"
              disabled={loading}
              maxLength={MAX_URL_LENGTH}
              aria-describedby={helpId}
              aria-invalid={Boolean(error)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-400 focus:border-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePaste}
              disabled={loading}
              aria-label="Paste URL from clipboard and extract"
              title="Paste URL from clipboard and extract"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 text-cyan-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <span>Paste</span>
            </button>

            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Extracting…</span>
                </>
              ) : (
                "Extract"
              )}
            </button>
          </div>
        </div>

        <div id={helpId} className="mt-2.5 text-xs text-slate-400" role="status" aria-live="polite">
          {error ? (
            <span className="text-rose-400 font-medium" role="alert">
              {error}
            </span>
          ) : (
            "Press Enter or click Extract to fetch clean article content."
          )}
        </div>
      </form>
    </section>
  );
}
