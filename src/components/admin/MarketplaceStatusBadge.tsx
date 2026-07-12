import { getMarketplaceStatusLabel } from "@/lib/marketplace-orders";

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  awaiting_frame: { bg: "#fef3c7", color: "#b45309" },
  frame_received: { bg: "#dbeafe", color: "#1d4ed8" },
  lenses_installed: { bg: "#e0e7ff", color: "#4338ca" },
  shipped: { bg: "#cffafe", color: "#0e7490" },
  completed: { bg: "#ecfdf5", color: "#059669" },
};

export function MarketplaceStatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? { bg: "#f1f5f9", color: "#64748b" };
  return (
    <span
      className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {getMarketplaceStatusLabel(status)}
    </span>
  );
}
