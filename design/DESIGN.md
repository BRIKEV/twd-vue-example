# Design — TWD Vue Example

Reference for designers prototyping on top of this app. It documents what the
UI **actually uses today** (extracted from the code), so prototypes start from
the real baseline instead of a guess.

- **Stack:** Vue 3 + Tailwind CSS v4. A small `@theme` block adds the app's
  colors and font on top of the default theme. There is no component library.
- **Look:** inspired by the official Vue.js site: white pages, green actions,
  dark slate text, thin borders instead of shadows.
- **Source of truth:** `src/App.vue`, `src/views/*.vue`, `src/index.css`.
- **Mode:** light only. There is no dark mode.

---

## 1. Design tokens

The app's colors are tokens in `@theme` (`src/index.css`), so each one is also a
Tailwind class: `bg-brand`, `text-ink-muted`, `border-line`.

| Token | Hex | Used for |
|---|---|---|
| `white` | `#ffffff` | Page, cards, header (at 90% opacity) |
| `soft` | `#f9f9f9` | Form panel |
| `mute` | `#f1f1f1` | Secondary button |
| `line` | `#e2e2e3` | Borders of header, cards and sections |
| `line-strong` | `#8e8e8e` | Input borders |
| `ink` | `#213547` | Primary text, headings, text on `brand` |
| `ink-muted` | `#56616c` | Descriptions, dates, loading, empty state |
| `brand` | `#42b883` | Primary button, active nav underline, card border on hover |
| `brand-light` | `#42d392` | Primary button hover |
| `brand-dark` | `#33a06f` | Focus outline, start of the hero gradient |
| `brand-darker` | `#155f3e` | Green text (active and hovered nav links) |
| `accent` | `#647eff` | End of the hero gradient |
| `danger` | `#cd2d3f` | Delete and Retry buttons |
| `danger-dark` | `#ab2131` | Error message text |

`brand` is too light for text on white. Use `brand-darker` for green text, and
`ink` for text on a `brand` background.

### 1.2 Typography

**Font family:** Inter when it is installed, otherwise the system sans-serif
stack. No web font is downloaded.

**Type scale in use:**

| Token | Size | Weight | Used for |
|---|---|---|---|
| `text-5xl` → `text-7xl` at `sm` | 48px → 72px | Black 900 | Home hero title, with a gradient |
| `text-4xl` | 36px | Bold 700 | Page title ("My Todos") |
| `text-xl` | 20px | Semibold 600 | Section titles, home subtitle (regular) |
| `text-lg` | 18px | Semibold 600 | Card and feature titles |
| `text-base` | 16px | Regular 400 / Semibold 600 | Body, buttons, app name |
| `text-sm` | 14px | Medium 500 / Regular 400 | Nav links, form labels, dates, helper text |

**Weights:** 400 regular, 500 medium, 600 semibold, 700 bold, 900 black.

### 1.3 Spacing

Base unit is **4px** (Tailwind `--spacing: 0.25rem`). Values in use:

| Step | px | Typical use |
|---|---|---|
| 1 | 4 | Label → input gap |
| 2 | 8 | Input and button vertical padding, card title → description |
| 3 | 12 | Input horizontal padding, description → date |
| 4 | 16 | Button horizontal padding, form field gap, list item gap |
| 5 | 20 | Nav gap |
| 6 | 24 | Page gutter, card and panel padding |
| 8 | 32 | Gap between the form and the list |
| 10 | 40 | Main content top/bottom padding |

### 1.4 Radius

| Token | Value | Used for |
|---|---|---|
| `rounded-lg` | 8px | Inputs, buttons, error messages |
| `rounded-xl` | 12px | Cards, form panel |

### 1.5 Elevation

Only the edit dialog has a shadow (`shadow-2xl`). Cards and the header use a 1px `line` border. The header
also has `backdrop-blur` over a translucent white background.

### 1.6 Motion

| Token | Value |
|---|---|
| Duration | 150ms |
| Easing | `cubic-bezier(0.4, 0, 0.2, 1)` |

Only color, border and focus-ring changes are animated. No entrance or page
transitions.

### 1.7 Layout

| Token | Value | Used for |
|---|---|---|
| `max-w-6xl` | 1152px | Header and main content container |
| `max-w-2xl` | 672px | About page |
| `lg:grid-cols-[20rem_1fr]` | 320px + rest | Todos: form on the left, list on the right |
| Page gutter | 24px | Horizontal padding |
| Header | sticky, `z-10`, 16px vertical padding | |

**Breakpoints** (Tailwind defaults): `sm` 640px · `md` 768px · `lg` 1024px ·
`xl` 1280px. The Todos page has one column below `lg`, and the home features
have one column below `sm`.

---

## 2. Components

### 2.1 App header

- Full width, sticky, `white` at 90% opacity with backdrop blur, 1px `line`
  bottom border.
- Left: app name "TWD Vue Example", semibold.
- Right: nav links Home · About · Todos, `text-sm` medium, 20px gap, hover
  `brand-darker`. The active link is `brand-darker` with a 2px `brand` underline
  and `aria-current="page"`.

### 2.2 Buttons

| Class | Background | Text | Notes |
|---|---|---|---|
| `btn btn-primary` | `brand`, hover `brand-light` | `ink` | Main action |
| `btn bg-mute` | `mute`, hover `line` | `ink` | Secondary action ("Read the docs") |
| `btn btn-danger` | none, hover `danger` | `danger`, hover white | Delete, Retry |

All buttons: semibold, 8 × 16 padding, 8px radius, 60% opacity when disabled,
2px `brand-dark` outline on keyboard focus.

### 2.3 Form fields

- Label (`field-label`): `text-sm` medium, 4px above the field.
- Input / textarea / date (`field-input`): full width, 8 × 12 padding, 1px
  `line-strong` border, 8px radius, white background.
- Focus: `brand-dark` border and a 2px `brand` ring at 40%.
- Placeholder: browser default gray.
- Textarea: 3 rows.
- Fields stacked with 16px gap.

- Error (edit dialog): `aria-invalid` turns the border red and a `field-error`
  line (`text-sm` `danger`) goes under the field. Its height is reserved, so the
  form does not jump.
- Priority: three radio buttons shown as a segmented control on `mute`.
- Tags: chips (`brand` at 15%, `brand-darker` text) inside the field.

The create form still has no error state: it just doesn't submit if a field is empty.

### 2.4 Card

- `card`: white, 12px radius, 1px `line` border, 24px padding.
- Todo items are a list (`ul` / `li`). On hover the border becomes `brand`.
- Todo item anatomy:
  1. Row: title (`text-lg` semibold) left, Delete button right, top-aligned.
  2. Description (`ink-muted`), 8px below the row.
  3. "Date: YYYY-MM-DD" (`text-sm` `ink-muted`), 12px below.

### 2.5 Edit dialog

- Centered over an `ink` backdrop at 50%, `max-w-xl`, 12px radius, `shadow-2xl`.
- Footer: "Unsaved changes" on the left, Cancel and Save changes on the right.
  Closing with unsaved changes replaces it with "Discard your changes?", Keep
  editing and Discard.

### 2.6 Feedback states

| State | Current treatment |
|---|---|
| Loading | Card with centered text "Loading todos..." in `ink-muted`. |
| Empty | Card with centered text "No todos yet. Create your first one!" in `ink-muted`. |
| Error | `alert` box (`role="alert"`) in red. If the list fails to load it replaces the list and has a Retry button. If create or delete fails it goes under the page title. |

### 2.7 Link

None in use today. The home page links to the docs with a secondary button.

---

## 3. Screens

| Route | Screen | Content |
|---|---|---|
| `/` | Home | Centered hero: "Welcome to TWD", subtitle, primary counter button "Count is N", link to the docs. Below, three short feature texts. |
| `/about` | About | Title and two paragraphs about the example. |
| `/todos` | Todos | Page title "My Todos", "Create a New Todo" form panel (Title, Description, Date, Create Todo), then "Todo Items" list of cards with Edit and Delete. Edit opens the edit dialog. |

### Data model (Todos)

```ts
{ id: string; title: string; description: string; date: string /* YYYY-MM-DD */;
  priority?: 'low' | 'medium' | 'high'; tags?: string[] /* up to 5 */ }
```

Use realistic lengths in prototypes: titles are short (2–6 words), descriptions
one or two sentences.

---

## 4. Known gaps and inconsistencies

Things a redesign can fix — none are intentional:

- No dark mode.
- The create form shows no errors on individual fields.
- Delete has no confirmation and no undo.
- Date is shown raw (`2025-01-15`), not formatted.
- `HelloWorld.vue`, `WelcomeItem.vue` and `components/icons/*` are unused
  scaffolding from create-vue; ignore them.

---

## 5. Constraints for implementable prototypes

- **Stay within Tailwind tokens.** Anything you design should map to a Tailwind
  class (or a token added to `@theme` in `src/index.css`). Avoid arbitrary
  one-off values.
- **Keep the visible text of interactive elements meaningful.** The app's TWD
  tests find elements by role and accessible name (e.g. the "Create Todo" and
  "Delete" buttons, the "Title", "Description" and "Date" labels). Renaming
  them is fine, but flag it so tests are updated.
- **Keep labels attached to fields.** Every input needs a visible label (or an
  accessible name) — tests and accessibility both depend on it.
- **Contrast:** text should meet WCAG AA (4.5:1 for body text). `danger` on
  `white` is about 5:1, the lowest contrast in use for text of this size; don't go lighter.

---

## 6. Tokens as JSON

W3C Design Tokens format, ready to import into Tokens Studio or similar tools.

```json
{
  "color": {
    "brand-light": {"$type": "color", "$value": "#42d392"},
    "brand": {"$type": "color", "$value": "#42b883"},
    "brand-dark": {"$type": "color", "$value": "#33a06f"},
    "brand-darker": {"$type": "color", "$value": "#155f3e"},
    "accent": {"$type": "color", "$value": "#647eff"},
    "ink": {"$type": "color", "$value": "#213547"},
    "ink-muted": {"$type": "color", "$value": "#56616c"},
    "soft": {"$type": "color", "$value": "#f9f9f9"},
    "mute": {"$type": "color", "$value": "#f1f1f1"},
    "line": {"$type": "color", "$value": "#e2e2e3"},
    "line-strong": {"$type": "color", "$value": "#8e8e8e"},
    "danger": {"$type": "color", "$value": "#cd2d3f"},
    "danger-dark": {"$type": "color", "$value": "#ab2131"},
    "white": {"$type": "color", "$value": "#ffffff"}
  },
  "font": {
    "family": {
      "sans": {"$type": "fontFamily", "$value": ["Inter", "system-ui", "sans-serif"]}
    },
    "weight": {
      "regular": {"$type": "fontWeight", "$value": 400},
      "medium": {"$type": "fontWeight", "$value": 500},
      "semibold": {"$type": "fontWeight", "$value": 600},
      "bold": {"$type": "fontWeight", "$value": 700},
      "black": {"$type": "fontWeight", "$value": 900}
    },
    "size": {
      "sm": {"$type": "dimension", "$value": "14px"},
      "base": {"$type": "dimension", "$value": "16px"},
      "lg": {"$type": "dimension", "$value": "18px"},
      "xl": {"$type": "dimension", "$value": "20px"},
      "4xl": {"$type": "dimension", "$value": "36px"},
      "5xl": {"$type": "dimension", "$value": "48px"},
      "7xl": {"$type": "dimension", "$value": "72px"}
    }
  },
  "spacing": {
    "1": {"$type": "dimension", "$value": "4px"},
    "2": {"$type": "dimension", "$value": "8px"},
    "3": {"$type": "dimension", "$value": "12px"},
    "4": {"$type": "dimension", "$value": "16px"},
    "5": {"$type": "dimension", "$value": "20px"},
    "6": {"$type": "dimension", "$value": "24px"},
    "8": {"$type": "dimension", "$value": "32px"},
    "10": {"$type": "dimension", "$value": "40px"}
  },
  "radius": {
    "lg": {"$type": "dimension", "$value": "8px"},
    "xl": {"$type": "dimension", "$value": "12px"}
  },
  "motion": {
    "duration": {
      "fast": {"$type": "duration", "$value": "150ms"}
    },
    "easing": {
      "default": {"$type": "cubicBezier", "$value": [0.4, 0, 0.2, 1]}
    }
  }
}
```
