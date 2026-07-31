/**
 * Dimensional quantity arithmetic for field measurements.
 *
 * Canonical storage: linear = inches, area = square inches,
 * volume = cubic inches, scalar = unitless. All dimension rules
 * (length × length = area, etc.) live here so the keypad engine
 * and the solvers share one source of truth.
 */

export type Kind = "scalar" | "linear" | "area" | "volume";

export interface Qty {
  value: number;
  kind: Kind;
}

/** Errors surfaced directly to the contractor — keep the language plain. */
export class CalcError extends Error {}

const KIND_LABEL: Record<Kind, string> = {
  scalar: "a plain number",
  linear: "a length",
  area: "an area",
  volume: "a volume",
};

export function qty(value: number, kind: Kind = "scalar"): Qty {
  return { value, kind };
}

export function scalar(value: number): Qty {
  return { value, kind: "scalar" };
}

export function inches(value: number): Qty {
  return { value, kind: "linear" };
}

function assertFinite(value: number): number {
  if (!Number.isFinite(value)) {
    throw new CalcError("That number is too big to work with");
  }
  return value;
}

export function add(a: Qty, b: Qty): Qty {
  if (a.kind !== b.kind) {
    throw new CalcError(
      `Can't add ${KIND_LABEL[a.kind]} and ${KIND_LABEL[b.kind]}`,
    );
  }
  return { value: assertFinite(a.value + b.value), kind: a.kind };
}

export function subtract(a: Qty, b: Qty): Qty {
  if (a.kind !== b.kind) {
    throw new CalcError(
      `Can't subtract ${KIND_LABEL[b.kind]} from ${KIND_LABEL[a.kind]}`,
    );
  }
  return { value: assertFinite(a.value - b.value), kind: a.kind };
}

const DIM: Record<Kind, number> = { scalar: 0, linear: 1, area: 2, volume: 3 };
const KIND_BY_DIM: Kind[] = ["scalar", "linear", "area", "volume"];

export function multiply(a: Qty, b: Qty): Qty {
  const dim = DIM[a.kind] + DIM[b.kind];
  if (dim > 3) {
    throw new CalcError(
      `Can't multiply ${KIND_LABEL[a.kind]} by ${KIND_LABEL[b.kind]} — that goes past cubic`,
    );
  }
  return { value: assertFinite(a.value * b.value), kind: KIND_BY_DIM[dim]! };
}

export function divide(a: Qty, b: Qty): Qty {
  if (b.value === 0) {
    throw new CalcError("Can't divide by zero");
  }
  const dim = DIM[a.kind] - DIM[b.kind];
  if (dim < 0) {
    throw new CalcError(
      `Can't divide ${KIND_LABEL[a.kind]} by ${KIND_LABEL[b.kind]}`,
    );
  }
  return { value: assertFinite(a.value / b.value), kind: KIND_BY_DIM[dim]! };
}

export function square(a: Qty): Qty {
  return multiply(a, a);
}

export function squareRoot(a: Qty): Qty {
  if (a.value < 0) {
    throw new CalcError("Can't take the square root of a negative number");
  }
  if (a.kind === "scalar") return { value: Math.sqrt(a.value), kind: "scalar" };
  if (a.kind === "area") return { value: Math.sqrt(a.value), kind: "linear" };
  throw new CalcError(
    `Square root works on a plain number or an area, not ${KIND_LABEL[a.kind]}`,
  );
}
