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

Theme the component with the namespaced `--tfc-*` custom properties documented
in the repository README.

MIT © 2026 Alex Neil.
