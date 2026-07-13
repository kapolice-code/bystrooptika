import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { formatPrice } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { CatalogImage } from "@/components/CatalogImage";
import { LensPriceLabel } from "@/components/LensPriceLabel";

type Props = {
  item: LensCatalogItemData;
  selected?: boolean;
  onSelect?: () => void;
  href?: string;
};

function CardInner({ item, selected }: { item: LensCatalogItemData; selected?: boolean }) {
  return (
    <>
      <div className="lens-catalog-card__header">{item.title}</div>
      <div className="lens-catalog-card__body">
        <ul className="lens-catalog-card__features">
          {item.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <div className="lens-catalog-card__image">
          <CatalogImage
            src={item.imageUrl}
            alt={item.title}
            width={160}
            height={140}
            variant="lens"
            className="h-full w-full object-contain"
          />
        </div>
      </div>
      <div className="lens-catalog-card__footer">
        {item.badgeUrl ? (
          <Image
            src={item.badgeUrl}
            alt=""
            width={36}
            height={36}
            className="lens-catalog-card__badge"
          />
        ) : (
          <span className="lens-catalog-card__warranty">2 года гарантии</span>
        )}
        <span className="lens-catalog-card__label">
          <LensPriceLabel />
        </span>
        <span className="lens-catalog-card__price">
          {item.priceFrom ? "от " : ""}
          {formatPrice(item.price)}
        </span>
      </div>
      {selected && (
        <span className="lens-catalog-card__check" aria-hidden>
          <Check size={16} />
        </span>
      )}
    </>
  );
}

export function LensCatalogCard({ item, selected, onSelect, href }: Props) {
  const className = cn(
    "lens-catalog-card",
    onSelect && "lens-catalog-card--selectable",
    selected && "lens-catalog-card--selected",
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        <CardInner item={item} />
      </Link>
    );
  }

  if (onSelect) {
    return (
      <button type="button" onClick={onSelect} className={className}>
        <CardInner item={item} selected={selected} />
      </button>
    );
  }

  return (
    <div className={className}>
      <CardInner item={item} />
    </div>
  );
}

export function LensCatalogGrid({
  items,
  selectedId,
  onSelect,
  linkPrefix = "/order?type=own-frame&catalog=",
  selectable = false,
}: {
  items: LensCatalogItemData[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  linkPrefix?: string;
  selectable?: boolean;
}) {
  return (
    <div className="lens-catalog-grid">
      {items.map((item) =>
        selectable && onSelect ? (
          <LensCatalogCard
            key={item.id}
            item={item}
            selected={selectedId === item.id}
            onSelect={() => onSelect(item.id)}
          />
        ) : (
          <LensCatalogCard
            key={item.id}
            item={item}
            href={`${linkPrefix}${item.id}`}
          />
        ),
      )}
    </div>
  );
}
