// ChipInput's words, before the chip's label in its remove button's name and its edit field's:
// "Remove Lisbon", "Edit Lisbon". In every language, none of them in Compose, so each is marked
// (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("chipInput", {
  en: {
    remove: "Remove", // not in Compose
    edit: "Edit", // not in Compose
  },
  // French
  fr: {
    remove: "Supprimer", // not in Compose
    edit: "Modifier", // not in Compose
  },
  // German
  de: {
    remove: "Entfernen", // not in Compose
    edit: "Bearbeiten", // not in Compose
  },
  // Spanish
  es: {
    remove: "Quitar", // not in Compose
    edit: "Editar", // not in Compose
  },
  // Italian
  it: {
    remove: "Rimuovi", // not in Compose
    edit: "Modifica", // not in Compose
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    remove: "Remover", // not in Compose
    edit: "Editar", // not in Compose
  },
  // Japanese
  ja: {
    remove: "削除", // not in Compose
    edit: "編集", // not in Compose
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    remove: "移除", // not in Compose
    edit: "编辑", // not in Compose
  },
  // Korean
  ko: {
    remove: "삭제", // not in Compose
    edit: "수정", // not in Compose
  },
  // Arabic
  ar: {
    remove: "إزالة", // not in Compose
    edit: "تعديل", // not in Compose
  },
  // Hebrew
  he: {
    remove: "הסרה", // not in Compose
    edit: "עריכה", // not in Compose
  },
});
