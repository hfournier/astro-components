// The date pickers' words, DatePickerDocked's, DatePickerModal's and DatePickerRange's, in
// every language: Compose's Material 3 words where Compose has them (its m3c_date_picker_
// strings); those it doesn't are marked. `{pattern}` and `{date}` are filled in where they're
// shown (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("datePicker", {
  en: {
    // The modal picker's supporting text and the headline before a date is picked
    selectDate: "Select date",
    selectedDate: "Selected date",
    // The modal date input's supporting text
    enterDate: "Enter date", // not in Compose
    // The range picker's supporting text, in the calendar and the date input
    selectDates: "Select dates",
    enterDates: "Enter dates",
    // The range's ends, in its headline and the date input's fields
    startDate: "Start date",
    endDate: "End date",
    // The date input's and docked picker's field label
    date: "Date",
    // The icon buttons' accessible names and tooltips
    previousMonth: "Change to previous month",
    nextMonth: "Change to next month",
    previousYear: "Change to previous year", // not in Compose
    nextYear: "Change to next year", // not in Compose
    openCalendar: "Open calendar", // not in Compose
    inputMode: "Switch to text input mode",
    calendarMode: "Switch to calendar input mode",
    // The text buttons, Android's own words
    cancel: "Cancel", // not in Compose
    ok: "OK", // not in Compose
    save: "Save", // not in Compose
    // The date input's errors
    invalidFormat: "Date does not match expected pattern: {pattern}",
    notAllowed: "Date not allowed: {date}",
    invalidRange: "Invalid date range input",
  },
  // French
  fr: {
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
  // German
  de: {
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
  // Spanish
  es: {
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
  // Italian
  it: {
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
  // Portuguese (Compose's, Brazil's)
  pt: {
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
  // Japanese
  ja: {
    selectDate: "日付の選択",
    selectedDate: "選択した日付",
    enterDate: "日付の入力", // not in Compose
    selectDates: "日付の選択",
    enterDates: "日付の入力",
    startDate: "開始日",
    endDate: "終了日",
    date: "日付",
    previousMonth: "前月に変更",
    nextMonth: "翌月に変更",
    previousYear: "前年に変更", // not in Compose
    nextYear: "翌年に変更", // not in Compose
    openCalendar: "カレンダーを開く", // not in Compose
    inputMode: "テキスト入力モードに切り替え",
    calendarMode: "カレンダー入力モードに切り替え",
    cancel: "キャンセル", // not in Compose
    ok: "OK", // not in Compose
    save: "保存", // not in Compose
    invalidFormat: "想定パターンと一致しない日付: {pattern}",
    notAllowed: "許可されない日付: {date}",
    invalidRange: "入力された期間は無効です",
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    selectDate: "选择日期",
    selectedDate: "选定的日期",
    enterDate: "输入日期", // not in Compose
    selectDates: "选择日期",
    enterDates: "输入日期",
    startDate: "开始日期",
    endDate: "结束日期",
    date: "日期",
    previousMonth: "转到上个月",
    nextMonth: "转到下个月",
    previousYear: "转到上一年", // not in Compose
    nextYear: "转到下一年", // not in Compose
    openCalendar: "打开日历", // not in Compose
    inputMode: "切换到文字输入模式",
    calendarMode: "切换到日历输入模式",
    cancel: "取消", // not in Compose
    ok: "确定", // not in Compose
    save: "保存", // not in Compose
    invalidFormat: "日期不符合格式要求：{pattern}",
    notAllowed: "日期无效：{date}",
    invalidRange: "输入的日期范围无效",
  },
  // Korean
  // Compose's errors say 데이터 (data) where they mean 날짜 (date), so these say 날짜
  ko: {
    selectDate: "날짜 선택",
    selectedDate: "선택한 날짜",
    enterDate: "날짜 입력", // not in Compose
    selectDates: "날짜 선택",
    enterDates: "날짜 입력",
    startDate: "시작일",
    endDate: "종료일",
    date: "날짜",
    previousMonth: "이전 달로 변경",
    nextMonth: "다음 달로 변경",
    previousYear: "이전 연도로 변경", // not in Compose
    nextYear: "다음 연도로 변경", // not in Compose
    openCalendar: "캘린더 열기", // not in Compose
    inputMode: "텍스트 입력 모드로 전환",
    calendarMode: "캘린더 입력 모드로 전환",
    cancel: "취소", // not in Compose
    ok: "확인", // not in Compose
    save: "저장", // not in Compose
    invalidFormat: "날짜가 예상 패턴과 일치하지 않음: {pattern}",
    notAllowed: "날짜 허용 안 됨: {date}",
    invalidRange: "잘못된 기간 입력",
  },
  // Arabic
  ar: {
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
  // Hebrew
  he: {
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
});
