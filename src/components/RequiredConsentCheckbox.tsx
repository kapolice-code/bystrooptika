import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
};

/** Обязательный чекбокс согласия — переиспользуется в заказе и при входе. */
export function RequiredConsentCheckbox({
  id,
  checked,
  onChange,
  children,
  className,
}: Props) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex items-start gap-2.5 text-sm text-ink cursor-pointer rounded-2xl border border-slate-200 bg-white p-4",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500"
        required
      />
      <span>{children}</span>
    </label>
  );
}
