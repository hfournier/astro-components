// French: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "Sélectionner une date",
    selectedDate: "Date sélectionnée",
    enterDate: "Saisir une date", // not in Compose
    selectDates: "Sélectionner des dates",
    enterDates: "Saisir des dates",
    startDate: "Date de début",
    endDate: "Date de fin",
    date: "Date",
    previousMonth: "Passer au mois précédent",
    nextMonth: "Passer au mois suivant",
    previousYear: "Passer à l'année précédente", // not in Compose
    nextYear: "Passer à l'année suivante", // not in Compose
    openCalendar: "Ouvrir le calendrier", // not in Compose
    inputMode: "Passer au mode de saisie Texte",
    calendarMode: "Passer au mode de saisie Agenda",
    cancel: "Annuler", // not in Compose
    ok: "OK", // not in Compose
    save: "Enregistrer", // not in Compose
    invalidFormat: "La date ne correspond pas au format attendu : {pattern}",
    notAllowed: "Date non autorisée : {date}",
    invalidRange: "Plage de dates non valide",
  },
  timePicker: {
    selectTime: "Sélectionner l'heure",
    hour: "Heure",
    minute: "Minute",
    selectHour: "Sélectionner une heure",
    selectMinutes: "Sélectionner des minutes",
    selectPeriod: "Sélectionner le format AM ou PM",
    am: "AM",
    pm: "PM",
    hourOf12: "Heure {value} sur 12", // not in Compose
    hourOf24: "Heure {value}", // not in Compose
    minuteOf60: "Minute {value} sur 60", // not in Compose
    cancel: "Annuler", // not in Compose
    ok: "OK", // not in Compose
    enterTime: "Saisir l'heure",
    inputMode: "Passer au mode de saisie de texte",
    dialMode: "Passer en mode horloge",
    hourError: "Heure : entre 1 et 12",
    hourError24: "Heure : entre 0 et 23",
    minuteError: "Minute : entre 0 et 59",
  },
} satisfies Strings;
