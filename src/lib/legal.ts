import { CONTACTS } from "@/lib/contacts";
import { SITE_NAME } from "@/lib/site-config";

/** Юридические реквизиты оператора — отредактируйте перед публикацией */
export const LEGAL = {
  operatorName: "ООО/ИП [указать наименование]",
  operatorInn: "ИНН [указать]",
  operatorOgrn: "ОГРН/ОГРНИП [указать]",
  privacyEmail: "privacy@bystrooptika.ru",
  address: CONTACTS.addressFull,
  phone: CONTACTS.phoneDisplay,
  siteName: SITE_NAME,
} as const;
