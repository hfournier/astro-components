# Text inputs highlight selected text in a role token each applies

Text selected in an input showed the browser's highlight, blue in Chromium, rather than M3's (#320). M3's tokens and Specs pages define no text selection colors. Compose's `MaterialTheme` provides `LocalTextSelectionColors` once for the whole theme, a background of primary at 40% (`TextSelectionBackgroundOpacity = 0.4f`) and primary selection handles, and every text field takes it, in every state, error included. The selected text keeps its color.

We decided:

1. **The highlight is a role token, `--theme-color-text-selection`,** defined with the other component color roles in `theme.css` and derived from primary rather than pointing at it, which BaseWrapper leaves as it is on every background, so the color is in one place, as Compose's is, and a later change touches only the token. It mixes in sRGB, as Compose's `copy(alpha)` does.
2. **Each text input applies it with `selection:bg-(--theme-color-text-selection)`, not a theme-wide `::selection` rule.** One rule would cover every input with no class to copy, but it would also restyle text selected anywhere on the page, which Compose's theme doesn't reach (ordinary Compose `Text` isn't selectable without a `SelectionContainer`), and it would leave part of the inputs' look outside the copy-paste components that draw them, where an element's own pseudo-elements go in its classes (ADR-0020 point 1). The inputs are `BaseTextField`'s control, and with it `TextField`, `TextFieldChips` and the date pickers' fields; both of `Search`'s fields; `ChipInput`'s edit field; and the time picker's hour and minute fields. A new text input takes the class too.
3. **No base input component.** What these inputs share is a few classes (a transparent background, no outline, the caret and now the highlight), and M3 has no input part they're all instances of, so a `BaseInput` would be an invented part and one more file each copy needs, short of what made `BaseButton` a primitive (ADR-0023). Revisit if more than this ends up repeated across them, such as states or motion.
4. **The selected text keeps the input's color, as Compose's does:** `::selection` sets no `color`.
5. **The highlight is primary at 30%, not Compose's 40%,** so the selected text meets the contrast WCAG asks of text: 4.5:1, or 3:1 for the time picker's Display Large numbers, which are large text. The highlight lowers contrast most in dark, where it's lighter than the container under light text, and on the time picker's fields, whose text is primary or error. Its contrast, over each input's container in the default theme:

   | Input, text on container | 40%, light | 40%, dark | 30%, light | 30%, dark |
   | --- | --- | --- | --- | --- |
   | Outlined text field, on-surface on surface | 8.5 | 5.3 | 10.1 | 7.0 |
   | Filled text field, on-surface on surface-container-highest | 7.3 | 3.9 | 8.6 | 4.8 |
   | Search, on-surface on surface-container-high | 7.6 | 4.3 | 8.9 | 5.5 |
   | Time picker, focused, primary on surface-container-lowest | 3.4 | 4.2 | 4.1 | 5.6 |
   | Time picker, in error, error on error-container | 2.8 | 2.9 | 3.2 | 3.5 |

   At 40% the dark filled field and Search fall under 4.5:1, and the time picker's error under 3:1. 33% is the most that passes in the default theme, by 0.03 for the dark filled field, so a theme from the generator, with its own primary and surfaces, could fall under it; 30% leaves room. The highlight stays a clear tint, about 1.6:1 against the light filled field's container, where 40%'s is 1.8:1. We kept primary rather than invent a selected text color for the cases 40% misses, as one opacity fixes them all.
6. **A control's label isn't text to select,** as a native app's isn't, Compose's included: `select-none` is on BaseButton (and so `Button`, `ButtonSplit` and `FabMenuItem`), `ButtonGroupConnected`'s options, BaseChip (and so every chip's body), `Fab`, BaseMenuItem (and so every menu item), `NavRailItem`, `NavDrawerItem` and `NavBarItem`, and the time picker's hour and minute fields and the separator between them. A double-click on one, or a drag across it from the text around, selected its label, as the dial's numbers showed when picked. A navigation item is still a link: `select-none` leaves its context menu's copy of the link address, opening it in a new tab, and dragging it as they were. Text inputs are the controls whose text is the reader's to select, and they keep it, `ChipInput`'s edit field included, which sits beside the chip's body, not in it. A new control with a text label takes `select-none` too.

## Consequences

- The highlight is a little lighter than Compose's, and a theme with a primary much further from its surfaces' tone should check its own contrast.
- A reader can't copy a control's label by selecting it, as in a native app; the labels are still in the accessibility tree, and the page's other text is still selectable.
- Browsers draw their own selection handles on touch screens, and CSS can't color them, so the handles aren't primary as Compose's are.
- Text selected outside the inputs, in the page's content, keeps the browser's highlight.
- Chromium's `getComputedStyle(el, "::selection").color` reports the color the input had before focus or the color scheme last changed it, though it paints the current one, so the tests check the selected text's color in Firefox and WebKit only.
