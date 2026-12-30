// MenuToggle's accessible name and tooltip, and with it NavRail's toggle's. In every language,
// none of them in Compose, so each is marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("menuToggle", {
  en: {
    menu: "Menu", // not in Compose
  },
  // French
  fr: {
    menu: "Menu", // not in Compose
  },
  // German
  de: {
    menu: "Menü", // not in Compose
  },
  // Spanish
  es: {
    menu: "Menú", // not in Compose
  },
  // Italian
  it: {
    menu: "Menu", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    menu: "Menu", // not in Compose
  },
  // Japanese
  ja: {
    menu: "メニュー", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    menu: "菜单", // not in Compose
  },
  // Korean
  ko: {
    menu: "메뉴", // not in Compose
  },
  // Arabic
  ar: {
    menu: "القائمة", // not in Compose
  },
  // Hebrew
  he: {
    menu: "תפריט", // not in Compose
  },
});
