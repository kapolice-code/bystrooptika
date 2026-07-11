import { CONTACTS } from "@/lib/contacts";

/** Юридические реквизиты оператора — отредактируйте перед публикацией */
export const LEGAL = {
  operatorName: "ООО/ИП [указать наименование]",
  operatorInn: "ИНН [указать]",
  operatorOgrn: "ОГРН/ОГРНИП [указать]",
  privacyEmail: "privacy@bystrooptika.ru",
  address: CONTACTS.addressFull,
  phone: CONTACTS.phoneDisplay,
  siteName: "Быстрооптика",
} as const;
