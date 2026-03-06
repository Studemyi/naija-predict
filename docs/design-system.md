# Design System Reference

This document defines the primary stylesheet and site-wide defaults for typography, spacing, colors, shadows, and components. Use these shared classes so changes propagate globally.

## Typography

| Element | Class | Semantic Tag | Notes |
|---------|-------|--------------|-------|
| Page title | `heading-page` | `h1` | One per page |
| Section title | `heading-section` | `h2` | Major sections |
| Subsection | `heading-subsection` | `h3` | Subsections |
| Eyebrow/kicker | `eyebrow` | `p` | Labels, not headings |
| Lead | `lead` | `p` | Intro after H1 |
| Body | `body` | `p` | Standard copy |
| Caption | `caption` | `p` or `span` | Small text |

## Page Structure

```html
<main>
  <header class="space-y-2">
    <p class="eyebrow">Category</p>
    <h1 class="heading-page">Page Title</h1>
    <p class="lead">Intro paragraph.</p>
  </header>
  <section class="section">
    <h2 class="heading-section">Section Title</h2>
    <p class="body">Body content.</p>
  </section>
</main>
```

## CTA Defaults

| CTA Type | Class | Use Case |
|----------|-------|----------|
| Primary | `btn btn-primary rounded-full` or `btn-cta-primary` | Sign up, Get started, Start predicting |
| Secondary | `btn btn-secondary rounded-full` or `btn-cta-secondary` | Log in, I already have an account |
| Accent | `btn btn-primary shadow-lg shadow-primary/50 rounded-full` | Hero and rewards CTAs |

## Card and Surface Defaults

| Surface | Class | Use Case |
|---------|-------|----------|
| Standard card | `card` | Market cards, FAQ items, forms |
| Elevated card | `card-elevated` | Hero ticker, featured strip |

## Shadows (Tailwind utilities)

| Class | Use Case |
|-------|----------|
| `shadow-soft` | General elevated surfaces |
| `shadow-card` | Cards requiring emphasis |
| `shadow-cta` | CTA strips and panels |

## Consistency Checklist

When adding or editing pages:

- [ ] Page has exactly one `h1` with `heading-page` (or equivalent)
- [ ] Section titles use `h2` with `heading-section`
- [ ] Eyebrow labels use `p` with `eyebrow` class
- [ ] Body copy uses `p` with `lead` or `body`
- [ ] Primary CTAs use `btn btn-primary` with `rounded-full` and `shadow-lg shadow-primary/50` where prominent
- [ ] Cards use `card` or `card-elevated` for consistency
- [ ] Shadows use `shadow-soft`, `shadow-card`, or `shadow-cta` instead of inline `shadow-[...]`
- [ ] `prefers-reduced-motion` is respected (no new animations that ignore it)

## File Map

| Asset | Location |
|-------|----------|
| Typography classes | `app/globals.css` `@layer components` |
| Button/CTA classes | `app/globals.css` |
| Card classes | `app/globals.css` |
| Shadows | `tailwind.config.cjs` `theme.extend.boxShadow` |
| Colors | `tailwind.config.cjs` + root layout `--color-primary` |
