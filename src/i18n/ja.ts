// Japanese: Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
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
} satisfies Strings;
