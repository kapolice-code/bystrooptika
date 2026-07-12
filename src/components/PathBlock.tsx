"use client";

import Link from "next/link";
import { useState } from "react";
import {
  HelpCircle,
  Glasses,
  ShoppingBag,
  Package,
  type LucideIcon,
} from "lucide-react";
import { MarketplaceHelpModal } from "./MarketplaceHelpModal";

const ICONS: Record<string, LucideIcon> = {
  glasses: Glasses,
  shoppingBag: ShoppingBag,
  package: Package,
};

type PathBlockProps = {
  href: string;
  icon: keyof typeof ICONS;
  title: string;
  description: string;
  cta: string;
  showHelp?: boolean;
};

export function PathBlock({
  href,
  icon,
  title,
  description,
  cta,
  showHelp,
}: PathBlockProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const Icon = ICONS[icon];

  return (
    <>
      <div className="path-block-wrap">
        <Link href={href} className="path-block">
          <div className="path-block__icon">
            <Icon size={26} strokeWidth={1.75} />
          </div>
          <h2 className="path-block__title">
            {title}
            {showHelp && (
              <button
                type="button"
                className="path-block__help"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setHelpOpen(true);
                }}
                aria-label="Как это работает"
              >
                <HelpCircle size={16} />
              </button>
            )}
          </h2>
          <p className="path-block__desc">{description}</p>
          <div className="path-block__help-area">
            {showHelp && (
              <button
                type="button"
                className="path-block__help-link"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setHelpOpen(true);
                }}
              >
                (?) как это работает
              </button>
            )}
          </div>
          <span className="path-block__cta">{cta} →</span>
        </Link>
      </div>
      {showHelp && (
        <MarketplaceHelpModal
          open={helpOpen}
          onClose={() => setHelpOpen(false)}
        />
      )}
    </>
  );
}
