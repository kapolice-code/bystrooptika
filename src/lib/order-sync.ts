/**
 * Синхронизация заказов во внешние системы (Google Sheets / Telegram / любой webhook).
 *
 * Настройка Google Sheets:
 *   1. Откройте Google-таблицу для заказов.
 *   2. Extensions → Apps Script, вставьте:
 *        function doPost(e) {
 *          const data = JSON.parse(e.postData.contents);
 *          const sheet = SpreadsheetApp.getActiveSheet();
 *          sheet.appendRow([new Date(), data.orderId, data.phone, data.total, JSON.stringify(data)]);
 *          return ContentService.createTextOutput(JSON.stringify({ok:true}));
 *        }
 *   3. Deploy → New deployment → Web app, доступ "Anyone".
 *   4. Скопируйте URL и положите в .env как ORDER_WEBHOOK_URL.
 *
 * Аналогично работает для Telegram-бота (через свой прокси) или n8n/Make.
 */

export type OrderSyncPayload = {
  orderId: string;
  createdAt: string;
  orderType: string;
  phone: string;
  lensId: string;
  lensName: string;
  optionIds: string[];
  frameId?: string | null;
  promoCode?: string | null;
  city?: string | null;
  deliveryProvider?: string | null;
  marketplaceUrl?: string | null;
  total: number;
};

export async function syncOrderToWebhook(payload: OrderSyncPayload): Promise<void> {
  const url = process.env.ORDER_WEBHOOK_URL;
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("[order-sync] webhook failed:", error);
  }
}
