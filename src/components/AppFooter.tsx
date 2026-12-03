import { BRAND } from "@/utils/constants";
import { VersionPill } from "./VersionPill";

/**
 * Standard the-lal.net footer displaying the matching VersionPill,
 * App Showcase directory link, and Buy Me a Coffee support link.
 */
export function AppFooter() {
  return (
    <footer className="border-t border-slate-800 py-5 px-4 sm:px-6 text-xs text-slate-400">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-slate-300">{BRAND.name}</span>
          <VersionPill />
          <span>&bull; Zero tracking, zero ads.</span>
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={BRAND.appShowcaseUrl}
            className="text-slate-400 hover:text-cyan-400 transition-colors sm:hidden"
          >
            &larr; App Showcase
          </a>
          <a
            href={BRAND.supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-300 hover:text-amber-200 font-medium transition-colors"
          >
            ☕ Support the dev
          </a>
        </div>
      </div>
    </footer>
  );
}
