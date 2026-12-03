import type { ReaderTheme } from "@/utils/constants";

interface ReaderViewProps {
  title: string;
  content: string;
  author?: string;
  published?: string;
  siteName?: string;
  wordCount: number;
  readingTimeMinutes: number;
  originalUrl?: string;
  theme: ReaderTheme;
}

/**
 * Formats an ISO or RFC date string for display when parseable, falling back to
 * the raw metadata string otherwise.
 */
function formatPublishedDate(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Displays the sanitized article inside a themed reading surface card (Dark, Sepia,
 * or Light) with preserved attribution metadata and a link to the original source.
 */
export function ReaderView({
  title,
  content,
  author,
  published,
  siteName,
  wordCount,
  readingTimeMinutes,
  originalUrl,
  theme,
}: ReaderViewProps) {
  return (
    <section
      data-reader-theme={theme}
      className="reader-surface border rounded-2xl px-5 py-6 sm:px-10 sm:py-10 transition-colors"
    >
      <article className="reader-content" aria-label="Extracted article">
        <header className="mb-8 pb-6 border-b border-[var(--surface-border)]">
          {siteName && (
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--surface-muted)] mb-2">
              {siteName}
            </p>
          )}
          <h1>{title}</h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[var(--surface-muted)] mt-3">
            {author && (
              <span>
                By <span className="font-medium text-[var(--surface-heading)]">{author}</span>
              </span>
            )}
            {published && <time dateTime={published}>{formatPublishedDate(published)}</time>}
            <span>{wordCount.toLocaleString()} words</span>
            <span>{readingTimeMinutes} min read</span>
          </div>

          {originalUrl && (
            <a
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium"
            >
              Read original article
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </a>
          )}
        </header>

        {/* Content is sanitized server-side with DOMPurify before reaching the client. */}
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </article>
    </section>
  );
}
