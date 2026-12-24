import { Link } from "react-router-dom";
import { company } from "../../data/company";
import { t } from "../../i18n";

/** Working mark: two leaves meeting at a seam. Replace with the real logo. */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="4" width="8.4" height="16" fill="var(--color-sage)" />
      <rect x="12.6" y="4" width="8.4" height="16" fill="var(--color-brass)" />
      <rect x="2" y="2.5" width="20" height="1.4" fill="currentColor" />
    </svg>
  );
}

export function Logo({ tone = "ink" }: { tone?: "ink" | "light" }) {
  return (
    <Link
      to="/"
      className={`inline-flex min-h-11 items-center gap-2.5 font-display text-[0.85rem] leading-[1.15] font-bold tracking-[-0.01em] sm:text-[0.98rem] ${tone === "light" ? "text-on-night" : "text-ink"}`}
      aria-label={t("logo.home", { name: company.name })}
    >
      <LogoMark className="h-6 w-6" />
      <span className="max-w-[10.5rem] sm:max-w-none">{company.name}</span>
    </Link>
  );
}
