import nodemailer from "nodemailer";
import { SITE_NAME } from "@/lib/site-config";

type ContactEmailPayload = {
  name: string;
  phone?: string;
  email?: string;
  message: string;
};

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  });
}

export async function sendContactQuestion(
  payload: ContactEmailPayload,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const to = process.env.CONTACT_EMAIL;
  if (!to) {
    console.error("[contact] CONTACT_EMAIL not configured");
    return { ok: false, error: "Почта не настроена на сервере" };
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.error("[contact] SMTP not configured");
    return { ok: false, error: "Почта не настроена на сервере" };
  }

  const replyTo = payload.email?.trim() || undefined;
  const contactLine = [payload.phone, payload.email].filter(Boolean).join(" · ");

  const text = [
    `Новый вопрос с сайта ${SITE_NAME}`,
    "",
    `Имя: ${payload.name}`,
    contactLine ? `Контакт: ${contactLine}` : "",
    "",
    payload.message,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await transporter.sendMail({
      from: `"${SITE_NAME}" <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`,
      to,
      replyTo,
      subject: `Вопрос с сайта — ${payload.name}`,
      text,
    });
    return { ok: true };
  } catch (err) {
    console.error("[contact] send failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "Не удалось отправить сообщение" };
  }
}

type OperatorOrderPayload = {
  orderId: string;
  displayOrderNumber?: string | null;
  phone: string;
  customerName?: string | null;
  lensName: string;
  total: number;
  city?: string | null;
  pickupPointAddress?: string | null;
};

/**
 * Уведомляет оператора о новой заявке, требующей звонка (оплата с оператором).
 * Тихо ничего не делает, если SMTP или CONTACT_EMAIL не настроены.
 */
export async function sendOperatorOrderNotification(
  payload: OperatorOrderPayload,
): Promise<void> {
  const to = process.env.CONTACT_EMAIL;
  const transporter = getTransporter();
  if (!to || !transporter) return;

  const orderLabel = payload.displayOrderNumber ?? `#${payload.orderId}`;

  const text = [
    `Новая заявка (связь с оператором) — ${SITE_NAME}`,
    "",
    `Заказ: ${orderLabel}`,
    payload.displayOrderNumber ? `Внутренний ID: ${payload.orderId}` : "",
    payload.customerName ? `Имя: ${payload.customerName}` : "",
    `Телефон: ${payload.phone}`,
    `Линзы: ${payload.lensName}`,
    payload.city ? `Город: ${payload.city}` : "",
    payload.pickupPointAddress ? `Пункт выдачи: ${payload.pickupPointAddress}` : "",
    `Сумма: ${payload.total} ₽`,
    "",
    "Требуется звонок клиенту для подтверждения заказа.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await transporter.sendMail({
      from: `"${SITE_NAME}" <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`,
      to,
      subject: `Новая заявка на подтверждение — ${orderLabel}`,
      text,
    });
  } catch (err) {
    console.error(
      "[operator-order] email failed:",
      err instanceof Error ? err.message : "unknown",
    );
  }
}

export async function sendAdminPasswordResetEmail(opts: {
  to: string;
  resetUrl: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { ok: false, error: "SMTP не настроен на сервере" };
  }

  const text = [
    `Сброс пароля — панель ${SITE_NAME}`,
    "",
    "Перейдите по ссылке, чтобы задать новый пароль (действует 2 часа):",
    opts.resetUrl,
    "",
    "Если вы не запрашивали сброс — проигнорируйте это письмо.",
  ].join("\n");

  try {
    await transporter.sendMail({
      from: `"${SITE_NAME}" <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`,
      to: opts.to,
      subject: `Сброс пароля админки — ${SITE_NAME}`,
      text,
    });
    return { ok: true };
  } catch (err) {
    console.error(
      "[admin-reset] email failed:",
      err instanceof Error ? err.message : "unknown",
    );
    return { ok: false, error: "Не удалось отправить письмо" };
  }
}
