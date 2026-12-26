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
} satisfies Strings;
