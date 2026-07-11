import Link from "next/link";
import { LucideIcon } from "lucide-react";

type PathBlockProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
};

export function PathBlock({
  href,
  icon: Icon,
  title,
  description,
  cta,
}: PathBlockProps) {
  return (
    <Link href={href} className="path-block">
      <div className="path-block__icon">
        <Icon size={26} strokeWidth={1.75} />
      </div>
      <h2 className="path-block__title">{title}</h2>
      <p className="path-block__desc">{description}</p>
      <span className="path-block__cta">{cta} →</span>
    </Link>
  );
}
