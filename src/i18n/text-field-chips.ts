// TextFieldChips's own words; its chips' are ChipInput's. `{chip}`, `{position}`, `{count}` and
// `{field}` are filled in where it's heard. In every language, none of them in Compose, so each
// is marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("textFieldChips", {
  en: {
    // What screen readers hear when a chip moves: "Alex, 2 of 3 in To"
    chipPosition: "{chip}, {position} of {count} in {field}", // not in Compose
  },
  // French
  fr: {
    chipPosition: "{chip}, {position} sur {count} dans {field}", // not in Compose
  },
  // German
  de: {
    chipPosition: "{chip}, {position} von {count} in {field}", // not in Compose
  },
  // Spanish
  es: {
    chipPosition: "{chip}, {position} de {count} en {field}", // not in Compose
  },
  // Italian
  it: {
    chipPosition: "{chip}, {position} di {count} in {field}", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    chipPosition: "{chip}, {position} de {count} em {field}", // not in Compose
  },
  // Japanese
  ja: {
    chipPosition: "{chip}、{field}の{count}件中{position}件目", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    chipPosition: "{chip}，{field}中的第 {position} 项，共 {count} 项", // not in Compose
  },
  // Korean
  ko: {
    chipPosition: "{chip}, {field}의 {count}개 중 {position}번째", // not in Compose
  },
  // Arabic
  ar: {
    chipPosition: "{chip}، {position} من {count} في {field}", // not in Compose
  },
  // Hebrew
  he: {
    chipPosition: "{chip}, {position} מתוך {count} בשדה {field}", // not in Compose
  },
});
