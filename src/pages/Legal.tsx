import { PageHeader } from "../components/layout/Layout";
import { company } from "../data/company";
import { useTitle } from "../hooks/useTitle";
import { useT } from "../i18n";
import { ONLINE } from "../lib/requests";

export default function Legal() {
  const { t } = useT("legal");
  useTitle(t("title"));
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro", { company: company.name })} />
      <div className="wrap grid gap-6 pb-[var(--section)]">
        <section id="privacy" className="measure grid scroll-mt-28 gap-3">
          <h2 className="text-display-md">{t("privacy.title")}</h2>
          {ONLINE ? (
            <>
              <p className="text-ink-soft">
                {t("privacy.requests", { company: company.name })}
              </p>
              <p className="text-ink-soft">
                {t("privacy.visits", { company: company.name })}
              </p>
              <p className="text-ink-soft">{t("privacy.browser")}</p>
              <p className="text-ink-soft">{t("privacy.rights", { phone: company.phone })}</p>
            </>
          ) : (
            <p className="text-ink-soft">{t("privacy.offline")}</p>
          )}
        </section>
      </div>
    </>
  );
}
