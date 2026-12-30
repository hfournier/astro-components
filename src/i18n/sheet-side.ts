// SheetSide's icon buttons' accessible names and tooltips. In every language, none of them in
// Compose, so each is marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("sheetSide", {
  en: {
    back: "Back", // not in Compose
    close: "Close", // not in Compose
  },
  // French
  fr: {
    back: "Retour", // not in Compose
    close: "Fermer", // not in Compose
  },
  // German
  de: {
    back: "Zurück", // not in Compose
    close: "Schließen", // not in Compose
  },
  // Spanish
  es: {
    back: "Atrás", // not in Compose
    close: "Cerrar", // not in Compose
  },
  // Italian
  it: {
    back: "Indietro", // not in Compose
    close: "Chiudi", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    back: "Voltar", // not in Compose
    close: "Fechar", // not in Compose
  },
  // Japanese
  ja: {
    back: "戻る", // not in Compose
    close: "閉じる", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    back: "返回", // not in Compose
    close: "关闭", // not in Compose
  },
  // Korean
  ko: {
    back: "뒤로", // not in Compose
    close: "닫기", // not in Compose
  },
  // Arabic
  ar: {
    back: "رجوع", // not in Compose
    close: "إغلاق", // not in Compose
  },
  // Hebrew
  he: {
    back: "חזרה", // not in Compose
    close: "סגירה", // not in Compose
  },
});
