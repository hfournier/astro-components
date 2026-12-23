# The date range picker lists its months, fills them as they scroll near, and returns its range as `start/end`

M3's date range picker (#219) is the modal date picker's full-screen version: a header with a close icon button and Save, the supporting text and both dates as its headline, the weekdays, then a vertical, scrolling list of months, each under its month and year, the days between the range's ends on a band in secondary container and its ends filled in primary. Compose builds it as `DateRangePicker`: a `LazyColumn` of every month in its year range (1900 to 2100 by default), the weekdays above it, and its range picked by `updateDateSelection`: a first day starts it, a later one ends it, an earlier one or any day once both are picked starts it again.

We decided:

1. **`DatePickerRange` is its own component,** composing `BaseOverlay` as `DatePickerModal` does (ADR-0043), and sharing its calendar module, `src/date-picker.ts`: the range's rules (`nextRange`, `rangePartOf`), the months listed and the weeks each takes are pure, and tested there. The two pickers' layouts share nothing beyond the day's circle: one month paged with a menu and buttons, against every month in a list.
2. **Full-screen in a compact window, a dialog from medium up,** in CSS alone, as DialogFullscreen does: M3 shows the range picker full-screen on phones; from medium windows up it's a 360px dialog with 28px corners at elevation 3, as Compose's `DatePickerDialog` holds a `DateRangePicker`, with Cancel and Save at its foot. Each button is rendered in both places and the one that doesn't apply is `display: none`.
3. **Every allowed month is listed, empty until it scrolls near.** Each is its subhead and a block exactly as tall as its weeks (four to six 48px rows), so the list's height, and where each month is in it, never change as months fill; an `IntersectionObserver` fills a month's grid within a screen of the visible list, and moving focus into a month fills it at once. The default 2,412 months cost a subhead and an empty block each until they're used, standing in for Compose's lazy list.
4. **Each month is its own grid, the days one tab stop across all of them.** A grid named by its subhead, `aria-multiselectable`, its range's days `aria-selected`. The keys are the modal picker's, crossing from one month's grid into the next's and scrolling the day into view. The range's ends are named first by what they are, "Start date, …", as Compose's, and a polite status says the whole range in full as it changes, as Compose's headline describes it, the headline itself hidden from screen readers.
5. **The range is the dialog's `returnValue`, written `YYYY-MM-DD/YYYY-MM-DD`,** ISO 8601's form for an interval, so the page splits it at the slash. Save is off until both ends are picked, as in Compose's samples, so a saved range always has both.
6. **The band is each cell's `::before`:** 40px tall, across the whole cell between the ends and across the inner half of each end, so it runs to the grid's sides across weeks and into each end's circle, as Compose's `drawRangeBackground`. Logical insets mirror it right to left.

We left out the mode toggle (the edit icon that switches to the date input), which is #220's.

## Consequences

- Like the modal picker, the list is empty until the script runs: without JavaScript there's nothing to pick.
- A month scrolled to quickly can show its subhead a frame before its days.
- A range is always whole: with only its start picked, Save is off, and the page never receives half a range.
