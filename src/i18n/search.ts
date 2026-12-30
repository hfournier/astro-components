// Search's words. In every language, in Compose's Material 3 words where Compose has them (its
// m3c_ strings); those it doesn't are marked (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("search", {
  en: {
    // The icon buttons' accessible names and tooltips
    back: "Back", // not in Compose
    clear: "Clear", // not in Compose
    // What screen readers hear when suggestions or results appear
    suggestions: "Suggestions below",
  },
  // French
  fr: {
    back: "Retour", // not in Compose
    clear: "Effacer", // not in Compose
    suggestions: "Suggestions ci-dessous",
  },
  // German
  de: {
    back: "Zurück", // not in Compose
    clear: "Löschen", // not in Compose
    suggestions: "Vorschläge unten",
  },
  // Spanish
  es: {
    back: "Atrás", // not in Compose
    clear: "Borrar", // not in Compose
    suggestions: "Sugerencias a continuación",
  },
  // Italian
  it: {
    back: "Indietro", // not in Compose
    clear: "Cancella", // not in Compose
    suggestions: "Suggerimenti sotto",
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    back: "Voltar", // not in Compose
    clear: "Limpar", // not in Compose
    suggestions: "Sugestões abaixo",
  },
  // Japanese
  ja: {
    back: "戻る", // not in Compose
    clear: "クリア", // not in Compose
    suggestions: "検索候補は次のとおりです",
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    back: "返回", // not in Compose
    clear: "清除", // not in Compose
    suggestions: "以下是搜索建议",
  },
  // Korean
  ko: {
    back: "뒤로", // not in Compose
    clear: "지우기", // not in Compose
    suggestions: "아래의 추천 검색어",
  },
  // Arabic
  ar: {
    back: "رجوع", // not in Compose
    clear: "محو", // not in Compose
    suggestions: "إليك الاقتراحات",
  },
  // Hebrew
  he: {
    back: "חזרה", // not in Compose
    clear: "ניקוי", // not in Compose
    suggestions: "הצעות מופיעות למטה",
  },
});
