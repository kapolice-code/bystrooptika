import { CONTACTS } from "@/lib/contacts";
import { PrivacyFooterLinks } from "@/components/PrivacyFooterLinks";
import { MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">Быстрооптика</p>
          <p className="site-footer__tagline">
            Вставка линз с доставкой по России · СДЭК · Яндекс · Почта России
          </p>
        </div>

        <div className="site-footer__contacts">
          <a href={`tel:${CONTACTS.phone}`} className="site-footer__contact">
            <Phone size={16} strokeWidth={2} />
            <span>{CONTACTS.phoneDisplay}</span>
          </a>
          <p className="site-footer__contact">
            <MapPin size={16} strokeWidth={2} />
            <span>{CONTACTS.addressFull}</span>
          </p>
        </div>
      </div>

      <PrivacyFooterLinks />
      <p className="site-footer__copy">© {new Date().getFullYear()} Быстрооптика</p>
    </footer>
  );
}
