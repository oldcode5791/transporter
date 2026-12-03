interface ReaderViewProps {
  title: string;
  content: string;
  author?: string;
  published?: string;
  wordCount: number;
  readingTimeMinutes: number;
  originalUrl?: string;
}

export default function ReaderView({
  title,
  content,
  author,
  published,
  wordCount,
  readingTimeMinutes,
  originalUrl,
}: ReaderViewProps) {
  return (
    <article className="reader-content" aria-label="Extracted article">
      <header className="mb-8">
        <h1>{title}</h1>
        {(author || published) && (
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-3">
            {author && (
              <span>
                By <span className="text-slate-400">{author}</span>
              </span>
            )}
            {published && (
              <time dateTime={published}>{published}</time>
            )}
            <span>{wordCount.toLocaleString()} words</span>
            <span>{readingTimeMinutes} min read</span>
          </div>
        )}
        {originalUrl && (
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-4 text-sm text-cyan-500 hover:text-cyan-400 transition-colors"
          >
            Read original
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}
      </header>
      <div
        className="prose prose-slate max-w-none"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </article>
  );
}
