// Chinese (Simplified, Compose's zh-CN): Compose's Material 3 words where Compose has them; those it doesn't are marked
import type { Strings } from "./en";

export default {
  datePicker: {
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
  timePicker: {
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
} satisfies Strings;
