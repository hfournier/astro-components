// German: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "Datum auswählen",
    selectedDate: "Ausgewähltes Datum",
    enterDate: "Datum eingeben", // not in Compose
    selectDates: "Daten auswählen",
    enterDates: "Daten eingeben",
    startDate: "Startdatum",
    endDate: "Enddatum",
    date: "Datum",
    previousMonth: "Zum vorherigen Monat wechseln",
    nextMonth: "Zum nächsten Monat wechseln",
    previousYear: "Zum vorherigen Jahr wechseln", // not in Compose
    nextYear: "Zum nächsten Jahr wechseln", // not in Compose
    openCalendar: "Kalender öffnen", // not in Compose
    inputMode: "In den Texteingabemodus wechseln",
    calendarMode: "In den Kalendereingabemodus wechseln",
    cancel: "Abbrechen", // not in Compose
    ok: "OK", // not in Compose
    save: "Speichern", // not in Compose
    invalidFormat: "Datum entspricht nicht dem erwarteten Format: {pattern}",
    notAllowed: "Unzulässiges Datum: {date}",
    invalidRange: "Angegebener Zeitraum ungültig",
  },
  timePicker: {
    selectTime: "Uhrzeit auswählen",
    hour: "Stunde",
    minute: "Minute",
    selectHour: "Stunde auswählen",
    selectMinutes: "Minuten auswählen",
    selectPeriod: "Vormittags oder nachmittags auswählen",
    am: "AM",
    pm: "Nachmittags",
    hourOf12: "Stunde {value} von 12", // not in Compose
    hourOf24: "Stunde {value}", // not in Compose
    minuteOf60: "Minute {value} von 60", // not in Compose
    cancel: "Abbrechen", // not in Compose
    ok: "OK", // not in Compose
    enterTime: "Uhrzeit eingeben",
    inputMode: "In den Texteingabemodus wechseln",
    dialMode: "In den Uhrmodus wechseln",
    hourError: "Zulässige Werte: 1–12",
    hourError24: "Zulässige Werte: 0–23",
    minuteError: "Zulässige Werte: 0–59",
  },
} satisfies Strings;
