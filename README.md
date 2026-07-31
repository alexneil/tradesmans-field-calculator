# Tradesman’s Field Calculator

A reusable React calculator for feet-inch arithmetic, unit conversion, right
triangles, circles, arcs, and regular polygons. The calculation engine is also
available as a framework-independent TypeScript entry point.

Not affiliated with or endorsed by any calculator manufacturer.

## Install

```sh
npm install tradesmans-field-calculator
```

```tsx
import { FloatingFieldCalculator } from "tradesmans-field-calculator";
import "tradesmans-field-calculator/styles.css";

export function App() {
  return <FloatingFieldCalculator defaultTab="calc" />;
}
```

Use `FieldCalculator` for an embedded panel. Both components accept
`defaultTab` and `className`. `FloatingFieldCalculator` also accepts `open`,
`defaultOpen`, `onOpenChange`, and `triggerLabel`. The tab can be controlled
with `tab` and `onTabChange`.

Pure functions and types are exported from `tradesmans-field-calculator/core`:

```ts
import { formatFtIn, parseLength, solveRightTriangle } from "tradesmans-field-calculator/core";

const inches = parseLength(`8' 6-1/2"`);
const roof = solveRightTriangle({ run: 144, angleDeg: 30 });
console.log(formatFtIn(roof.diagonal), inches);
```

## Theme

The stylesheet is fully namespaced. Override its custom properties where the
component is mounted:

```css
.my-calculator-theme {
  --tfc-ink: #132a3a;
  --tfc-paper: #fffefa;
  --tfc-accent: #d94f04;
  --tfc-focus: #087e8b;
  --tfc-radius: 12px;
}
```

## Development

```sh
npm install
npm run check
npm run dev
```

The demo uses synthetic measurements and deploys from `apps/demo` to GitHub
Pages. Package contents are restricted with an npm `files` allowlist and
validated by `npm run audit:package`.

For a release, authenticate locally, inspect `npm pack --dry-run`, then run
`npm publish --access public --provenance` from `packages/calculator`. Configure
npm trusted publishing before automated releases; never store registry tokens
in repository files.

## License

MIT © 2026 Alex Neil. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for
runtime dependency licenses.
