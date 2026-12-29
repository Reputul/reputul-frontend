# Reputul design system: the app-wide look

Status: chosen by Rj on 2026-12-16. The dashboard went back to the look the other signed-in pages already use (Reputul/reputul-frontend#61), replacing the "Warm and rounded" restyle from 2026-12-08. This file now describes that look, so new and changed screens match what's already there.

The dashboard (`DashboardPage`, `components/dashboard/DashboardSections.jsx`) is the reference implementation.

## 1. Who it's for, and how it should feel

Reputul's users are owners and techs at roofing, HVAC, plumbing and landscaping companies. They check the app on a phone between jobs and at a laptop in the office. They aren't designers and don't want to learn software.

The app should feel like a clean, trusted business tool: white cards, clear numbers, one obvious purple action, and plain words.

1. **The first screen answers "how am I doing, and who's waiting on me?"** The business name, the few numbers that matter, then the reviews waiting on a reply.
2. **Roomy and clear.** 44px+ tap targets, generous padding, one column on phones.
3. **One brand color.** Purple `#7d2ae8` is the action to take. Green, yellow and red only show status.

## 2. Tokens

Use Tailwind's built-in palette. These are the values in use:

| Use | Classes |
|---|---|
| Page background | `bg-slate-50` |
| Card | `bg-white rounded-xl border border-slate-200 shadow-sm` |
| Hairlines between rows | `border-slate-100` / `divide-slate-100` |
| Headings | `text-slate-900 font-bold` (page `text-2xl`, card title `text-lg`) |
| Body | `text-slate-700` / `text-slate-900`, `text-sm` or `text-base` |
| Labels, metadata | `text-slate-500`; quieter `text-slate-400` |
| Brand purple | `#7d2ae8` (`bg-[#7d2ae8]`, hover `bg-purple-700`); light fill `bg-purple-50` |
| Good | `text-green-600`, dot `bg-green-500` |
| Waiting | dot `bg-orange-500` |
| Bad / alert | `text-red-600`, icon `text-red-500` |
| Stars | `text-yellow-400` filled, `text-slate-200` empty |
| Skeletons, empty bar track | `bg-slate-100` |
| Focus ring | `focus-visible:ring-2 ring-purple-500 ring-offset-2` |

- **Fonts:** Poppins for headings (`h1`–`h6`, set in `src/index.css`), Inter for all other text (Tailwind's default `sans`). Use real heading tags and the font follows; don't set it per element. Code stays `font-mono`, and email previews keep the email's own font. Numbers use `tabular-nums`.
- **Radius:** `rounded-xl` for cards, `rounded-lg` for buttons, inputs and icon chips, `rounded-full` for avatars, dots and progress bars.
- **Shadows:** `shadow-sm` on cards. The primary button gets `shadow-lg shadow-purple-200`. Modals can use `shadow-xl`.
- **Spacing:** page `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8`, `p-6` inside cards, `gap-6` between cards.
- **Breakpoints:** Tailwind defaults. Two stat tiles on phones, three from `lg`; card pairs go side by side from `lg`.

Shared class strings live in `src/components/dashboard/DashboardSections.jsx`: `CARD`, `BTN_PRIMARY`, `BTN_OUTLINE`. Reuse them.

## 3. Layout

- **Page header:**
  - The title in `text-2xl font-bold text-slate-900`. On the dashboard, that's the business name.
  - One line under it in `text-sm text-slate-500`. On the dashboard, a green or orange status dot plus "Last 30 days · synced 13 days ago".
  - Controls on the right: secondary buttons, then the one primary action. They stack under the title on phones.
- **Shell:** the dark sidebar on desktop and the bottom tab bar on phones.

## 4. Components

### Button
| Variant | Style |
|---|---|
| Primary | `bg-[#7d2ae8] hover:bg-purple-700 text-white font-bold rounded-lg shadow-lg shadow-purple-200`, 44px min height, optional 16px icon |
| Secondary | `bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50` |
| Ghost | `text-slate-500 hover:text-slate-900` ("View", "Cancel") |
| Link | `text-[#7d2ae8] hover:text-purple-700 font-bold` ("See all") |

One primary per view. Labels are verbs, sentence case.

### Stat tile
A card with a pastel icon chip (`w-11 h-11 rounded-lg`, e.g. `bg-yellow-50` + `text-yellow-500` star, `bg-green-50` + `text-green-600` trend, `bg-purple-50` + `text-[#7d2ae8]` message), then the label in `text-sm font-medium text-slate-500`, then the number in `text-2xl font-bold text-slate-900`, then one line of change or note. Hide a tile until it has real data.

### Review row
Avatar (`ReviewerAvatar`), the name in bold with yellow stars ("N out of 5 stars" as the text alternative), "Google · 5 days ago" in `text-slate-500`, the text on one truncated line, then "Reply" (secondary button) or "View" (ghost). Rows are separated by `border-slate-100` hairlines inside one card.

### Status
A small solid dot plus a word: green "Replied", orange "Waiting". Never color alone.

### Highlight box
For the one thing to act on inside a card (the check-up's "Top priority"): `rounded-lg bg-purple-50 border border-purple-100 p-4`, with a small uppercase purple label.

### Charts and bars
Bars in purple (`bg-purple-200`, the current month `bg-[#7d2ae8]`); star breakdown bars green, yellow, red. Always print the number beside the bar, and give charts a screen-reader table.

### Forms
Label above (`text-sm font-medium text-gray-700`), input `border border-gray-300 rounded-lg focus:ring-2`, helper or error text below, tied to the field with `aria-describedby`.

### Loading, empty and error states
- **Loading:** skeleton blocks in `bg-slate-100`, not spinners, inside the same cards.
- **Empty:** one headline, one sentence, one action.
- **Error:** an alert icon, a sentence saying what to do, and a "Try again" button, with `role="alert"`.

### Icons
`lucide-react`, 16–20px. Decorative icons get `aria-hidden`; icon-only buttons get `aria-label`.

## 5. Voice and copy

Plain words, contractions, numbers over adjectives, sentence case. No exclamation marks, no "successfully", "seamless" or "leverage". Errors say what happened and what to do ("Couldn't post to Google. Reconnect Google and try again."). Never show raw exception text.

## 6. Do and don't

**Do:** white `rounded-xl` cards with a slate border on `slate-50`; one purple primary button; status as a dot plus a word; yellow stars next to every rating; 44px+ tap targets; one column on phones.

**Don't:** new gradients, glass (`backdrop-blur`, `bg-white/x`), `hover:scale` or lift effects, emoji as UI, ALL-CAPS buttons, blue or green primary buttons, jargon ("engine", "gate", "health score").

## 7. Accessibility checklist

- Text contrast at least 4.5:1. Stars and bars are decorative and always paired with a number or text alternative.
- A visible focus ring on every interactive element.
- Every input has a `<label>`; errors use `aria-describedby` and `role="alert"`.
- Cards are `<section>`s labelled by their heading.
- Modals trap focus, close on Escape and return focus.
- Respect `prefers-reduced-motion`.

## 8. Customer-facing pages

The pages customers see (review link `/r/:token`, unsubscribe `/unsubscribe/:token`) still use the earlier "warm and rounded" tokens (`canvas`, `ink`, `text-2` in `tailwind.config.js`), with the same Poppins and Inter fonts as the app. Keep those tokens until those pages move to this look.
