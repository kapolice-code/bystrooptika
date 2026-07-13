export type PrescriptionFields = {
  odSph: string;
  odCyl: string;
  odAxis: string;
  odAdd: string;
  osSph: string;
  osCyl: string;
  osAxis: string;
  osAdd: string;
  pd: string;
};

export const emptyPrescriptionFields = (): PrescriptionFields => ({
  odSph: "",
  odCyl: "",
  odAxis: "",
  odAdd: "",
  osSph: "",
  osCyl: "",
  osAxis: "",
  osAdd: "",
  pd: "",
});

export type OcrResult = {
  prescription: Partial<PrescriptionFields>;
  rawText: string;
  provider: "yandex_vision" | "regex" | "none";
  filledFields: string[];
  missingFields: string[];
};
