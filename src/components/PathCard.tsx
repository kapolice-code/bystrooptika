import { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type PathCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  accent?: boolean;
};

export function PathCard({
  icon: Icon,
  title,
  description,
  href,
  accent,
}: PathCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex flex-col rounded-2xl border p-6 transition-all hover:shadow-lg hover:-translate-y-0.5",
        accent
          ? "border-brand-200 bg-brand-50 hover:border-brand-300"
          : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <div
        className={cn(
          "mb-4 flex h-12 w-12 items-center justify-center rounded-xl",
          accent
            ? "bg-brand-500 text-white"
            : "bg-slate-100 text-ink group-hover:bg-brand-100 group-hover:text-brand-700",
        )}
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
        {description}
      </p>
      <span
        className={cn(
          "mt-4 text-sm font-medium",
          accent ? "text-brand-700" : "text-brand-600",
        )}
      >
        Выбрать →
      </span>
    </Link>
  );
}
