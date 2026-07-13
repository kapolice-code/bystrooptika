/**
 * Абстракция SMS-провайдера для OTP-авторизации.
 *
 * ТЕСТОВЫЙ РЕЖИМ (по умолчанию в dev и при SMS_TEST_MODE="true"):
 *   - реальные SMS НЕ отправляются;
 *   - код выводится в консоль сервера;
 *   - фиксированный код "0000" принимается для любого номера
 *     (см. проверку в /api/auth/otp/verify).
 *
 * Боевой провайдер (SMS.ru / SMSC / Yandex ID и т.п.) пока не подключён —
 * его нужно реализовать в RealSmsProvider перед продом.
 */

export const TEST_OTP_CODE = "0000";

export interface SmsProvider {
  sendCode(phone: string, code: string): Promise<void>;
}

export function isSmsTestMode(): boolean {
  return (
    process.env.SMS_TEST_MODE === "true" ||
    process.env.NODE_ENV !== "production"
  );
}

class TestSmsProvider implements SmsProvider {
  async sendCode(phone: string, code: string): Promise<void> {
    // В тестовом режиме только логируем — реальная отправка не выполняется.
    console.log(`[sms:test] Код для ${phone}: ${code}`);
  }
}

class RealSmsProvider implements SmsProvider {
  async sendCode(_phone: string, _code: string): Promise<void> {
    void _phone;
    void _code;
    throw new Error("Боевой SMS-провайдер не настроен");
  }
}

export function getSmsProvider(): SmsProvider {
  return isSmsTestMode() ? new TestSmsProvider() : new RealSmsProvider();
}

/** Генерирует 4-значный код. В тестовом режиме всегда "0000". */
export function generateOtpCode(): string {
  if (isSmsTestMode()) return TEST_OTP_CODE;
  return String(Math.floor(1000 + Math.random() * 9000));
}
