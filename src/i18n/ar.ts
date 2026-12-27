// Arabic: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "اختيار تاريخ",
    selectedDate: "التاريخ المحدَّد",
    enterDate: "إدخال التاريخ", // not in Compose
    selectDates: "اختيار التواريخ",
    enterDates: "إدخال التواريخ",
    startDate: "تاريخ البدء",
    endDate: "تاريخ الانتهاء",
    date: "التاريخ",
    previousMonth: "التغيير إلى الشهر السابق",
    nextMonth: "التغيير إلى الشهر التالي",
    previousYear: "التغيير إلى السنة السابقة", // not in Compose
    nextYear: "التغيير إلى السنة التالية", // not in Compose
    openCalendar: "فتح التقويم", // not in Compose
    inputMode: 'التبديل إلى "وضع إدخال النص"',
    calendarMode: 'التبديل إلى وضع "الإدخال في التقويم"',
    cancel: "إلغاء", // not in Compose
    ok: "حسنًا", // not in Compose
    save: "حفظ", // not in Compose
    invalidFormat: "\u200fلا يتوافق التاريخ مع النمط المتوقَّع: {pattern}",
    notAllowed: "\u200fالتاريخ غير مسموح به: {date}",
    invalidRange: "إدخال نطاق زمني غير صالح",
  },
} satisfies Strings;
