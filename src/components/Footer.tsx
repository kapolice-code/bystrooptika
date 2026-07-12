import { CONTACTS } from "@/lib/contacts";
import { PrivacyFooterLinks } from "@/components/PrivacyFooterLinks";
import { SITE_NAME, FOUNDED_YEAR } from "@/lib/site-config";
import { MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">{SITE_NAME}</p>
          <p className="site-footer__tagline">
            Вставка линз с доставкой по России · СДЭК · Яндекс · Почта России
          </p>
          <p className="site-footer__founded">Работаем с {FOUNDED_YEAR} года</p>
        </div>

        <div className="site-footer__contacts">
          <a href={`tel:${CONTACTS.phone}`} className="site-footer__contact">
            <Phone size={16} strokeWidth={2} />
            <span>{CONTACTS.phoneDisplay}</span>
          </a>
          <a href={`mailto:${CONTACTS.supportEmail}`} className="site-footer__contact">
            <span>{CONTACTS.supportEmail}</span>
          </a>
          <p className="site-footer__contact">
            <MapPin size={16} strokeWidth={2} />
            <span>{CONTACTS.addressFull}</span>
          </p>
        </div>
      </div>

      <PrivacyFooterLinks />
      <p className="site-footer__copy">
        © {new Date().getFullYear()} {SITE_NAME}
      </p>
    </footer>
  );
}
