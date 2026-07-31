import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FieldCalculator, FloatingFieldCalculator } from "tradesmans-field-calculator";
import "tradesmans-field-calculator/styles.css";
import "./site.css";

export function Demo() {
  return (
    <>
      <header className="demo-hero">
        <div className="demo-hero__copy">
          <span className="demo-kicker">Open-source measurement tools</span>
          <h1>Tradesman’s Field Calculator</h1>
          <p>
            Feet-inch math, practical geometry, and common conversions in one
            keyboard-friendly React component.
          </p>
          <a href="#demo">Try the calculator</a>
        </div>
        <div className="demo-grid" aria-hidden="true" />
      </header>

      <main>
        <section className="demo-features" aria-label="Features">
          <article><strong>Unit aware</strong><span>Work in feet, inches, metric, area, and volume.</span></article>
          <article><strong>Geometry ready</strong><span>Solve triangles, circles, arcs, and regular polygons.</span></article>
          <article><strong>Framework friendly</strong><span>Use the React interface or the pure TypeScript engine.</span></article>
        </section>

        <section className="demo-stage" id="demo">
          <div className="demo-stage__heading">
            <span className="demo-kicker">Interactive demo</span>
            <h2>Measure, solve, convert</h2>
            <p>Try a sample entry such as 12 FT 8 IN + 3 FT 4 IN.</p>
          </div>
          <FieldCalculator className="demo-calculator" />
        </section>

        <section className="demo-note">
          <h2>Embed it your way</h2>
          <p>
            The panel above is embedded. Use the orange button in the corner to
            preview the floating bottom-sheet variant.
          </p>
          <code>npm install tradesmans-field-calculator</code>
        </section>
      </main>

      <footer>
        <p>Not affiliated with or endorsed by any calculator manufacturer.</p>
        <p>MIT © 2026 Alex Neil</p>
      </footer>

      <FloatingFieldCalculator />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode><Demo /></StrictMode>,
);
