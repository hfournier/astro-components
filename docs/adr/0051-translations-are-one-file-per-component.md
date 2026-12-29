# Translations are one file per component, not per language

Supersedes decision 1 of ADR-0047. Its other decisions stand.

ADR-0047 put the components' built-in words in one file per language in `src/i18n/` (`fr.ts`), with a section per component, and `stringsFor` gathered the eleven files into one record. Only the date and time pickers took their words from there when #315 set out to move about ten more components to the same files. Each file is one object, and the lookup goes by a tag known only in the browser (`translations[tag]`), so the bundler can't leave out the sections a page doesn't use. The build made one shared chunk, already 22 KB uncompressed with the pickers' two sections, which every component that translates in the browser loads. On a page with only a Snackbar, the browser would download both pickers' words in every language just to get "Close". The files also contradicted the copy-paste model. A component's words were spread over eleven files that every other component's words were in too, and the `Strings` type requires every section, so a page that copied one component had to keep the words of all of them. Each component that has words would also have touched all eleven files.

We decided:

1. **The words are in one file per component in `src/i18n/`,** named after it in kebab case like the rest of `src/` (`snackbar.ts`). Components that share their words share a file: the three date pickers use `date-picker.ts`. A file's default export holds every language's words by language tag, `{ en, fr, de, … }`. English comes first, as the reference: `satisfies Translations<typeof en>` makes each language have each English string, and each listed language have an entry. A component that renders another's parts with words imports that one's file too, as `TextFieldChips` does for `BaseTextField`'s counter.
2. **`src/i18n/index.ts` keeps what the files share:** the list of languages, which gives the `Language` type that `Translations` keys by; `stringsFor(translations, language)`, which picks one file's words for a language tag with ADR-0047's fallback (the tag's own language, its base language, then English); and `textKey`, `labelOf` and `translate`, which now take a key within the component's own words (`"cancel"`, not `"datePicker.cancel"`).
3. **Each component has its own words, even ones another component also uses.** The date and time pickers each have their own "Cancel", and Snackbar, Popover and the sheets each have their own "Close". A file shared for common words would bring back the coupling this decision removes. Compose prefixes its strings by component too (`m3c_date_picker_…`, `m3c_time_picker_…`).

## Consequences

- To copy a component, a page copies its translations file and `src/i18n/index.ts`, and nothing else from `src/i18n/`. A script in the browser carries only its component's words, in every language.
- Adding a component's words adds one file. Adding a language means adding an entry to every file. Its tag goes into `index.ts`'s list, and the type check then names each file that's missing it.
- A translator's language is spread across the files, one entry each, not in one file. Each entry still marks with `// not in Compose` the words Compose doesn't have.
- `fr.ts` and the other language files are gone, and the date and time pickers' sections become `date-picker.ts` and `time-picker.ts`, as part of #315.
