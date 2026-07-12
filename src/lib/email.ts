import nodemailer from "nodemailer";
import { CONTACTS } from "@/lib/contacts";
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
  const transporter = getTransporter();
  if (!transporter) {
    console.error("[contact] SMTP not configured");
    return { ok: false, error: "Почта не настроена на сервере" };
  }

  const to = process.env.CONTACT_EMAIL ?? CONTACTS.supportEmail;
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
