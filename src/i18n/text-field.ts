// BaseTextField's character counter, and with it TextField's and TextFieldChips's. `{limit}` is
// filled in where it's shown. In every language, none of them in Compose, so each is marked
// (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("textField", {
  en: {
    // What screen readers hear before the count: "Character count, 5/20"
    characterCount: "Character count", // not in Compose
    // The validation message and announcement past the limit
    overLimit: "Use {limit} characters or fewer", // not in Compose
  },
  // French
  fr: {
    characterCount: "Nombre de caractères", // not in Compose
    overLimit: "Utilisez {limit} caractères maximum", // not in Compose
  },
  // German
  de: {
    characterCount: "Zeichenanzahl", // not in Compose
    overLimit: "Höchstens {limit} Zeichen verwenden", // not in Compose
  },
  // Spanish
  es: {
    characterCount: "Número de caracteres", // not in Compose
    overLimit: "Usa {limit} caracteres como máximo", // not in Compose
  },
  // Italian
  it: {
    characterCount: "Numero di caratteri", // not in Compose
    overLimit: "Usa al massimo {limit} caratteri", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    characterCount: "Contagem de caracteres", // not in Compose
    overLimit: "Use até {limit} caracteres", // not in Compose
  },
  // Japanese
  ja: {
    characterCount: "文字数", // not in Compose
    overLimit: "{limit} 文字以内で入力してください", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    characterCount: "字符数", // not in Compose
    overLimit: "请输入不超过 {limit} 个字符", // not in Compose
  },
  // Korean
  ko: {
    characterCount: "글자 수", // not in Compose
    overLimit: "{limit}자 이하로 입력하세요", // not in Compose
  },
  // Arabic
  ar: {
    characterCount: "عدد الأحرف", // not in Compose
    overLimit: "يجب ألا يتجاوز عدد الأحرف {limit}", // not in Compose
  },
  // Hebrew
  he: {
    characterCount: "מספר תווים", // not in Compose
    overLimit: "יש להזין עד {limit} תווים", // not in Compose
  },
});
