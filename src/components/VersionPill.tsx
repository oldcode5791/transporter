import { BRAND } from "@/utils/constants";

/**
 * Visible version pill required across the-lal.net projects (STANDARDS.md §8a).
 * Rendered in both the sticky header and the footer from build-time `__APP_VERSION__`.
 */
export function VersionPill() {
  return (
    <span
      className="text-[11px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-400 whitespace-nowrap"
      title={`${BRAND.name} Application Version ${__APP_VERSION__}`}
    >
      v{__APP_VERSION__}
    </span>
  );
}
