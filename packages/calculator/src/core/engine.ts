/**
 * Keypad state machine for sequential unit-aware calculation.
 *
 * Digits build a segment, then a unit key commits it. For example,
 * `8 [FT] 6 [IN] 1 [/] 2` represents 8' 6-1/2". Operations run from
 * left to right so multi-step measurements stay predictable.
 */

import {
  add,
  CalcError,
  divide,
  inches,
  multiply,
  type Qty,
  scalar,
  square,
  squareRoot,
  subtract,
} from "./quantity";
import { formatFtIn, formatNumber, formatQty } from "./format";
import {
  AREA_UNITS,
  DEFAULT_UNIT_PREFS,
  LINEAR_UNITS,
  type UnitPrefs,
  VOLUME_UNITS,
} from "./units";

export type BinOp = "+" | "-" | "*" | "/";
export type TrigFn = "sin" | "cos" | "tan";

export type CalcKey =
  | { type: "digit"; digit: string }
  | { type: "dot" }
  | { type: "slash" }
  | { type: "ft" }
  | { type: "in" }
  | { type: "op"; op: BinOp }
  | { type: "equals" }
  | { type: "clear" }
  | { type: "backspace" }
  | { type: "trig"; fn: TrigFn }
  | { type: "inv" }
  | { type: "pi" }
  | { type: "square" }
  | { type: "sqrt" }
  | { type: "unit"; kind: "linear" | "area" | "volume"; unit: string };

interface Entry {
  feet: number | null;
  inchesPart: number | null;
  numerator: number | null; // set once "/" is pressed; buffer becomes the denominator
  buffer: string;
}

export interface CalcState {
  entry: Entry | null;
  value: Qty | null; // completed value (committed operand or result)
  // True when `value` is a fresh operand ready to be folded into a pending op
  // (from =, π, x², √, a trig result, or a unit-chip commit) rather than the
  // accumulator echo left behind by pressing an operator.
  operandPending: boolean;
  acc: Qty | null;
  op: BinOp | null;
  prefs: UnitPrefs;
  error: string | null;
  inv: boolean;
  justEvaluated: boolean;
}

export const INITIAL_CALC_STATE: CalcState = {
  entry: null,
  value: null,
  operandPending: false,
  acc: null,
  op: null,
  prefs: DEFAULT_UNIT_PREFS,
  error: null,
  inv: false,
  justEvaluated: false,
};

const OP_SYMBOL: Record<BinOp, string> = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

function freshEntry(): Entry {
  return { feet: null, inchesPart: null, numerator: null, buffer: "" };
}

/** The number segment currently typed (buffer plus any pending fraction). */
function takeSegment(entry: Entry): number | null {
  if (entry.numerator !== null) {
    if (entry.buffer === "") {
      throw new CalcError("Finish the fraction — enter the bottom number");
    }
    const den = Number(entry.buffer);
    if (den === 0) throw new CalcError("Fraction can't have zero on the bottom");
    return entry.numerator / den;
  }
  if (entry.buffer !== "") return Number(entry.buffer);
  return null;
}

function finalizeEntry(entry: Entry): Qty | null {
  const segment = takeSegment(entry);
  if (entry.feet === null && entry.inchesPart === null) {
    return segment === null ? null : scalar(segment);
  }
  const inch = (entry.inchesPart ?? 0) + (segment ?? 0);
  return inches((entry.feet ?? 0) * 12 + inch);
}

function applyOp(a: Qty, op: BinOp, b: Qty): Qty {
  switch (op) {
    case "+":
      return add(a, b);
    case "-":
      return subtract(a, b);
    case "*":
      return multiply(a, b);
    case "/":
      return divide(a, b);
  }
}

const DEG = Math.PI / 180;

function applyTrig(q: Qty, fn: TrigFn, inv: boolean): Qty {
  if (q.kind !== "scalar") {
    throw new CalcError("Angle math needs a plain number of degrees");
  }
  if (inv) {
    if ((fn === "sin" || fn === "cos") && Math.abs(q.value) > 1) {
      throw new CalcError(`Inverse ${fn} needs a number between -1 and 1`);
    }
    const rad =
      fn === "sin"
        ? Math.asin(q.value)
        : fn === "cos"
          ? Math.acos(q.value)
          : Math.atan(q.value);
    return scalar(rad / DEG);
  }
  const rad = q.value * DEG;
  if (fn === "tan" && Math.abs(Math.cos(rad)) < 1e-12) {
    throw new CalcError("Tangent of 90° is undefined");
  }
  const result =
    fn === "sin" ? Math.sin(rad) : fn === "cos" ? Math.cos(rad) : Math.tan(rad);
  return scalar(result);
}

function fail(state: CalcState, error: CalcError): CalcState {
  // Drop the whole pending calculation — recovering mid-chain would just
  // re-trigger the same error on the next keypress.
  return {
    ...state,
    entry: null,
    value: null,
    operandPending: false,
    acc: null,
    op: null,
    error: error.message,
    inv: false,
    justEvaluated: false,
  };
}

export function calcReducer(state: CalcState, key: CalcKey): CalcState {
  if (key.type === "clear") {
    return { ...INITIAL_CALC_STATE, prefs: state.prefs };
  }
  // Any key after an error acknowledges it and continues from the pre-error state.
  if (state.error !== null) {
    state = { ...state, error: null };
  }

  try {
    switch (key.type) {
      case "digit": {
        const entry =
          state.entry === null || state.justEvaluated
            ? freshEntry()
            : { ...state.entry };
        if (entry.buffer.length >= 12) return state;
        entry.buffer += key.digit;
        return {
          ...state,
          entry,
          justEvaluated: false,
          ...(state.justEvaluated
            ? { value: null, operandPending: false }
            : null),
        };
      }

      case "dot": {
        const entry =
          state.entry === null || state.justEvaluated
            ? freshEntry()
            : { ...state.entry };
        if (entry.buffer.includes(".")) return state;
        entry.buffer = entry.buffer === "" ? "0." : entry.buffer + ".";
        return {
          ...state,
          entry,
          justEvaluated: false,
          ...(state.justEvaluated
            ? { value: null, operandPending: false }
            : null),
        };
      }

      case "slash": {
        const entry = state.entry === null ? null : { ...state.entry };
        if (entry === null || entry.buffer === "" || entry.numerator !== null) {
          return state;
        }
        if (entry.buffer.includes(".")) {
          throw new CalcError("Fractions use whole numbers, like 1/2");
        }
        entry.numerator = Number(entry.buffer);
        entry.buffer = "";
        return { ...state, entry };
      }

      case "ft":
      case "in": {
        if (state.entry === null) return state;
        const entry = { ...state.entry };
        const segment = takeSegment(entry);
        if (segment === null) return state;
        if (key.type === "ft") entry.feet = segment;
        else entry.inchesPart = segment;
        entry.numerator = null;
        entry.buffer = "";
        return { ...state, entry };
      }

      case "op": {
        const operand =
          state.entry !== null ? finalizeEntry(state.entry) : state.value;
        if (operand === null) return state;
        let acc = operand;
        if (state.op !== null && state.acc !== null) {
          // A fresh operand — typed (`entry`) or a completed `value` from =,
          // π, x², √, a trig result, or a unit-chip commit — folds into the
          // pending op. A bare operator press (value is just the accumulator
          // echo) only swaps the pending op. Missing this dropped the operand
          // in chains like `2 + π × 3 =` and `2 FT + 3 m + …`.
          const hasFreshOperand = state.entry !== null || state.operandPending;
          acc = hasFreshOperand
            ? applyOp(state.acc, state.op, operand)
            : state.acc;
        }
        return {
          ...state,
          acc,
          op: key.op,
          value: acc,
          entry: null,
          operandPending: false,
          justEvaluated: false,
        };
      }

      case "equals": {
        const operand =
          state.entry !== null ? finalizeEntry(state.entry) : state.value;
        if (operand === null) return state;
        const result =
          state.op !== null && state.acc !== null
            ? applyOp(state.acc, state.op, operand)
            : operand;
        return {
          ...state,
          acc: null,
          op: null,
          value: result,
          entry: null,
          operandPending: true,
          justEvaluated: true,
        };
      }

      case "trig":
      case "square":
      case "sqrt": {
        const operand =
          state.entry !== null ? finalizeEntry(state.entry) : state.value;
        if (operand === null) return state;
        const result =
          key.type === "trig"
            ? applyTrig(operand, key.fn, state.inv)
            : key.type === "square"
              ? square(operand)
              : squareRoot(operand);
        return {
          ...state,
          value: result,
          entry: null,
          operandPending: true,
          inv: false,
        };
      }

      case "inv":
        return { ...state, inv: !state.inv };

      case "pi":
        return {
          ...state,
          entry: null,
          value: scalar(Math.PI),
          operandPending: true,
          justEvaluated: false,
        };

      case "backspace": {
        if (state.entry !== null) {
          const entry = { ...state.entry };
          if (entry.buffer !== "") {
            entry.buffer = entry.buffer.slice(0, -1);
          } else if (entry.numerator !== null) {
            entry.buffer = String(entry.numerator);
            entry.numerator = null;
          } else if (entry.inchesPart !== null) {
            entry.buffer = String(entry.inchesPart);
            entry.inchesPart = null;
          } else if (entry.feet !== null) {
            entry.buffer = String(entry.feet);
            entry.feet = null;
          }
          const emptied =
            entry.buffer === "" &&
            entry.feet === null &&
            entry.inchesPart === null &&
            entry.numerator === null;
          return { ...state, entry: emptied ? null : entry };
        }
        return {
          ...state,
          value: null,
          operandPending: false,
          justEvaluated: false,
        };
      }

      case "unit": {
        // Mid-entry, a unit chip commits the typed number as that unit;
        // on a completed value it just changes the display unit.
        let next = state;
        if (state.entry !== null) {
          const entry = state.entry;
          const hasCompound = entry.feet !== null || entry.inchesPart !== null;
          if (hasCompound || key.kind !== "linear") {
            const committed = finalizeEntry(entry);
            if (committed === null) return state;
            if (!hasCompound && key.kind === "area") {
              next = { ...state, entry: null, operandPending: true, value: { value: committed.value * AREA_UNITS[key.unit as keyof typeof AREA_UNITS].factor, kind: "area" } };
            } else if (!hasCompound && key.kind === "volume") {
              next = { ...state, entry: null, operandPending: true, value: { value: committed.value * VOLUME_UNITS[key.unit as keyof typeof VOLUME_UNITS].factor, kind: "volume" } };
            } else {
              next = { ...state, entry: null, operandPending: true, value: committed };
            }
          } else {
            const segment = takeSegment(entry) ?? 0;
            const factor =
              key.unit === "ft-in"
                ? LINEAR_UNITS.ft.factor
                : LINEAR_UNITS[key.unit as keyof typeof LINEAR_UNITS].factor;
            next = { ...state, entry: null, operandPending: true, value: inches(segment * factor) };
          }
        }
        const prefs = { ...next.prefs };
        if (key.kind === "linear") prefs.linear = key.unit as UnitPrefs["linear"];
        if (key.kind === "area") prefs.area = key.unit as UnitPrefs["area"];
        if (key.kind === "volume") prefs.volume = key.unit as UnitPrefs["volume"];
        return { ...next, prefs };
      }
    }
  } catch (error) {
    if (error instanceof CalcError) return fail(state, error);
    throw error;
  }
  return state;
}

/** What the big display line should read. */
export function displayMain(state: CalcState): string {
  if (state.entry !== null) {
    const entry = state.entry;
    const parts: string[] = [];
    if (entry.feet !== null) parts.push(`${formatNumber(entry.feet)}'`);
    if (entry.inchesPart !== null) parts.push(`${formatNumber(entry.inchesPart)}"`);
    if (entry.numerator !== null) {
      parts.push(`${entry.numerator}/${entry.buffer}`);
    } else if (entry.buffer !== "") {
      parts.push(entry.buffer);
    }
    return parts.length > 0 ? parts.join(" ") : "0";
  }
  if (state.value !== null) return formatQty(state.value, state.prefs);
  return "0";
}

/** The small pending-operation line, e.g. `8' 6" +`. */
export function displaySub(state: CalcState): string {
  if (state.op !== null && state.acc !== null) {
    return `${formatQty(state.acc, state.prefs)} ${OP_SYMBOL[state.op]}`;
  }
  return "";
}

/**
 * The physical keyboard has one `/`, but the calculator needs both a fraction
 * slash and a divide operator. Decide which a `/` press means from the entry
 * state:
 *
 * - It's a fraction slash only when it can actually start a fraction — a whole
 *   number is mid-entry (non-empty buffer, no decimal, no fraction already
 *   started) — AND either the entry is a compound measurement (`8' 6" 1/2`, so
 *   the fraction completes the inches) or nothing is chained yet (a standalone
 *   `1/2`).
 * - Otherwise it's the divide operator. In particular, once a binary op is
 *   pending, `/` after a bare number divides the running total — `8 + 6 / 2 =`
 *   is the chain `(8 + 6) ÷ 2 = 7`, not `8 + (6/2) = 11`.
 */
export function slashMeansFraction(state: CalcState): boolean {
  const entry = state.entry;
  if (entry === null) return false;
  if (entry.buffer === "" || entry.numerator !== null) return false;
  if (entry.buffer.includes(".")) return false;
  const isCompound = entry.feet !== null || entry.inchesPart !== null;
  const opPending = state.op !== null;
  return isCompound || !opPending;
}

export { formatFtIn };
