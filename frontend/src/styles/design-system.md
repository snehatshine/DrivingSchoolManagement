# FirstGear Drive — Design System

## 1. Color Palette

Verified against `frontend/tailwind.config.js`:

| Token | Hex / Value | Tailwind Class | Usage |
| --- | --- | --- | --- |
| Primary (Dark) | `#1e3a5f` | `bg-primary-900`, `text-primary-900` | Headings, deep brand accents |
| Primary (Base) | `#3b82f6` | `bg-primary-500`, `text-primary-500` | Focus rings, highlights |
| Primary (Action) | `#2563eb` | `bg-primary-600`, `hover:bg-primary-700` | Primary buttons, active links |
| Success | `#16a34a` | `bg-success-600`, `text-success-600` | Available, passed, completed |
| Warning | `#d97706` | `bg-warning-600`, `text-warning-600` | Maintenance, pending, partial |
| Danger | `#dc2626` | `bg-danger-600`, `text-danger-600` | Broken down, failed, overdue |
| Neutral Scale | `slate-50` – `slate-900` | `text-slate-700`, `bg-slate-50` | Backgrounds, body text, borders |
| Glass | `rgba(255, 255, 255, 0.12)` | `bg-glass backdrop-blur-glass` | Frosted glass cards & overlays (12px blur) |
| Glass Border | `rgba(255, 255, 255, 0.18)` | `border-glass-border` | Subtle borders on glass surfaces |

## 2. Typography Scale

Font family: `"Plus Jakarta Sans", Inter, system-ui, sans-serif`

- **Display**: `text-5xl md:text-7xl font-bold tracking-tight`
- **H1**: `text-3xl md:text-4xl font-bold`
- **H2**: `text-2xl font-semibold`
- **H3**: `text-xl font-semibold`
- **Body**: `text-base text-slate-700`
- **Label**: `text-sm font-medium text-slate-600`
- **Caption**: `text-xs text-slate-500`
- **Numbers / KPIs**: `text-3xl font-bold text-slate-900` / `text-2xl font-bold text-primary-700`

## 3. Spacing & Layout

- **Base unit**: `4px` (Tailwind default)
- **Consistent rhythm**: `p-4`, `gap-4`, `space-y-4`
- **Responsive breakpoints**:
  - Mobile: `375px` (stacked forms, hamburger nav, full-screen modals, horizontal scroll tables)
  - Tablet: `768px` (`md:` 2-col grids, collapsible side nav)
  - Desktop: `1024px` (`lg:` 3–4 col grids, persistent sidebar)
  - Large: `1440px` (max-width container, generous spacing)

## 4. Border Radius & Shadows

- **Cards**: `rounded-xl` (`12px`)
- **Modals**: `rounded-2xl` (`16px`)
- **Badges / Pills**: `rounded-full`
- **Glass Shadow**: `0 8px 32px rgba(0, 0, 0, 0.12)`
- **Elevated Shadow**: `0 12px 40px rgba(0, 0, 0, 0.15)`

## 5. Animation

- **Default transitions**: `200ms` (`duration-200`)
- **Card hover / entrance**: `300ms` (`duration-300`)
- **Gradient loop**: `15s` ease infinite
