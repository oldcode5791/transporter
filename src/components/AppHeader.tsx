import { BRAND } from "@/utils/constants";
import { InfoTooltip } from "./InfoTooltip";
import { VersionPill } from "./VersionPill";

/**
 * Sticky top navigation bar matching the the-lal.net fleet shell
 * (cyan monogram badge, VersionPill, emerald Zero Tracking badge, App Showcase link).
 */
export function AppHeader() {
  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-mono font-bold text-xs sm:text-sm shrink-0"
          >
            {BRAND.monogram}
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="whitespace-nowrap">{BRAND.name}</span>
              <VersionPill />
              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Zero Tracking
                <InfoTooltip
                  position="bottom"
                  text="No analytics, tracking pixels, or stored reading history. Reader settings stay strictly inside your browser."
                />
              </span>
            </h1>
            <p className="text-xs text-cyan-300/90 sm:text-slate-300 font-medium leading-tight sm:truncate">
              {BRAND.subtitle}
              <span className="hidden md:inline text-slate-400 font-normal">
                {" "}
                &bull; {BRAND.extendedSubtitle}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <a
            href={BRAND.appShowcaseUrl}
            title="Return to the full the-lal.net browser utility directory"
            className="text-slate-400 hover:text-cyan-400 transition-colors hidden sm:inline whitespace-nowrap"
          >
            &larr; App Showcase
          </a>
        </div>
      </div>
    </header>
  );
}
