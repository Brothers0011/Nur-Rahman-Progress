---
name: nur-rahman-owner-prefs
description: Read before ANY change to the Nur-Rahman website or its e-learning system (UI, design, sections, menus, dialogs, texts, git/GitHub actions). Holds what the site owner wants and hates, learned from their requests, so they never have to repeat themselves.
---

# Nur-Rahman — what the owner wants

The owner writes in Arabic and wants replies in Arabic. Work happens on their Windows PC in
`E:\Coding\Nur-Rahman\Nur-Rahman` (Vite + React + TS + Tailwind + shadcn/Radix, Supabase).

## Design rules (apply every time)

1. **One template for every screen.** Every section = `PageHeader` (icon box + title + gold underline,
   actions beside it) on the page background, then content directly under it. No giant glass box around
   a whole section, no centred titles, no section with its own private look. Same width (`max-w-6xl`),
   same top spacing, same back button. Reuse `src/components/app/*` (PageHeader, PaperCard, MenuRow,
   StatTile, Segmented, Chip, EmptyState, ListSkeleton, AppDialog) instead of new styles.
2. **Sections are full pages, never popups.** If something is opened from "More" (or any menu) it is a
   section page in `src/app/sections.tsx` + `src/lib/permissions.ts`, like the others. Popups/dialogs only
   for short confirmations or a small edit tied to one item.
3. **No layout shift, everything appears together.** No staggered entrance animations, no `delay:`
   per item, no `y:` slide-ins, no rows that appear only after a fetch and push others down. Show the
   header immediately and a `ListSkeleton` shaped like the content while loading; keep rows that depend
   on data visible from the start. Page transitions: short opacity fade only.
4. **Minimal text.** Design must explain itself. No long hints, descriptions, or paragraphs under titles;
   prefer icons, labels of 1–3 words, counts and badges. Remove a sentence if the screen is clear without it.
5. **Clear UX with least manual work.** Every needed action must exist where expected (e.g. delete
   halaqa in the halaqa ⋮ menu, confirmation before destructive actions). Fewer buttons, more information
   per card. Mobile first: big bottom bar, nothing overflowing the screen.
6. **Theme and features are site-wide.** Dark is default, light theme must look right too (check both).
   The e-learning system must not look separate from the site. No "الموقع"/home exit button in the
   system top bar (owner removed it 2026-12-10).
7. **Glass look for active states.** The selected tab in the bottom bar uses the `.nr-glass-pill`
   frosted-glass capsule (index.css); keep that style for similar highlights.
8. **"My students" = mine first, all visible.** Own halaqas first (★), then every other halaqa below,
   grouped by halaqa (helpers still see only their teacher's halaqas).
9. **RTL correctness.** Menus, switches, chevrons and checkmarks must follow Arabic direction.

## Scope rules

- Do not redesign the home page, radio, e-radio, about, courses or Jumaa public pages unless asked;
  site-wide theme/CSS fixes are fine.
- Yusuf's version (`yo12345678910/Nur-Rahman-Yusuf-Version-`) has priority for system logic; merge its
  features into our design, never duplicate sections, never delete ours without asking.
- Owner removed the "Reports management" section (2026-12-10) — don't bring it back.

## Git / safety

- Default: keep changes LOCAL (commit on the local branch, never push to `Brothers0011/Nur-Rahman`).
- `Brothers0011/Nur-Rahman-Progress` is the public progress repo; push there only when the owner asks.
  Never include `.env` or old history (it held secrets).
- Never run SQL against the real database; migrations stay as proposals.
- Can't log in to the system: verify with a temporary dev preview route, then delete it.

## Before reporting

Run `pnpm exec tsc -p tsconfig.app.json --noEmit --ignoreDeprecations 6.0` (ignore pre-existing errors
in `ui/resizable.tsx` and `pages/JumaaSermons.tsx`), check dark + light and mobile width, then report
in short Arabic with what changed and what couldn't be verified.
