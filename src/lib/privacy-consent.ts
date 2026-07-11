export const PRIVACY_CONSENT_KEY = "privacy_consent";
export const PRIVACY_CONSENT_TIMESTAMP_KEY = "privacy_consent_timestamp";

export type PrivacyConsentChoice = "accepted" | "rejected";

export const PRIVACY_CONSENT_CHANGED_EVENT = "privacy-consent-changed";
export const OPEN_PRIVACY_CONSENT_EVENT = "privacy-consent-open";

export function getPrivacyConsent(): PrivacyConsentChoice | null {
  if (typeof window === "undefined") return null;
  const choice = localStorage.getItem(PRIVACY_CONSENT_KEY);
  if (choice === "accepted" || choice === "rejected") return choice;
  return null;
}

export function getPrivacyConsentTimestamp(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PRIVACY_CONSENT_TIMESTAMP_KEY);
}

export function setPrivacyConsent(choice: PrivacyConsentChoice): void {
  localStorage.setItem(PRIVACY_CONSENT_KEY, choice);
  localStorage.setItem(PRIVACY_CONSENT_TIMESTAMP_KEY, new Date().toISOString());
  window.dispatchEvent(
    new CustomEvent(PRIVACY_CONSENT_CHANGED_EVENT, { detail: choice }),
  );
}

export function hasPrivacyConsentAccepted(): boolean {
  return getPrivacyConsent() === "accepted";
}

export function openPrivacyConsentSettings(): void {
  window.dispatchEvent(new CustomEvent(OPEN_PRIVACY_CONSENT_EVENT));
}
