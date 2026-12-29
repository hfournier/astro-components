// Hebrew: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "בחירת תאריך",
    selectedDate: "התאריך הנבחר",
    enterDate: "הזנת תאריך", // not in Compose
    selectDates: "בחירת תאריכים",
    enterDates: "הזנת תאריכים",
    startDate: "תאריך התחלה",
    endDate: "תאריך סיום",
    date: "תאריך",
    previousMonth: "מעבר לחודש הקודם",
    nextMonth: "מעבר לחודש הבא",
    previousYear: "מעבר לשנה הקודמת", // not in Compose
    nextYear: "מעבר לשנה הבאה", // not in Compose
    openCalendar: "פתיחת היומן", // not in Compose
    inputMode: "מעבר לשיטת קלט של טקסט",
    calendarMode: "מעבר לשיטת קלט של יומן",
    cancel: "ביטול", // not in Compose
    ok: "אישור", // not in Compose
    save: "שמירה", // not in Compose
    invalidFormat: "\u200fהתאריך לא תואם למבנה הצפוי: {pattern}",
    notAllowed: "\u200fתאריך לא מורשה: {date}",
    invalidRange: "קלט טווח תאריכים לא חוקי",
  },
  timePicker: {
    selectTime: "בחירת שעה",
    hour: "שעות",
    minute: "דקות",
    selectHour: "בחירת שעה",
    selectMinutes: "בחירת דקות",
    selectPeriod: "‏צריך לבחור ב-AM או ב-PM",
    am: "AM",
    pm: "PM",
    hourOf12: "שעה {value} מתוך 12", // not in Compose
    hourOf24: "שעה {value}", // not in Compose
    minuteOf60: "דקה {value} מתוך 60", // not in Compose
    cancel: "ביטול", // not in Compose
    ok: "אישור", // not in Compose
    enterTime: "הזנת שעה",
    inputMode: "לעבור לשיטת קלט טקסט", // Compose's, without its question marks
    dialMode: "לעבור למצב שעון", // Compose's, without its question marks
    hourError: "השעה חייבת להיות 1 עד 12",
    hourError24: "השעה חייבת להיות 0 עד 23",
    minuteError: "הדקה חייבת להיות 0 עד 59",
  },
} satisfies Strings;
