// Korean: Compose's Material 3 words where Compose has them; those it doesn't are marked. Compose's
// errors say 데이터 (data) where they mean 날짜 (date), so these say 날짜.
import type { Strings } from "./en";

export default {
  datePicker: {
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
  timePicker: {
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
} satisfies Strings;
