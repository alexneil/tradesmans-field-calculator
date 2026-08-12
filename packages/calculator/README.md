# Tradesman’s Field Calculator

A React component and TypeScript engine for unit-aware measurement math,
geometry, and conversion.

Not affiliated with or endorsed by any calculator manufacturer.

## Usage

```tsx
import { FieldCalculator } from "tradesmans-field-calculator";
import "tradesmans-field-calculator/styles.css";

export function MeasurementTools() {
  return <FieldCalculator defaultTab="triangle" />;
}
```

For a floating bottom sheet, use `FloatingFieldCalculator`. Its `open`,
`defaultOpen`, and `onOpenChange` properties support controlled and uncontrolled
use. Import framework-independent functions from the `/core` export.

## Theme

The stylesheet selectors and custom properties are namespaced. Its defaults
preserve the package's standard appearance, while every brand-facing color,
type, border, radius, shadow, focus treatment, icon stroke, and entrance-motion
value has a supported `--tfc-*` override.

Set properties on an ancestor of an embedded calculator. The floating
calculator uses a portal, so put the theme class on `body` (or set the
properties on `:root`) when the dialog should inherit the same theme.

```css
.site-field-calculator {
  --tfc-ink: #20262e;
  --tfc-paper: #fff;
  --tfc-accent: #d65300;
  --tfc-focus: #0b7285;
  --tfc-font: "Public Sans", sans-serif;
  --tfc-frame-border-width: 4px;
  --tfc-control-border-width: 2px;
  --tfc-container-radius: 0;
  --tfc-control-radius: 0;
  --tfc-pill-radius: 0;
  --tfc-container-shadow: none;
  --tfc-control-shadow: none;
  --tfc-tab-shadow: none;
  --tfc-floating-shadow: none;
  --tfc-icon-stroke-width: 2.5;
}
```

### Theme contract

Colors and surfaces:

| Property | Default | Used for |
| --- | --- | --- |
| `--tfc-ink` | `#17324d` | Primary text and dark surfaces |
| `--tfc-ink-soft` | `#52677a` | Secondary text |
| `--tfc-paper` | `#fffdf7` | Calculator and control surfaces |
| `--tfc-surface` | `#f4f0e7` | Secondary panels and function keys |
| `--tfc-accent` | `#e85d04` | Primary actions and brand mark |
| `--tfc-accent-hover` | `#c94d00` | Primary-action hover state |
| `--tfc-danger` | `#b42318` | Validation and calculation errors |
| `--tfc-border` | `#ced7de` | Frames, dividers, and controls |
| `--tfc-focus` | `#1683a5` | Keyboard focus outline |
| `--tfc-brand-mark-ink` | `white` | Brand-mark icon |
| `--tfc-display-ink` | `white` | Main display value |
| `--tfc-display-ink-muted` | `rgb(255 255 255 / 60%)` | Pending display expression |
| `--tfc-active-control-ink` | `white` | Text and icons on active controls |
| `--tfc-field-background` | `white` | Input and select background |
| `--tfc-unit-background` | `#e8f1f4` | Unit keypad keys |
| `--tfc-alert-background` | `#fff1f0` | Alert background |
| `--tfc-overlay-background` | `rgb(9 24 38 / 62%)` | Modal overlay |
| `--tfc-transparent` | `transparent` | Inactive tab background |

Typography and icons:

| Property | Default | Used for |
| --- | --- | --- |
| `--tfc-font` | `Inter, ui-sans-serif, system-ui, ...` | Calculator UI |
| `--tfc-mono` | `"SFMono-Regular", Consolas, ...` | Values and previews |
| `--tfc-heading-weight` | `700` | Headings and tabs |
| `--tfc-control-weight` | `750` | Buttons, labels, and results |
| `--tfc-display-weight` | `800` | Main display value |
| `--tfc-message-weight` | `700` | Errors and alerts |
| `--tfc-icon-stroke-width` | `2` | All package-rendered Lucide icons |

Borders, focus, and shape:

| Property | Default | Used for |
| --- | --- | --- |
| `--tfc-frame-border-width` | `1px` | Calculator and result frames |
| `--tfc-control-border-width` | `1px` | Inputs, keys, chips, and buttons |
| `--tfc-divider-border-width` | `1px` | Header, tab, and section dividers |
| `--tfc-tab-border-width` | `0` | Tab controls |
| `--tfc-floating-border-width` | `0` | Floating trigger |
| `--tfc-dialog-bottom-border-width` | `0` | Bottom edge of the floating sheet frame |
| `--tfc-focus-width` | `3px` | Focus outline width |
| `--tfc-focus-offset` | `2px` | Focus outline offset |
| `--tfc-container-radius` | `var(--tfc-radius)` | Embedded calculator frame |
| `--tfc-brand-mark-radius` | `12px` | Header brand mark |
| `--tfc-control-radius` | `10px` | Tabs, fields, buttons, alerts, and close control |
| `--tfc-display-radius` | `14px` | Calculator display |
| `--tfc-pill-radius` | `999px` | Unit chips |
| `--tfc-key-radius` | `11px` | Keypad keys |
| `--tfc-mobile-key-radius` | `9px` | Keypad keys below 520px |
| `--tfc-results-radius` | `12px` | Result panels |
| `--tfc-floating-radius` | `18px` | Floating trigger |
| `--tfc-dialog-radius` | `20px 20px 0 0` | Floating dialog and its calculator frame |

Effects and motion:

| Property | Default | Used for |
| --- | --- | --- |
| `--tfc-container-shadow` | `0 18px 48px rgb(23 50 77 / 12%)` | Calculator frame |
| `--tfc-control-shadow` | `0 2px 0 var(--tfc-border)` | Keypad keys |
| `--tfc-control-active-shadow` | `none` | Pressed keypad key |
| `--tfc-tab-shadow` | `0 1px 5px rgb(23 50 77 / 12%)` | Active tab |
| `--tfc-floating-shadow` | `0 12px 30px rgb(23 50 77 / 28%)` | Floating trigger |
| `--tfc-control-active-translate-y` | `1px` | Pressed-key movement |
| `--tfc-overlay-animation-duration` | `140ms` | Overlay entrance |
| `--tfc-dialog-animation-duration` | `180ms` | Dialog entrance |
| `--tfc-motion-easing` | `ease-out` | Overlay and dialog entrance easing |
| `--tfc-dialog-entry-scale` | `0.98` | Dialog entrance scale |

`--tfc-radius` remains supported as a compatibility alias for the container's
original radius. New themes should set `--tfc-container-radius` directly. The
entrance properties are ignored when the user requests reduced motion.

MIT © 2026 Alex Neil.
