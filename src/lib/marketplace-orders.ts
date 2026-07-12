export const MARKETPLACE_ORDER_STATUSES = [
  { id: "awaiting_frame", label: "Ожидает оправу" },
  { id: "frame_received", label: "Оправа получена" },
  { id: "lenses_installed", label: "Линзы вставлены" },
  { id: "shipped", label: "Отправлено клиенту" },
  { id: "completed", label: "Завершено" },
] as const;

export const MARKETPLACE_LABELS: Record<string, string> = {
  ozon: "Ozon",
  wildberries: "Wildberries",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Ожидает оплаты",
  paid: "Оплачен",
};

export function getMarketplaceStatusLabel(status: string): string {
  return (
    MARKETPLACE_ORDER_STATUSES.find((s) => s.id === status)?.label ?? status
  );
}
