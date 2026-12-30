// NavDrawer's landmark's name, unless the page gives it an aria-label. In every language, none
// of them in Compose, so each is marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("navDrawer", {
  en: {
    section: "Section", // not in Compose
  },
  // French
  fr: {
    section: "Section", // not in Compose
  },
  // German
  de: {
    section: "Abschnitt", // not in Compose
  },
  // Spanish
  es: {
    section: "Sección", // not in Compose
  },
  // Italian
  it: {
    section: "Sezione", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    section: "Seção", // not in Compose
  },
  // Japanese
  ja: {
    section: "セクション", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    section: "版块", // not in Compose
  },
  // Korean
  ko: {
    section: "섹션", // not in Compose
  },
  // Arabic
  ar: {
    section: "القسم", // not in Compose
  },
  // Hebrew
  he: {
    section: "מקטע", // not in Compose
  },
});
