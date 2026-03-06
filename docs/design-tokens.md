# Design Tokens Reference

Single source of truth for colors, shadows, gradients, and CTA styles. Use these so aesthetics stay consistent across the app.

## Shadows

| Token | Value | Use Case |
|-------|-------|----------|
| `shadow-soft` | `0 18px 45px rgba(15,23,42,0.08)` | General elevated surfaces, HeroCtaBar, cards |
| `shadow-card` | `0 22px 60px rgba(15,23,42,0.08)` | Hero ticker, prominent cards |
| `shadow-cta` | `0 16px 45px rgba(15,23,42,0.06)` | CTA strips and panels (e.g. rewards section) |
| `shadow-cta-primary` | `0 10px 15px -3px rgba(4,99,19,0.2), 0 4px 6px -4px rgba(4,99,19,0.1)` | Primary CTA buttons |
| `shadow-primary-glow` | `0 10px 15px -3px rgba(4,99,19,0.4), 0 4px 6px -4px rgba(4,99,19,0.2)` | Hero and rewards primary CTAs for emphasis |

## Colors

| Token | Value | Use Case |
|-------|-------|----------|
| `primary` | `var(--color-primary, #046313)` | Brand green, CTAs, accents |
| `secondary` | `#F5F5F5` | Page background (light mode) |

## Gradients

**Primary accent gradient** (featured sections, borders):

- Light: `from-primary/90 via-emerald-500 to-lime-400`
- Dark: `dark:from-primary/80 dark:via-emerald-600 dark:to-lime-500`

**Section highlight gradient** (rewards, featured strip):

- Light: `from-white via-emerald-50 to-lime-50`
- Dark: `dark:from-gray-900 dark:via-emerald-950/50 dark:to-gray-900`

## Badge / Stat Pill Styling

- Base: `rounded-full px-3 py-1 text-sm ring-1 ring-gray-200`
- Accent: `bg-emerald-50 font-semibold text-emerald-700 ring-emerald-200`
- Dark: `dark:bg-gray-800 dark:ring-gray-600 dark:text-gray-300`

## CTA Styling Standards

**Primary CTA (hero, rewards):**

- Class: `btn-cta-primary` or `btn btn-primary rounded-full px-4 py-2 text-sm`
- Shadow: `shadow-primary-glow` or `shadow-lg shadow-cta-primary`
- Min width: `min-w-[140px]` or `shrink-0`
- Mobile: `min-h-[44px]` for adequate touch targets

**Secondary CTA:**

- Class: `btn-cta-secondary` or `btn btn-secondary rounded-full px-4 py-2 text-sm`

## Dark Mode Parity

- CTAs: `text-white` on primary; `ring` on focus
- Gradients: Use `dark:` variants for emerald/lime
- Shadows: Some removed in dark (`dark:shadow-none`) to avoid floating effect
- Hero ticker blur: `dark:opacity-30` for subtle accent
