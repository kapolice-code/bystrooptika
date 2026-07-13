import Link from "next/link";
import { RequiredConsentCheckbox } from "@/components/RequiredConsentCheckbox";

type Props = {
  siteConsentAccepted: boolean;
  orderConsent: boolean;
  onOrderConsentChange: (value: boolean) => void;
  frameTermsAccepted: boolean;
  onFrameTermsChange: (value: boolean) => void;
};

export function OrderLegalCheckboxes({
  siteConsentAccepted,
  orderConsent,
  onOrderConsentChange,
  frameTermsAccepted,
  onFrameTermsChange,
}: Props) {
  return (
    <div className="space-y-3">
      {!siteConsentAccepted && (
        <RequiredConsentCheckbox
          id="order-pdn-consent"
          checked={orderConsent}
          onChange={onOrderConsentChange}
        >
          Я согласен(на) с{" "}
          <Link
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-600 underline underline-offset-2"
          >
            Политикой конфиденциальности
          </Link>{" "}
          и даю согласие на обработку моих персональных данных.
        </RequiredConsentCheckbox>
      )}

      <RequiredConsentCheckbox
        id="order-frame-terms"
        checked={frameTermsAccepted}
        onChange={onFrameTermsChange}
      >
        Я ознакомлен(а) и согласен(на) с{" "}
        <Link
          href="/terms-frame"
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-600 underline underline-offset-2"
        >
          условиями ответственности за сохранность оправы
        </Link>
        .
      </RequiredConsentCheckbox>
    </div>
  );
}
