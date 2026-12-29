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
  timePicker: {
    selectTime: "اختيار الوقت",
    hour: "ساعة",
    minute: "دقيقة",
    selectHour: "اختيار الساعة",
    selectMinutes: "اختيار الدقائق",
    selectPeriod: 'يُرجى اختيار "ص" أو "م".',
    am: "ص",
    pm: "م",
    hourOf12: "الساعة {value} من 12", // not in Compose
    hourOf24: "الساعة {value}", // not in Compose
    minuteOf60: "الدقيقة {value} من 60", // not in Compose
    cancel: "إلغاء", // not in Compose
    ok: "حسنًا", // not in Compose
    enterTime: "إدخال الوقت",
    inputMode: 'التبديل إلى وضع "إدخال النص"',
    dialMode: 'التبديل إلى وضع "الساعة"',
    hourError: "الساعة: بين 1 و12",
    hourError24: "الساعة: بين 0 و23",
    minuteError: "الدقيقة: بين 0 و59",
  },
} satisfies Strings;
