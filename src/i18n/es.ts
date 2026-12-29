// Spanish: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "Seleccionar fecha",
    selectedDate: "Fecha seleccionada",
    enterDate: "Introducir fecha", // not in Compose
    selectDates: "Seleccionar fechas",
    enterDates: "Introducir fechas",
    startDate: "Fecha de inicio",
    endDate: "Fecha de finalización",
    date: "Fecha",
    previousMonth: "Cambiar al mes anterior",
    nextMonth: "Cambiar al mes siguiente",
    previousYear: "Cambiar al año anterior", // not in Compose
    nextYear: "Cambiar al año siguiente", // not in Compose
    openCalendar: "Abrir calendario", // not in Compose
    inputMode: "Cambiar al modo de introducción de texto",
    calendarMode: "Cambiar al modo de introducción de calendario",
    cancel: "Cancelar", // not in Compose
    ok: "Aceptar", // not in Compose
    save: "Guardar", // not in Compose
    invalidFormat: "La fecha no coincide con el patrón esperado: {pattern}",
    notAllowed: "Fecha no permitida: {date}",
    invalidRange: "El intervalo de fechas no es válido",
  },
  timePicker: {
    selectTime: "Selecciona la hora",
    hour: "Hora",
    minute: "Minutos",
    selectHour: "Seleccionar hora",
    selectMinutes: "Seleccionar minutos",
    selectPeriod: "Selecciona AM o PM",
    am: "a. m.",
    pm: "p. m.",
    hourOf12: "Hora {value} de 12", // not in Compose
    hourOf24: "Hora {value}", // not in Compose
    minuteOf60: "Minuto {value} de 60", // not in Compose
    cancel: "Cancelar", // not in Compose
    ok: "Aceptar", // not in Compose
    enterTime: "Introduce la hora",
    inputMode: "Cambiar al modo de escritura",
    dialMode: "Cambiar al modo de reloj",
    hourError: "La hora debe estar entre 1 y 12",
    hourError24: "La hora debe estar entre 0 y 23",
    minuteError: "Los minutos deben estar entre 0 y 59",
  },
} satisfies Strings;
