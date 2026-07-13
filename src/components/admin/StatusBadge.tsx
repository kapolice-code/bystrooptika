const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  PENDING_PAYMENT: { label: "Ожидает оплаты", bg: "#fef3c7", color: "#92400e" },
  PENDING_OPERATOR: { label: "Ожидает подтверждения", bg: "#fef9c3", color: "#854d0e" },
  CONFIRMED: { label: "Подтверждён", bg: "#ccfbf1", color: "#115e59" },
  PAID: { label: "Оплачен", bg: "#dbeafe", color: "#1e40af" },
  AWAITING_FRAME: { label: "Ждём оправу", bg: "#e0e7ff", color: "#3730a3" },
  IN_PRODUCTION: { label: "В работе", bg: "#cffafe", color: "#155e75" },
  SHIPPED_BACK: { label: "Отправлен", bg: "#ddd6fe", color: "#5b21b6" },
  COMPLETED: { label: "Завершён", bg: "#d1fae5", color: "#065f46" },
  CANCELLED: { label: "Отменён", bg: "#fee2e2", color: "#991b1b" },
};

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? {
    label: status,
    bg: "#f1f5f9",
    color: "#475569",
  };
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      {meta.label}
    </span>
  );
}
