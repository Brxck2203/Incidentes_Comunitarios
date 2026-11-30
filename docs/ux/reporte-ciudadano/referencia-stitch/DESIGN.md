---
name: Reporte Ciudadano Civic Utility
colors:
  surface: '#f7fafe'
  surface-dim: '#d7dade'
  surface-bright: '#f7fafe'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f8'
  surface-container: '#ebeef2'
  surface-container-high: '#e5e8ec'
  surface-container-highest: '#e0e3e7'
  on-surface: '#181c1f'
  on-surface-variant: '#43474f'
  inverse-surface: '#2d3134'
  inverse-on-surface: '#eef1f5'
  outline: '#737780'
  outline-variant: '#c3c6d1'
  surface-tint: '#395f95'
  primary: '#002953'
  on-primary: '#ffffff'
  primary-container: '#123f73'
  on-primary-container: '#87ace6'
  inverse-primary: '#a7c8ff'
  secondary: '#515f7a'
  on-secondary: '#ffffff'
  secondary-container: '#cfddfd'
  on-secondary-container: '#53617c'
  tertiary: '#5a0006'
  on-tertiary: '#ffffff'
  tertiary-container: '#84000d'
  on-tertiary-container: '#ff887e'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a7c8ff'
  on-primary-fixed: '#001b3b'
  on-primary-fixed-variant: '#1d477c'
  secondary-fixed: '#d7e3ff'
  secondary-fixed-dim: '#b8c7e6'
  on-secondary-fixed: '#0c1b33'
  on-secondary-fixed-variant: '#394761'
  tertiary-fixed: '#ffdad6'
  tertiary-fixed-dim: '#ffb3ac'
  on-tertiary-fixed: '#410003'
  on-tertiary-fixed-variant: '#930010'
  background: '#f7fafe'
  on-background: '#181c1f'
  surface-variant: '#e0e3e7'
typography:
  headline-lg:
    fontFamily: Public Sans
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Public Sans
    fontSize: 26px
    fontWeight: '800'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Public Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Public Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: 0em
  body-lg:
    fontFamily: Public Sans
    fontSize: 17px
    fontWeight: '500'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Public Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: Public Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: Public Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: 0.02em
  label-md:
    fontFamily: Public Sans
    fontSize: 14px
    fontWeight: '700'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Public Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-mobile: 0.75rem
  margin: 1.25rem
  margin-mobile: 1rem
  space-xs: 0.375rem
  space-sm: 0.75rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style
The design system establishes an ultra-legible, high-utility civic interface engineered specifically for field use under high Costa Rican solar glare and erratic outdoor conditions. The brand persona is authoritative, dependable, and swift—positioning municipal engagement not as a bureaucratic hurdle, but as a frictionless civic tool.

Drawing from high-contrast utilitarian minimalism and hyper-ergonomic functionalism, the visual aesthetic reduces cognitive load to zero. Surfaces remain pristine, decorative noise is strictly prohibited, and touch ergonomics take priority over decorative flourishes. Key actions are physically scaled for single-handed thumb operation on transit, street corners, or worksites.

## Colors
The palette is calibrated for extreme sunlight visibility, conforming to strict APCA / WCAG AAA contrast ratios against bright outdoor lighting.

- **Primary (`#123f73`)**: Institutional Costa Rican Blue. Used exclusively for authoritative actions, critical status badges, and primary submission triggers.
- **Secondary (`#0f1e36`)**: Deep Navy Slate. Serves as the primary reading ink, providing an uncompromising 15:1 contrast against light surfaces to eliminate wash-out under midday glare.
- **Tertiary (`#d32f2f`)**: Vivid Civic Amber/Red. Reserved strictly for hazards, road blocks, urgent infrastructure alerts, and validation errors.
- **Neutral Canvas (`#f3f6fa`)**: Crisp cool tint canvas that cuts glare compared to raw #FFFFFF while maintaining full separation from white cards.
- **Surface (`#ffffff`)**: Pure white reserved for interactive cards, touch targets, and inputs.

## Typography
`Public Sans` is chosen for its institutional neutrality, robust letterforms, and high legibility at narrow angles in direct sunlight. 

- Optical weights are biased toward medium, bold, and extra-bold cuts to combat solar wash-out; hairline and thin weights are strictly prohibited.
- Body text retains generous leading to allow rapid comprehension while walking or holding a device with one hand.
- Micro-labels use tabular figures and increased letter-spacing to ensure municipal serial codes, cadastral numbers, and GPS coordinates remain distinct.

## Layout & Spacing
The layout adheres to a single-column fluid mobile grid structured around thumb-reach ergonomics (the bottom 45% of the viewport).

- **Grid & Boundaries**: Fluid 4-column structure on mobile devices transitioning to a constrained max-width column (480px) on tablets to maintain single-hand reachability.
- **Rhythm**: Layout rhythm is anchored to an 8pt spatial unit. Vertical stacking prioritizes thumb zones—primary submission actions sit pinned within the bottom thumb arc, while status visualizations and contextual maps occupy the upper passive zone.
- **Outdoor Margins**: Outer screen boundaries employ safe margins of at least 16px to prevent accidental edge taps when operating devices single-handedly or while moving.

## Elevation & Depth
Depth is established primarily through **Tonal Layering** and **Crisp Low-Contrast Structural Outlines**, entirely avoiding delicate diffused drop shadows which disappear under outdoor luminescence.

- **Base Layer (Canvas)**: Tinted neutral `#f3f6fa`.
- **Raised Interactive Layer (Cards, Actions)**: Pure `#ffffff` framed with a hairline perimeter border (`1.5px solid #d8e2ec`).
- **Active Focus & High Priority**: Hard functional boundary shifts from hairline slate to `2px solid #123f73`.
- **Shadow Policy**: Subtle high-contrast directional anchor shadow (`0px 4px 0px rgba(15, 30, 54, 0.08)`) is permitted exclusively under critical floating bottom buttons to ground them against map tiles and scrolling feeds. Soft blur effects are deprecated.

## Shapes
A unified 16px corner radius (`rounded-lg`, scale 2) is enforced across cards, modal containers, and action triggers. 

This specific curvature softens institutional formality while preventing the accidental corner cutoffs common to rounder pill shapes on dense technical data displays. Small elements such as tags and check indicators employ an internal 8px radius (`rounded-sm`), maintaining geometric continuity across concentric nesting.

## Components

### Action Buttons & CTAs
- **Primary Bottom CTA**: Fixed height of exactly `64px`, spanning full container width. Rendered in `#123f73` with `#ffffff` text in `label-lg`, 16px radius.
- **Quick-Report Action Triggers**: Massive grid-tile actions with a minimum target height of `88px` (often 96px) featuring a high-contrast icon paired with a bold two-line text descriptor to facilitate instant one-touch issue reporting (e.g., "Bache", "Fuga de Agua").
- **Secondary Buttons**: `56px` height, `#ffffff` surface, with a `2px solid #0f1e36` border and `#0f1e36` typography.

### Input Fields & Selectors
- Minimum interactive container height is `56px` with 16px horizontal internal padding.
- Rest state features `#ffffff` background with a `1.5px solid #c5d3e2` stroke.
- Focus state expands stroke to `2.5px solid #123f73` with zero delay.
- Placeholder text is rendered at `#475e7a` to guarantee sunlight legibility well exceeding 4.5:1 contrast requirements.

### Cards & Feed Tiles
- Encapsulated in pure `#ffffff` with a `1.5px solid #d8e2ec` outline and 16px border-radius.
- Internal padding is locked to `space-md` (16px) or `space-lg` (24px) for report summaries.
- No card nesting; content remains flat and immediately actionable.

### Chips & Filter Pills
- `44px` height to sustain touch standards.
- Inactive: `#ffffff` surface, `1.5px solid #d8e2ec`, `#0f1e36` text.
- Active: Solid `#123f73` fill with white text and no border.

### Checkboxes & Radio Controls
- Oversized target dimensions: visual box is `28px x 28px` centered inside a minimum tap target of `48px x 48px`.
- High-contrast checked state with heavy stroke checks (3px stroke width) in `#ffffff` over `#123f73`.