// NavRail's landmark's name, unless the page gives it an aria-label: "Main navigation". Its
// toggle's is MenuToggle's. In every language, none of them in Compose, so each is marked
// (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("navRail", {
  en: {
    main: "Main", // not in Compose
  },
  // French
  fr: {
    main: "Principale", // not in Compose
  },
  // German
  de: {
    main: "Hauptnavigation", // not in Compose
  },
  // Spanish
  es: {
    main: "Principal", // not in Compose
  },
  // Italian
  it: {
    main: "Principale", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    main: "Principal", // not in Compose
  },
  // Japanese
  ja: {
    main: "メイン", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    main: "主要", // not in Compose
  },
  // Korean
  ko: {
    main: "메인", // not in Compose
  },
  // Arabic
  ar: {
    main: "الرئيسي", // not in Compose
  },
  // Hebrew
  he: {
    main: "ראשי", // not in Compose
  },
});
