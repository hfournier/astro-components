// Portuguese (Compose's, Brazil's): Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
    selectDate: "Selecionar data",
    selectedDate: "Data selecionada",
    enterDate: "Informar data", // not in Compose
    selectDates: "Selecionar datas",
    enterDates: "Informar datas",
    startDate: "Data de início",
    endDate: "Data de término",
    date: "Data",
    previousMonth: "Mudar para o mês anterior",
    nextMonth: "Mudar para o próximo mês",
    previousYear: "Mudar para o ano anterior", // not in Compose
    nextYear: "Mudar para o próximo ano", // not in Compose
    openCalendar: "Abrir calendário", // not in Compose
    inputMode: "Usar o modo de entrada de texto",
    calendarMode: "Usar o modo de entrada na agenda",
    cancel: "Cancelar", // not in Compose
    ok: "OK", // not in Compose
    save: "Salvar", // not in Compose
    invalidFormat: "A data não está no padrão esperado: {pattern}",
    notAllowed: "Data não permitida: {date}",
    invalidRange: "Período inválido",
  },
  timePicker: {
    selectTime: "Selecione o horário",
    hour: "Hora",
    minute: "Minuto",
    selectHour: "Selecione a hora",
    selectMinutes: "Selecione os minutos",
    selectPeriod: "Selecione AM ou PM",
    am: "AM",
    pm: "PM",
    hourOf12: "Hora {value} de 12", // not in Compose
    hourOf24: "Hora {value}", // not in Compose
    minuteOf60: "Minuto {value} de 60", // not in Compose
    cancel: "Cancelar", // not in Compose
    ok: "OK", // not in Compose
    enterTime: "Insira a hora",
    inputMode: "Usar o modo de entrada de texto",
    dialMode: "Mudar para o modo de relógio",
    hourError: "Selecione de 1 a 12h",
    hourError24: "Selecione de 0 a 23h",
    minuteError: "Selecione de 0 a 59min",
  },
} satisfies Strings;
