"use client";

import type { ReactNode } from "react";

import {
  type CalcKey,
  type CalcState,
  displayMain,
  displaySub,
} from "../core/engine";
import {
  AREA_UNITS,
  LINEAR_UNITS,
  UNIT_CHOICES,
  VOLUME_UNITS,
} from "../core/units";

interface KeypadProps {
  state: CalcState;
  dispatch: (key: CalcKey) => void;
}

const UNIT_LABELS: Record<string, string> = {
  "ft-in": "FT–IN",
  ...Object.fromEntries(
    Object.entries({ ...LINEAR_UNITS, ...AREA_UNITS, ...VOLUME_UNITS }).map(
      ([key, unit]) => [key, unit.label.toUpperCase()],
    ),
  ),
};

function Key({
  children,
  label,
  onPress,
  tone = "number",
  wide = false,
}: {
  children: ReactNode;
  label?: string;
  onPress: () => void;
  tone?: "number" | "function" | "unit" | "action";
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`tfc-key tfc-key--${tone}${wide ? " tfc-key--wide" : ""}`}
      onClick={onPress}
    >
      {children}
    </button>
  );
}

export function Keypad({ state, dispatch }: KeypadProps) {
  const chipKind =
    state.entry !== null
      ? "linear"
      : state.value !== null && state.value.kind !== "scalar"
        ? state.value.kind
        : null;

  return (
    <section className="tfc-keypad" data-calculator-keypad aria-label="Calculator keypad">
      <div className="tfc-display">
        <div className="tfc-display__pending">{displaySub(state)}</div>
        <output className="tfc-display__value" aria-live="polite">
          {displayMain(state)}
        </output>
      </div>

      {state.error !== null ? (
        <p className="tfc-alert" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="tfc-unit-row" aria-label="Display units">
        {chipKind !== null
          ? UNIT_CHOICES[chipKind].map((unit) => (
              <button
                type="button"
                key={unit}
                className="tfc-unit-chip"
                data-active={state.prefs[chipKind] === unit}
                onClick={() => dispatch({ type: "unit", kind: chipKind, unit })}
              >
                {UNIT_LABELS[unit]}
              </button>
            ))
          : null}
      </div>

      <div className="tfc-key-grid">
        <Key label="All clear" tone="action" onPress={() => dispatch({ type: "clear" })}>AC</Key>
        <Key label="Backspace" tone="action" onPress={() => dispatch({ type: "backspace" })}>⌫</Key>
        <Key tone="function" onPress={() => dispatch({ type: "trig", fn: "sin" })}>{state.inv ? "sin⁻¹" : "sin"}</Key>
        <Key tone="function" onPress={() => dispatch({ type: "trig", fn: "cos" })}>{state.inv ? "cos⁻¹" : "cos"}</Key>
        <Key tone="function" onPress={() => dispatch({ type: "trig", fn: "tan" })}>{state.inv ? "tan⁻¹" : "tan"}</Key>

        <Key label="Inverse trigonometry" tone="function" onPress={() => dispatch({ type: "inv" })}>INV</Key>
        <Key tone="function" onPress={() => dispatch({ type: "pi" })}>π</Key>
        <Key label="Square" tone="function" onPress={() => dispatch({ type: "square" })}>x²</Key>
        <Key label="Square root" tone="function" onPress={() => dispatch({ type: "sqrt" })}>√</Key>
        <Key label="Divide" tone="function" onPress={() => dispatch({ type: "op", op: "/" })}>÷</Key>

        {["7", "8", "9"].map((digit) => (
          <Key key={digit} onPress={() => dispatch({ type: "digit", digit })}>{digit}</Key>
        ))}
        <Key label="Feet" tone="unit" onPress={() => dispatch({ type: "ft" })}>FT</Key>
        <Key label="Multiply" tone="function" onPress={() => dispatch({ type: "op", op: "*" })}>×</Key>

        {["4", "5", "6"].map((digit) => (
          <Key key={digit} onPress={() => dispatch({ type: "digit", digit })}>{digit}</Key>
        ))}
        <Key label="Inches" tone="unit" onPress={() => dispatch({ type: "in" })}>IN</Key>
        <Key label="Subtract" tone="function" onPress={() => dispatch({ type: "op", op: "-" })}>−</Key>

        {["1", "2", "3"].map((digit) => (
          <Key key={digit} onPress={() => dispatch({ type: "digit", digit })}>{digit}</Key>
        ))}
        <Key label="Fraction" tone="unit" onPress={() => dispatch({ type: "slash" })}>/</Key>
        <Key label="Add" tone="function" onPress={() => dispatch({ type: "op", op: "+" })}>+</Key>

        <Key onPress={() => dispatch({ type: "digit", digit: "0" })}>0</Key>
        <Key label="Decimal point" onPress={() => dispatch({ type: "dot" })}>.</Key>
        <Key label="Equals" tone="action" wide onPress={() => dispatch({ type: "equals" })}>=</Key>
      </div>

      <p className="tfc-hint">
        Enter measurements in order: 8 <strong>FT</strong> 6 <strong>IN</strong> 1 <strong>/</strong> 2.
      </p>
    </section>
  );
}
