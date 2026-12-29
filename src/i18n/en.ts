// English, the strings every other language's file has: a section for each component, in
// Compose's Material 3 words where Compose has them (its m3c_ strings); those it doesn't are
// marked. `{pattern}` and `{date}` are filled in where they're shown (ADR-0047).
const en = {
  datePicker: {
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
  timePicker: {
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
};

// Every language's file has each of English's strings
export type Strings = {
  [Section in keyof typeof en]: Record<keyof (typeof en)[Section], string>;
};

export default en satisfies Strings;
