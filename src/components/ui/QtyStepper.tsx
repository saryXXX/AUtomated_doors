import { Minus, Plus } from "lucide-react";
import { t } from "../../i18n";

export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-sm border border-line bg-canvas" role="group" aria-label={t("qty.group", { name: label })}>
      <button type="button" className="grid h-10 w-10 place-items-center disabled:opacity-40" aria-label={t("qty.decrease")} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={99}
        value={value}
        aria-label={t("qty.value")}
        onChange={(e) => onChange(Number(e.target.value))}
        className="tnum h-10 w-11 border-x border-line bg-transparent text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className="grid h-10 w-10 place-items-center disabled:opacity-40" aria-label={t("qty.increase")} disabled={value >= 99} onClick={() => onChange(value + 1)}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
