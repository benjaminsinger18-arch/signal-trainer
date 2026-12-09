---
name: Signal Trainer
colors:
  background: '#f2f4f7'
  on-background: '#101828'
  surface: '#ffffff'
  surface-container: '#ffffff'
  surface-container-low: '#f2f4f7'
  on-surface: '#101828'
  on-surface-variant: '#475467'
  outline: '#d0d5dd'
  outline-variant: '#e4e7ec'
  primary: '#101828'
  on-primary: '#ffffff'
  secondary: '#f2f4f7'
  on-secondary: '#101828'
  pen: '#d92d20'
  error: '#d92d20'
  on-error: '#ffffff'
  pass: '#067647'
  warn: '#b54708'
  ink-blue: '#2e6be6'
  ink-teal: '#00927e'
  ink-violet: '#7a4fe0'
  ink-amber: '#c77a0a'
  ink-pink: '#d6407f'
  linkedin: '#0a66c2'
  signal-strong: '#0a6cff'
  signal-weak: '#8a9bb0'
typography:
  display-lg:
    fontFamily: Schibsted Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.05'
    letterSpacing: -0.025em
  headline-md:
    fontFamily: Schibsted Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.025em
  body-lg:
    fontFamily: Schibsted Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: '0'
  body-base:
    fontFamily: Schibsted Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: '0'
  label:
    fontFamily: Schibsted Grotesk
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: '0'
  chip:
    fontFamily: Schibsted Grotesk
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: '0'
  caption:
    fontFamily: Schibsted Grotesk
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: '0'
  grade-hand:
    fontFamily: Caveat
    fontSize: 60px
    fontWeight: '700'
    lineHeight: '1'
    letterSpacing: '0'
rounded:
  sm: 0.375rem
  DEFAULT: 0.625rem
  md: 0.5rem
  lg: 0.625rem
  xl: 0.875rem
  2xl: 1.125rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
  max-width: 88rem
---

# Design System: Signal Trainer

## 1. Visual Theme & Atmosphere

Signal Trainer looks like a graded paper on a desk. A cool gray desk (`#f2f4f7`) holds one white sheet: a single large card with a hairline border and an almost invisible shadow. Text is written in deep navy ink, and the only loud marks are the teacher's: a red-pen circled letter grade and a handwritten score in Caveat. The mood is calm, exact and a little playful, like a good teacher who grades hard but leaves notes in the margin.

The interface is light only, dense but not crowded. One sans family (Schibsted Grotesk) does all the work; color is spent on meaning, not decoration. Each grading pillar owns one ink color, the score uses a stoplight scale, and the signal meter is the blue of a computer's wifi icon. Everything else stays gray, white and navy.

## 2. Color Palette & Roles

### Primary Foundation
- **Desk Gray** `#f2f4f7`: page background, secondary/muted surfaces, quiet notes.
- **Paper White** `#ffffff`: the main card and popovers.
- **Hairline Gray** `#e4e7ec`: borders and dividers.
- **Field Gray** `#d0d5dd`: input borders and dashed drop zones.

### Accent & Interactive
- **Navy Ink** `#101828`: primary buttons, active tab, focus ring, all body text. Hover goes to 80% opacity.
- **LinkedIn Blue** `#0a66c2`: only on the LinkedIn import step.
- **Wifi Blue** `#0a6cff` (strong) fading to **Slate Signal** `#8a9bb0` (weak): the signal meter and tab icon. Five bar pairs step from vivid to washed out as the score drops.

### Pillar Inks (one per grading pillar, resume / LinkedIn)
- **Blue Ink** `#2e6be6`: Signal / Findability.
- **Teal Ink** `#00927e`: Agency / Hook.
- **Violet Ink** `#7a4fe0`: Ownership / Proof.
- **Amber Ink** `#c77a0a`: Intelligence / Credibility.
- **Pink Ink** `#d6407f`: Presentation / Story.
- **Check Olives**: 16 olive-green steps from `#4d5b16` to `#c3cc7e`, one per check in the "How it's graded" donut, kept clear of Teal Ink.

### Section Marks
- Each results section gets a small icon tile in its own Tailwind tint (`bg-*-100` tile, `text-*-600` icon): Headline sky, Above the fold emerald, Search terms blue, Start here amber, Why yellow, Rewrites violet, Do next indigo, Cut rose, By section teal, Benchmark orange, AI handoff fuchsia, fallback red. Deliberate, not drift.

### Typography & Text Hierarchy
- **Navy Ink** `#101828`: headings and body.
- **Graphite** `#475467`: secondary text, legends' "(optional)", helper states.

### Functional States
- **Red Pen** `#d92d20`: the grade circle, errors (`border-pen/30 bg-pen/5`), destructive actions.
- **Pass Green** `#067647`: success, loaded file (`border-pass/40 bg-pass/5`).
- **Warn Amber** `#b54708`: warnings.
- **Stoplight scale** (score, 10 steps, red to green): `#b91c1c #dc2626 #ef4444 #ea580c #f59e0b #eab308 #a3b20a #65a30d #22a34a #15803d`.

## 3. Typography Rules

### Hierarchy & Weights
- **Schibsted Grotesk** (one family for everything): a sturdy, newspaper-flavored grotesk. Confident at bold display sizes, plain and readable at 13-14px.
- **Caveat** (600/700): handwriting, used only for grade marks (circled letter, handwritten score). Never for UI text.
- H1: 36px mobile / 48px desktop, bold, line-height 1.05, tight tracking.
- Subhead: 18px, Graphite.
- Body and controls: 14px (`text-sm`) is the workhorse; chips and small inputs 13px; captions 12px.
- Labels and legends: 14px medium; optional parts in normal weight Graphite.

### Spacing Principles
- Tight tracking on display only; body stays at 0.
- Labels sit 8px above their controls (`space-y-2`, `pb-2` on legends).
- Minimal wording: labels, verbs and numbers only. No helper or explanatory lines.

## 4. Component Stylings

### Buttons
- **Primary**: Navy Ink fill, white text, 10px radius (`rounded-lg`), medium weight, 48px tall for the main "Grade" action (`min-h-12`). Hover 80% opacity, press nudges down 1px, disabled 40% opacity.
- **Secondary / outline**: transparent with a Field Gray border, same radius and height.
- **Small actions** (Upload, Retry): 36px tall (`min-h-9`), 8px radius (`rounded-md`), 12-14px text.
- **Chips** (industry, job, niche, location): 32px tall (`min-h-8`), 8px radius, 13px text, hairline border; selected = Navy fill.

### Cards & Containers
- **The sheet**: one main card, 18px radius (`rounded-2xl`), hairline border, shadow `0 1px 2px rgba(16,24,40,0.05)`, padding 20px mobile / 28px desktop.
- **Notes**: Desk Gray fill, 10px radius, 16x12px padding.
- **Alerts**: tinted 5% fill with a 30-40% border in the state color.
- **Dashed prompt** ("Find your fit"): 18px radius, dashed Field Gray border.

### Navigation
- **Continuous tabs** (Resume / LinkedIn): pill track with a soft white-to-lavender gradient and a sliding dark pill (`#252528`) behind the active label.
- No top nav bar; the page is one tool.

### Inputs & Forms
- Text area inside a 10px-radius bordered frame with a footer bar (counter + Upload). Border goes Navy on focus or drag.
- Small text inputs match chips: 32px tall, 8px radius, 13px text, border turns Navy on focus.
- Focus ring everywhere: 2px solid Navy, 2px offset.

### Domain-Specific Components
- **Signal meter**: wifi arcs in Wifi Blue; number of lit bars and saturation follow the score. Quip in signal language above it; letter grade (red-pen circle, Caveat) bottom left, handwritten score bottom right, same size.
- **Pillar bars**: one row per pillar with its colored icon and ink color; Fit row alongside.
- **"How it's graded" donut**: every pillar and check listed so the parts visibly sum to 100%; pillars in their inks, checks in olives.

## 5. Layout Principles

### Grid & Structure
- Max width 88rem, centered; edge padding 16 / 24 / 32px (mobile / sm / lg).
- Desktop: header splits into title left and a 480px fit column right; the sheet splits into profile input (left) and targeting (right, separated by a hairline and 40px left padding).
- Desktop fits one screen (`h-dvh`, clamped 620-1000px); the right column scrolls on its own.

### Whitespace Strategy
- 4px base unit. 24px between major blocks on mobile, 20px on desktop; 16-20px inside groups.
- Chips wrap with 6px gaps.

### Alignment & Visual Balance
- Left aligned throughout. The red-pen grade is the one visual exclamation point.

### Responsive Behavior & Touch
- Mobile first. Columns stack below `lg`; primary actions go full width below `sm`.
- Touch targets 32px minimum for chips, 36px for small actions, 48px for the main action.
- Respects `prefers-reduced-motion` (animations cut to ~0).

## 6. Design System Notes for Stitch Generation

### Language to Use
"A graded paper: cool gray desk, white sheet, navy ink, red-pen grade. Calm, exact, playful only in the grade marks. One sturdy grotesk, handwriting only for the grade."

### Color References
Desk Gray `#f2f4f7`, Paper White `#ffffff`, Navy Ink `#101828`, Graphite `#475467`, Red Pen `#d92d20`, Pass Green `#067647`, Wifi Blue `#0a6cff`; pillar inks Blue `#2e6be6`, Teal `#00927e`, Violet `#7a4fe0`, Amber `#c77a0a`, Pink `#d6407f`.

### Component Prompts
- "A white card with 18px corners and a hairline gray border on a cool gray page. Inside, a large text area with a footer bar holding a character count and an Upload button. To the right, rows of small rounded chips for industry and job; the selected chip is solid navy."
- "A results header: a blue wifi signal icon whose bars fade as the score drops, a short witty line above it, a red handwritten letter grade circled in red pen at bottom left and a handwritten number score at bottom right."
- "A donut chart listing every grading part so the slices sum to 100%: five pillars in blue, teal, violet, amber and pink, and checks in graded olive greens."

### Incremental Iteration
- Spend color on meaning only (pillars, score, state). New UI starts navy, gray and white.
- No new fonts; Caveat stays limited to grade marks.
- No explanatory copy in the UI.
- Known drift to clean up: `continuous-tabs.tsx` uses its own hex grays (`#E5E5E9`, `#252528`, `#343437`, `#EDEDEC`) and `zinc` dark-mode classes instead of tokens; the app is light only.
