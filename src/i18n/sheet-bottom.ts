// SheetBottom's drag handle's accessible names, as Compose's. In every language, in Compose's
// Material 3 words where Compose has them (its m3c_ strings); those it doesn't are marked
// (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("sheetBottom", {
  en: {
    // While it changes the sheet's height, its state in aria-expanded
    dragHandle: "Drag handle",
    // While it closes a modal sheet with one height
    dismiss: "Dismiss bottom sheet",
  },
  // French
  fr: {
    dragHandle: "Poignée de déplacement",
    dismiss: "Fermer la bottom sheet",
  },
  // German
  de: {
    dragHandle: "Ziehpunkt",
    dismiss: "Ansicht am unteren Rand schließen",
  },
  // Spanish
  es: {
    dragHandle: "Controlador de arrastre",
    dismiss: "Cierra la hoja inferior",
  },
  // Italian
  it: {
    dragHandle: "Punto di trascinamento",
    dismiss: "Chiudi il riquadro inferiore",
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
    dragHandle: "Alça de arrastar",
    dismiss: "Dispensar página inferior",
  },
  // Japanese
  ja: {
    dragHandle: "ドラッグ ハンドル",
    dismiss: "ボトムシートを閉じます",
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    dragHandle: "拖动手柄",
    dismiss: "关闭底栏",
  },
  // Korean
  ko: {
    dragHandle: "드래그 핸들",
    dismiss: "하단 시트 닫기",
  },
  // Arabic
  ar: {
    dragHandle: "مقبض السحب",
    dismiss: "إغلاق البطاقة السفلية",
  },
  // Hebrew
  he: {
    dragHandle: "נקודת אחיזה לגרירה",
    dismiss: "סגירת הגיליון התחתון",
  },
});
