// Snackbar's close button's accessible name and tooltip. In every language, in Compose's
// Material 3 words where Compose has them (its m3c_ strings); those it doesn't are marked
// (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("snackbar", {
  en: {
    dismiss: "Dismiss",
  },
  // French
  fr: {
    dismiss: "Fermer",
  },
  // German
  de: {
    dismiss: "Schließen",
  },
  // Spanish
  es: {
    dismiss: "Cerrar",
  },
  // Italian
  it: {
    dismiss: "Chiudi",
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    dismiss: "Dispensar",
  },
  // Japanese
  ja: {
    dismiss: "閉じる",
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    dismiss: "关闭",
  },
  // Korean
  ko: {
    dismiss: "닫기",
  },
  // Arabic
  ar: {
    dismiss: "إغلاق",
  },
  // Hebrew
  he: {
    dismiss: "סגירה",
  },
});
