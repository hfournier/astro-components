# Two component roles, and a wrapper for every element

> **Updates ADR-0009 point 8**: `role` has two values instead of three.

A component's `role` says whether it's meant to be used directly. ADR-0009 had two values for no: `primitive`, for a building block several components share, and `internal`, for a part of a single one. The difference didn't hold, as BaseListItem and BaseMenuItem were `internal` with four and three owners, and it told nobody anything the imports don't (#360).

BaseWrapper didn't fit either. It was a `primitive`, yet its own rules said to use it directly for elements with no component of their own, such as `<article>`. The wrappers over it aren't in Material 3. They're there so that people pick an element by its meaning, and get the background's colors with it.

We decided:

1. **`role` is `pattern` or `internal`.** A `pattern` is used directly, and an `internal` component only by other components. Every `Base*` component is internal.
2. **Every element BaseWrapper renders has a component**, so nobody needs BaseWrapper on a page. Article and Figure join Aside, Footer, Header, Main and Section.
3. **Surface is the one for a `<div>`.** Some colored areas have no meaning, and a `<div>` is right for them. Without a component for it, people would use a Section for its color, or a `bg-*` class, which leaves links and focus rings in the wrong colors. It's named after Compose's `Surface`, which does the same job. We rejected `Box` and `Div`, which say nothing about when to use them.
4. **Surface's `bgColor` is required, and `transparent` fails the build** (ADR-0021). Without a background it would be a `<div>` with more typing, used for anything.

There's no Nav: BaseWrapper doesn't render `<nav>`, and NavBar, NavRail and NavDrawer each have their own.

## Consequences

- Older ADRs, such as 0023 and 0032, call the shared internal components primitives.
- The `Base*` components are no longer in the README's list or the home page's table. The table's rows still name them where a component needs them, and the registry still installs them.
- `Surface` is close to the `surface` color role in name: `<Surface bgColor="surface">` is valid. `CONTEXT.md` tells them apart.
- Card can render an `<article>` too. Each one's docs say when to use the other.
