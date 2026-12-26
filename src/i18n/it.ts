// Italian: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "Seleziona data",
    selectedDate: "Data selezionata",
    enterDate: "Inserisci data", // not in Compose
    selectDates: "Seleziona date",
    enterDates: "Inserisci date",
    startDate: "Data di inizio",
    endDate: "Data di fine",
    date: "Data",
    previousMonth: "Passa al mese precedente",
    nextMonth: "Passa al mese successivo",
    previousYear: "Passa all'anno precedente", // not in Compose
    nextYear: "Passa all'anno successivo", // not in Compose
    openCalendar: "Apri calendario", // not in Compose
    inputMode: "Passa alla modalità di immissione testo",
    calendarMode: "Passa alla modalità di immissione calendario",
    cancel: "Annulla", // not in Compose
    ok: "OK", // not in Compose
    save: "Salva", // not in Compose
    invalidFormat: "La data non corrisponde al pattern previsto: {pattern}",
    notAllowed: "Data non consentita: {date}",
    invalidRange: "Intervallo di date inserito non valido",
  },
} satisfies Strings;
