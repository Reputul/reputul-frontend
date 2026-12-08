# Reputul design system: "Warm and rounded"

Status: chosen by Rj on 2026-12-08, replacing the "Report card" system from 2026-12-04. Applied to the Dashboard (Reputul/reputul-frontend#55). See [Migration](#9-migration) for the rest of the app.

## 1. Who it's for, and how it should feel

Reputul's users are owners and techs at roofing, HVAC, plumbing and landscaping companies. They check the app on a phone between jobs, in a truck, sometimes in bright sun, and sometimes at a laptop in the office at night. They aren't designers and don't want to learn software.

The app should feel friendly and on their side: like a helpful office manager who greets you, tells you how things are going in plain words, and points at the next thing to do. It's warm, rounded and relaxed, but it is still a tool. The numbers are easy to read and nothing is there just to look clever.

Three principles:

1. **The first screen answers "how am I doing, and who's waiting on me?"** Greet the person, show the few numbers that matter, then the reviews waiting on a reply.
2. **Roomy and soft.** Big tap targets, generous padding, rounded cards, few things per screen, one column on phones.
3. **One brand color, and color only on small solid marks.** Purple is the action you should take. Elsewhere, color appears as stars, dots, bars and icons, never as a pale tint behind text of the same color.

## 2. Tokens

### 2.1 Color

Contrast ratios were measured against WCAG 2.1 (AA needs 4.5:1 for text, 3:1 for icons and large text).

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `brand-600` | `#6D28D9` | The primary button, links, focus ring, the current bar in a chart | white text 7.10; on white 7.10 |
| `brand-700` | `#5B21B6` | Primary hover / pressed | white text 8.98 |
| `ink` | `#1F1B2E` | Headings, body text, the selected period pill (white text on ink) | 16.74 on white, 15.35 on canvas |
| `text-2` | `#5B5670` | Descriptions, labels, metadata | 6.98 on white, 6.40 on canvas |
| `text-3` | `#6B6580` | Quieter metadata, counts in headings | 5.53 on white, 5.07 on canvas |
| `canvas` | `#F6F4FB` | Page background (soft purple-gray) | — |
| `surface` | `#FFFFFF` | Cards, tiles, lists, inputs, modals | — |
| `rule` | `#EFECF6` | Hairlines between rows, chart baselines | — |
| `rule-strong` | `#DCD8E6` | Outlined button and input borders, avatar rings | — |
| `track` | `#F3F1F8` | The empty part of a progress or breakdown bar | — |
| `good` | `#047857` | Positive change ("Up 0.1"), "+4", the done check, the Replied dot | 5.48 on white |
| `alert` | `#DC2626` | The alert icon next to low ratings and errors (icon only) | 4.83 on white |
| `star` | `#F59E0B` | Star glyphs only; empty stars are `#E5E1EE` | 2.15 on white: decorative, always next to a number or with a text alternative |
| `bar-soft` | `#DDD3FB` | Past months in "Reviews by month" | decorative, the count is printed above each bar |
| `bar-funnel` | `#8B5CF6` | Request funnel bars | decorative, the count and % are printed beside |
| `rating-high` / `-mid` / `-low` | `#34D399` / `#FBBF24` / `#F87171` | Breakdown bars for 4–5★ / 3★ / 1–2★ | decorative, each row also shows its star number and count |

Rules:
- **No tint-on-tint.** Never put text or an icon on a pale background of the same hue (light red box with dark red text, pastel avatar with darker initials, light purple button with purple text, yellow count pill). It reads as a template give-away. Use white with dark text, a thin `rule-strong` outline, or one solid color with white text.
- Color sits only on small solid marks: stars, status dots, bars, icons, and the one primary button.
- Status is never color alone: a dot or icon always comes with a word or number ("Waiting", "Replied", "2 reviews of 3 stars or less").
- Platform colors (Google, Facebook) appear only inside their logos. Never use them for buttons or backgrounds.
- No gradients of any kind, including buttons, bars and text.

### 2.2 Typography

- **Nunito** 400 / 600 / 700 / 800 for everything, loaded from Google Fonts with `display=swap` (`index.html`). Tailwind family: `font-nunito`.
- Numbers use Nunito 800 with `tabular-nums` (no separate mono font).
- Poppins is still loaded for pages that haven't moved yet; drop it once nothing uses `font-poppins`.

| Use | Size / line height | Weight |
|---|---|---|
| Page greeting (`h1`) | 24 mobile / 30 desktop, tight | 800, letter-spacing -0.01em |
| Section heading (`h2`, card title) | 19 mobile / 21 desktop | 800 |
| Stat number | 36 mobile / 44 desktop, line height 1 | 800 |
| Body, inputs | 16 / 24 | 400 |
| Row text, buttons, labels | 15 | 400 text, 700–800 labels and buttons |
| Metadata, notes | 14 | 400 |
| Table headers, chart labels | 13 | 600–700, sentence case |

Rules: sentence case everywhere, including table headers. No ALL CAPS.

### 2.3 Spacing, radius, elevation

- **Spacing scale (4px base):** 4, 8, 12, 16, 24, 32, 40. Page padding 16px on mobile, 32px from `lg`, 40px top on desktop. 24px between sections, 16px between cards in a row.
- **Content width:** max 1200px, centered.
- **Radius:**
  - 20px for cards and tiles.
  - 18px for the logo square.
  - 12px for chart bar tops.
  - 999px (pill) for buttons, inputs, the period picker, progress bars and status dots.
  - Modals: 20px.
- **Elevation:** cards get one soft shadow, `0 1px 2px rgb(31 27 46 / 0.06)`, and no border. Floating layers (menus, popovers, modals, tooltips) use `0 8px 24px rgb(31 27 46 / 0.12)`. Nothing else gets a shadow.
- **Tap targets:** 44px minimum; the primary button is 48px.

### 2.4 Motion

- 150ms `ease-out` for color, background, border and opacity changes (hover, focus, selected).
- 200ms `ease-out` slide-up for bottom sheets and fade-in for modals.
- Under `prefers-reduced-motion: reduce`, no movement at all.
- Never: `hover:scale-*`, `hover:-translate-*`, bounce, decorative pulse, or glows. Use skeletons for loading, not spinners.

### 2.5 Breakpoints

Tailwind defaults. Below `sm` (640px) review rows stack and buttons go full width; below `lg` (1024px) the stat row shows 2 tiles instead of 3 and two-column card rows become one column.

### 2.6 Tailwind (applied in `tailwind.config.js`)

```js
// theme.extend, alongside the existing `primary` palette
fontFamily: { nunito: ['Nunito', 'ui-sans-serif', 'sans-serif'] },
colors: {
  brand: { 50: '#F5F3FF', 600: '#6D28D9', 700: '#5B21B6' },
  ink: '#1F1B2E',
  'text-2': '#5B5670',
  'text-3': '#6B6580',
  canvas: '#F6F4FB',
  rule: { DEFAULT: '#EFECF6', strong: '#DCD8E6' },
  good: { DEFAULT: '#047857', bg: '#ECFDF5' },   // use `good` on marks and text; don't pair `good-bg` with `good` text
  waiting: { DEFAULT: '#B45309', bg: '#FFFBEB' },
  bad: { DEFAULT: '#B91C1C', bg: '#FEF2F2' },
  star: '#D97706',   // old value; the dashboard uses #F59E0B. Change the token to #F59E0B when stars move to it
},
boxShadow: { float: '0 8px 24px rgb(15 23 42 / 0.12)' },
```

The `*-bg` tints are left over from "Report card". Don't use them behind same-colored text (see 2.1). Remove them once nothing uses them. Not yet tokens: `#F59E0B` (star), `#DC2626` (alert icon), `#F3F1F8` (track), `#DDD3FB`, `#8B5CF6` and the three rating bar colors. The dashboard uses them as arbitrary values (`bg-[#F3F1F8]`); add tokens when a second page needs them.

Shared class strings live in `src/components/dashboard/DashboardSections.jsx`: `CARD`, `BTN_PRIMARY`, `BTN_OUTLINE`. Reuse them, or move them to a shared `ui` module when a second page adopts the style.

## 3. Layout

- **Page header:**
  - A 60px rounded square with the business logo. Use the business's initials when there's no logo.
  - The greeting: "Hi {first name}, here's how {business} is doing".
  - One line in `text-2`: "Last 30 days · synced 4 minutes ago".
  - On the right, controls that wrap below on narrow screens: the period picker, secondary actions (outlined), and the one primary action.
- **Columns:** one main column of cards. Pairs of related cards sit side by side from `lg` (charts, requests and sources). No right rail.
- **Shell (sidebar, bottom tabs on phones):** not restyled yet; see Migration.

## 4. Components

### Button
| Variant | Style | When |
|---|---|---|
| Primary | `brand-600` fill, white text, pill, 48px, 800 weight, optional 18px icon on the left; hover `brand-700` | The one action the page is for ("Ask for a review"). One per view. |
| Outline | White fill, 1.5px `rule-strong` border, `ink` text, pill, 44px; hover border `text-3` | Everything else, including each row's Reply |
| Ghost | No border, `text-2` text, hover `ink` | "View", "Cancel", toolbars |
| Danger | `bad` fill, white text | Confirming a delete, inside a confirm dialog only |

Labels are verbs, 1–3 words. Avoid disabled buttons: keep them enabled and explain on press what's missing.

### Period picker
A white pill with the soft card shadow, holding 7 / 30 / 90 days. The selected option is a solid `ink` pill with white text; the others are `text-2`. Uses `aria-pressed`.

### Stat tile
- **Shape:** a white card, 20px radius, 22px × 24px padding.
- **Text:**
  - The label in 15/700 `text-2`.
  - The number in 44/800 `ink`.
  - Below the number, one line: a change ("Up 0.1 from the previous 30 days" in `good`/`bad` bold) or a note in `text-2` ("You usually reply within 10 hours").
- **Average rating:** add amber stars beside the number.
- **Count:** at most 3 in a row (2 on phones).
- **Never show a vanity zero:** hide the tile until there's data, or show the setup checklist instead.

### Avatar
A 44px circle: the reviewer's photo when there is one (`ReviewerAvatar`); otherwise a white circle with a 1.5px `rule-strong` ring and the initial in 800 `ink`. Never a pastel fill.

### Review row (the core component)
- **Layout:** avatar, then the body, then the action.
- **Line 1:** the reviewer name in 800 `ink`, then amber stars (with "N out of 5 stars" as the text alternative), then "Google · 5 days ago" in `text-2`. On phones, the source and age drop to their own line.
- **Line 2:** the review text in `text-2`, one line, truncated.
- **Action:**
  - Outline "Reply" when unanswered.
  - Ghost "View" once answered, and for reviews that can't get a public reply (added by hand, private feedback).
- **Phones:** the button goes full width under the text.
- **Separation:** rows are separated by `rule` hairlines inside one card.

### Status
A 8px solid dot plus a dark word in 14/700 `text-2`: green dot "Replied", amber (`#F59E0B`) dot "Waiting". No pill background.

### Alert line
For low ratings, failed loads and warnings inside a card: a hairline above it, then a 20px `alert` icon, one sentence in `ink`, and a link or outline button on the right. For a page-level error, put the same row in its own white card. Never a tinted box.

### Charts
- **Reviews by month:**
  - Rounded bars in `bar-soft`; the current month is `brand-600`.
  - The count above each bar, the month labels below, a 2px `rule` baseline.
  - On hover, a dark `ink` tooltip with white text.
  - A screen-reader table alongside.
- **Breakdown and funnel bars:** 12px pills on `track`, with the number and % printed beside each.

### Table
- **Container:** sits inside a card with no extra border.
- **Header row:** 13/700 `text-2`, sentence case.
- **Rows:** `rule` hairlines between rows.
- **Cells:** numbers right-aligned and `tabular-nums`; positive changes ("+4") in bold `good`.
- **Phones:** stacked rows if there are more than 4 columns. Never scroll sideways.

### Form field
- **Order:** the label above (15/700 `ink`), the input, then helper text (14 `text-2`).
- **Input:** 44px, white, 1.5px `rule-strong` border, pill or 12px radius, 16px text.
- **Focus:** a 2px `brand-600` ring with a 2px offset.
- **Errors:** the alert icon and a message saying what to do ("Enter a phone number with area code"), tied to the field with `aria-describedby`.
- **Required fields:** mark them "(required)" in the label.

### Setup checklist
- **Use:** replaces the stat tiles for new accounts.
- **Top of the card:**
  - Heading: "Let's get you set up".
  - "About 10 minutes. 1 of 3 done."
  - A pill progress bar: `brand-600` on `track`.
- **Steps:** a green check (done) or a `rule-strong` circle (to do). Only the current step has a primary button.

### Empty state
- **Headline:** friendly ("You're all caught up", "Let's add your business"), then one sentence.
- **Action:** one primary button, or an outline button if the page already has a primary.
- **Icon (optional):** a 24–32px lucide icon in `good` or `ink`.
- **Never:** emoji, illustrations or mailbox graphics.

### Modal and bottom sheet
- **Desktop:** a modal, max width 560px, white, 20px radius, floating shadow, with a `rgb(31 27 46 / 0.4)` scrim and no blur.
- **Below `lg`:** a bottom sheet with a grab handle and 20px top radius.
- **Reply (ReviewManageModal):**
  - Reviewer, stars, source and age.
  - The review in a quote block with a 3px `rule-strong` left border.
  - A "Your reply" textarea, with "Posts publicly on Google" as helper text.
  - Outline "Use a template" and primary "Post reply".
  - The Facebook 409 "Post as a new reply" fallback appears as an alert line.

### Icons
`lucide-react` only, 18–20px, `strokeWidth={2}`, `currentColor`. Decorative icons get `aria-hidden`; icon-only buttons get `aria-label`. Never inside a pastel square or circle.

## 5. Page recipes

### Dashboard (`/dashboard`): done, Reputul/reputul-frontend#55
1. The header (see Layout).
2. Either the setup checklist, or 3 stat tiles: average rating with stars, new reviews in the period, and the share of reviews you replied to with your typical reply time.
3. "Waiting on you · N": review rows, oldest first, up to 5, plus "N more waiting. Open reviews". When there are none: "You're all caught up" with the date of the last reply.
4. Reviews by month, next to "How people rate you" (the star breakdown plus the low-rating alert line).
5. Review requests (sent → opened → clicked → left a review, "1 in 4 customers you ask leaves a review", your Google review link with Copy), next to "Where reviews come from" (a table).
6. Latest reviews with status, then the live Google rating card.

### Reviews (`/reviews`)
- **Header:** "Reviews", with an outline "Export CSV" button.
- **Filter bar:**
  - A search box.
  - Filters for Waiting / Replied, star rating, and source. The selected filter is a solid `ink` pill with white text, like the period picker.
- **List:** one card of review rows, newest first, with the text clamped to 2 lines.

### Report (today's Insights, `/insights`)
- **Summary card:** a plain-words summary at the top, like the dashboard greeting ("Nice month: 8 new reviews, rating up to 4.0").
- **Charts:**
  - The rating over time.
  - The review count by month.
  - The reply time.
- **Remove:**
  - The Health Score ring.
  - Badges ("Building Reputation").
  - The Wilson/Reputul scores.

### Ask for reviews (`/review-requests`, Campaigns)
- **Primary "Send a request":** name, phone or email, and send; a bottom sheet on phones.
- **Below it:**
  - A "Sent" table: customer, method, status (dot plus word), sent.
  - The follow-up sequence as a numbered list.
  - The review link card with Copy, plus a QR code.
- **Helper text:** "Every request links to all your review sites. Unhappy customers can reach you privately first."

### Customers (`/contacts`)
- **Header:** primary "Add customer"; Import CSV and Export CSV under an outline "More" menu.
- **Body:** a search box, then the table.

### Email templates, Settings, Integrations
Same shell and cards. Connected accounts show a status dot and word: Connected, or "Needs reconnect" with the alert icon.

### Account and billing, Profile
- **Billing:** plan name, price, renewal date and usage bars (`brand-600` on `track`) in white cards.
- **Profile:** plain form sections (Your details, Password, Delete account).
- **Remove:** the navy gradient backgrounds, glass cards and glowing avatar.

## 6. Voice and copy

Talk like a friendly, straight-shooting office manager: warm greeting, plain words, contractions, numbers over adjectives, sentence case. Encouraging is fine ("Nice work", "Want to knock them out?"); hype isn't. No exclamation marks, and no "successfully", "seamless", "unlock" or "leverage".

| Now | Use |
|---|---|
| Dashboard | Hi Rj, here's how Torres Roofing is doing |
| Reputation engine active | Last 30 days · synced 4 minutes ago |
| Waiting 2h | Google · 2 hours ago |
| Rating breakdown | How people rate you |
| Health Score 19/100 · Poor | 3 reviews are waiting on a reply |
| Engagement Rate 0% | (hide until there's data) |
| Completion rate 24% | 1 in 4 customers you ask leaves a review |
| Manage | Reply (unanswered) / View (answered) |
| Reply sent successfully! | Reply posted on Google |

Errors say what happened and what to do: "Couldn't post to Google. Reconnect Google and try again." Never show raw exception text.

## 7. Do and don't

**Do**
- White rounded cards (20px) with a soft shadow on the `canvas`.
- Pill buttons: one purple primary per view, outline for the rest.
- Greet the person and summarize in plain words before the numbers.
- Amber stars next to every rating, with a text alternative.
- Color on small solid marks only: stars, dots, bars, icons.
- Reviewer photos, or white outlined initials.
- Hide a stat until it has real data.
- 44px+ tap targets, one column on phones.

**Don't**
- Pale tint behind same-colored text or icons (pastel avatars, pink alert boxes, light purple buttons, colored count pills).
- Gradients of any kind, glass (`backdrop-blur`, `bg-white/x`), glows.
- Borders and shadows together on cards; big shadows (`shadow-lg`+) on in-flow content.
- `hover:scale-*`, `hover:-translate-*`, decorative animation.
- Emoji as UI (✅ ⭐ 💬 🎉 🚀 🏆).
- More than one brand color: no blue primaries, green "send" buttons or pink.
- ALL-CAPS text, Title Case labels, jargon ("engine", "gate", "health score").
- Gamified badges and competing scores.

## 8. Accessibility checklist

- Text contrast is at least 4.5:1 (see 2.1). Stars and pastel bars are decorative and always paired with a number or text alternative.
- The visible focus ring (2px `brand-600`, 2px offset) is on every interactive element.
- Every input has a `<label>`. Errors are tied to fields with `aria-describedby` and announced with `role="alert"`.
- Cards are `<section>`s labelled by their heading; charts have a screen-reader table.
- Modals and sheets trap focus, close on Escape, and return focus to the button that opened them.
- Star ratings have text alternatives ("4 out of 5 stars").
- Respect `prefers-reduced-motion`.

## 9. Migration

Per the repo rules, change existing code only where needed, mark changed spots with `// CHANGED (design):` comments, and don't delete the `primary` palette or Poppins until nothing uses them.

1. **Foundation:** done for the dashboard (tokens and Nunito in #54/#55). Next: switch the app-wide default font to Nunito.
2. **Shell:** restyle `DashboardLayout` / `Sidebar` (canvas background, Nunito, a bottom tab bar below `lg`) and finish the sidebar's "Add business" (currently a TODO, so the dashboard keeps its own button).
3. **Shared pieces:** move `CARD`, `BTN_PRIMARY`, `BTN_OUTLINE`, `Stars` and `ReviewRow` out of `DashboardSections.jsx` into a shared module, then use them in `ReviewsManagementPage` and `ReviewManageModal`.
4. **Remaining pages,** in this order: Reviews, Ask for reviews, Customers, Report, Templates / Campaigns, Settings, Billing, Profile.

Track progress with the same pattern count as before, plus tint-on-tint pairs:

```bash
grep -rE "bg-gradient-to|backdrop-blur|shadow-(xl|2xl)|hover:scale|hover:-translate|bg-clip-text" src | wc -l
grep -rE "bg-(red|amber|yellow|green|purple|blue)-(50|100).*text-(red|amber|yellow|green|purple|blue)-(6|7|8|9)00" src | wc -l
```

Out of scope for design but noticed: Profile shows "Failed to load profile" on the demo account, and Campaigns shows literal "[...]" placeholders in step previews.
