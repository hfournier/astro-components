// The time picker's words in every language: Compose's Material 3 words where Compose has
// them (its m3c_time_picker_ strings); those it doesn't are marked. `{value}` is filled in
// where it's shown (ADR-0047, ADR-0051).
import { defineTranslations } from "./index";

export default defineTranslations("timePicker", {
  en: {
    // The dial picker's accessible name
    selectTime: "Select Time",
    // The hour and minute fields' names, and the dial's, as it shows hours or minutes
    hour: "Hour",
    minute: "Minute",
    selectHour: "Select hour",
    selectMinutes: "Select minutes",
    // The period selector and its buttons
    selectPeriod: "Select AM or PM",
    am: "AM",
    pm: "PM",
    // Each number on the dial, as M3's Accessibility page names them
    hourOf12: "Hour {value} of 12", // not in Compose
    hourOf24: "Hour {value}", // not in Compose
    minuteOf60: "Minute {value} of 60", // not in Compose
    // The text buttons, Android's own words
    cancel: "Cancel", // not in Compose
    ok: "OK", // not in Compose
    // The input picker's accessible name
    enterTime: "Enter Time",
    // The mode toggle's names, by what it switches to
    inputMode: "Switch to text input mode",
    dialMode: "Switch to clock mode",
    // The input picker's errors
    hourError: "Hour must be 1–12",
    hourError24: "Hour must be 0–23",
    minuteError: "Minute must be 0–59",
  },
  // French
  fr: {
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
  // German
  de: {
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
  // Spanish
  es: {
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
  // Italian
  it: {
    selectTime: "Seleziona l'ora",
    hour: "Ora",
    minute: "Minuto",
    selectHour: "Seleziona l'ora",
    selectMinutes: "Seleziona i minuti",
    selectPeriod: "Seleziona AM o PM",
    am: "AM",
    pm: "PM",
    hourOf12: "Ora {value} di 12", // not in Compose
    hourOf24: "Ora {value}", // not in Compose
    minuteOf60: "Minuto {value} di 60", // not in Compose
    cancel: "Annulla", // not in Compose
    ok: "OK", // not in Compose
    enterTime: "Inserisci l'ora",
    inputMode: "Passa alla modalità di immissione testo",
    dialMode: "Passa alla modalità orologio",
    hourError: "L'ora deve essere 1-12",
    hourError24: "L'ora deve essere 0-23",
    minuteError: "Il minuto deve essere 0-59",
  },
  // Portuguese (Compose's, Brazil's)
  pt: {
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
  // Japanese
  ja: {
    selectTime: "時刻の選択",
    hour: "時間",
    minute: "分",
    selectHour: "時刻を選択",
    selectMinutes: "分を選択",
    selectPeriod: "午前または午後を選択",
    am: "AM",
    pm: "PM",
    hourOf12: "{value} 時（12 時間制）", // not in Compose
    hourOf24: "{value} 時", // not in Compose
    minuteOf60: "{value} 分（60 分中）", // not in Compose
    cancel: "キャンセル", // not in Compose
    ok: "OK", // not in Compose
    enterTime: "時刻の入力",
    inputMode: "テキスト入力モードに切り替える",
    dialMode: "時計モードに切り替える",
    hourError: "時間は 1～12 の範囲で指定してください",
    hourError24: "時間は 0～23 の範囲で指定してください",
    minuteError: "分は 0～59 の範囲で指定してください",
  },
  // Chinese (Simplified, Compose's zh-CN)
  zh: {
    selectTime: "选择时间",
    hour: "小时",
    minute: "分钟",
    selectHour: "选择小时",
    selectMinutes: "选择分钟",
    selectPeriod: "选择上午或下午",
    am: "上午",
    pm: "下午",
    hourOf12: "{value} 点（12 小时制）", // not in Compose
    hourOf24: "{value} 点", // not in Compose
    minuteOf60: "{value} 分（共 60 分）", // not in Compose
    cancel: "取消", // not in Compose
    ok: "确定", // not in Compose
    enterTime: "输入时间",
    inputMode: "切换到文字输入模式",
    dialMode: "切换到时钟模式",
    hourError: "小时值必须介于 1 到 12 间",
    hourError24: "小时值必须介于 0 到 23 间",
    minuteError: "分钟值必须介于 0 到 59 间",
  },
  // Korean
  ko: {
    selectTime: "시간 선택",
    hour: "시간",
    minute: "분",
    selectHour: "시간 선택",
    selectMinutes: "분 선택",
    selectPeriod: "오전 또는 오후를 선택하세요.",
    am: "오전",
    pm: "오후",
    hourOf12: "{value}시(12시간 중)", // not in Compose
    hourOf24: "{value}시", // not in Compose
    minuteOf60: "{value}분(60분 중)", // not in Compose
    cancel: "취소", // not in Compose
    ok: "확인", // not in Compose
    enterTime: "시간 입력",
    inputMode: "텍스트 입력 모드로 전환",
    dialMode: "시계 모드로 전환",
    hourError: "시간은 1~12여야 함",
    hourError24: "시간은 0~23이어야 함",
    minuteError: "분은 0~59여야 함",
  },
  // Arabic
  ar: {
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
  // Hebrew
  he: {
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
});
