// Popover's close button's accessible name. In every language, none of them in Compose, so each
// is marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("popover", {
  en: {
    close: "Close", // not in Compose
  },
  // French
  fr: {
    close: "Fermer", // not in Compose
  },
  // German
  de: {
    close: "Schließen", // not in Compose
  },
  // Spanish
  es: {
    close: "Cerrar", // not in Compose
  },
  // Italian
  it: {
    close: "Chiudi", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    close: "Fechar", // not in Compose
  },
  // Japanese
  ja: {
    close: "閉じる", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    close: "关闭", // not in Compose
  },
  // Korean
  ko: {
    close: "닫기", // not in Compose
  },
  // Arabic
  ar: {
    close: "إغلاق", // not in Compose
  },
  // Hebrew
  he: {
    close: "סגירה", // not in Compose
  },
});
