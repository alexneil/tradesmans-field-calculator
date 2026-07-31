import { describe, expect, it } from "vitest";

import {
  add,
  CalcError,
  divide,
  inches,
  multiply,
  scalar,
  square,
  squareRoot,
  subtract,
} from "./quantity";
import { formatFtIn, formatNumber, formatQty } from "./format";
import { parseLength, parseLengthResult, parseNumber } from "./parse-length";
import {
  calcReducer,
  type CalcKey,
  type CalcState,
  displayMain,
  displaySub,
  INITIAL_CALC_STATE,
  slashMeansFraction,
} from "./engine";
import {
  solveArc,
  solveCircle,
  solvePolygon,
  solveRightTriangle,
} from "./geometry";

describe("quantity arithmetic", () => {
  it("adds matching kinds", () => {
    expect(add(inches(102), inches(42))).toEqual(inches(144));
    expect(add(scalar(2), scalar(3))).toEqual(scalar(5));
  });

  it("rejects mixed-kind addition with contractor language", () => {
    expect(() => add(inches(12), scalar(3))).toThrow(
      "Can't add a length and a plain number",
    );
  });

  it("multiplies lengths into areas and volumes", () => {
    expect(multiply(inches(120), inches(120))).toEqual({
      value: 14400,
      kind: "area",
    });
    expect(multiply({ value: 14400, kind: "area" }, inches(12)).kind).toBe(
      "volume",
    );
    expect(multiply(inches(120), scalar(2))).toEqual(inches(240));
  });

  it("rejects past-cubic multiplication", () => {
    expect(() =>
      multiply({ value: 1, kind: "area" }, { value: 1, kind: "area" }),
    ).toThrow(/past cubic/);
  });

  it("divides down dimensions", () => {
    expect(divide({ value: 14400, kind: "area" }, inches(120))).toEqual(
      inches(120),
    );
    expect(divide(inches(120), inches(12))).toEqual(scalar(10));
    expect(() => divide(inches(1), { value: 1, kind: "area" })).toThrow(
      CalcError,
    );
    expect(() => divide(scalar(1), scalar(0))).toThrow("Can't divide by zero");
  });

  it("squares and square-roots across kinds", () => {
    expect(square(inches(12))).toEqual({ value: 144, kind: "area" });
    expect(squareRoot({ value: 144, kind: "area" })).toEqual(inches(12));
    expect(squareRoot(scalar(9))).toEqual(scalar(3));
    expect(() => squareRoot(inches(9))).toThrow(CalcError);
    expect(() => subtract(inches(1), scalar(1))).toThrow(CalcError);
  });
});

describe("formatFtIn", () => {
  it("formats compound feet-inch-fraction", () => {
    expect(formatFtIn(102.5)).toBe(`8' 6-1/2"`);
    expect(formatFtIn(96)).toBe(`8' 0"`);
    expect(formatFtIn(6.5)).toBe(`6-1/2"`);
    expect(formatFtIn(0.5625)).toBe(`9/16"`);
    expect(formatFtIn(0)).toBe(`0"`);
  });

  it("reduces fractions", () => {
    expect(formatFtIn(6 + 8 / 16)).toBe(`6-1/2"`);
    expect(formatFtIn(6 + 4 / 16)).toBe(`6-1/4"`);
  });

  it("carries when rounding crosses a foot", () => {
    expect(formatFtIn(11.999)).toBe(`1' 0"`);
    expect(formatFtIn(143.99)).toBe(`12' 0"`);
  });

  it("handles negatives", () => {
    expect(formatFtIn(-102.5)).toBe(`-8' 6-1/2"`);
  });

  it("drops the sign when a tiny negative rounds to zero", () => {
    expect(formatFtIn(-0.001)).toBe(`0"`);
    expect(formatFtIn(-0.3)).toBe(`-5/16"`); // a real negative keeps its sign
  });

  it("formats decimal displays without float dust", () => {
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatNumber(1234.5)).toBe("1,234.5");
  });

  it("formats quantities per unit prefs", () => {
    const prefs = { linear: "m", area: "sqft", volume: "cuyd" } as const;
    expect(formatQty(inches(1000 / 25.4), prefs)).toBe("1 m");
    expect(formatQty({ value: 46656, kind: "volume" }, prefs)).toBe("1 cu yd");
    expect(formatQty({ value: 288, kind: "area" }, prefs)).toBe("2 sq ft");
  });
});

describe("parseLength", () => {
  const cases: Array<[string, number]> = [
    [`8' 6-1/2"`, 102.5],
    [`8'6-1/2"`, 102.5],
    [`8'-6"`, 102], // architectural feet-dash-inch
    [`8'-6-1/2"`, 102.5],
    ["8ft 6in", 102],
    ["8 6 1/2", 102.5],
    ["2 ft 6 in 1/2", 30.5], // fraction folds into an explicit inches segment
    [`6" 1/2`, 6.5],
    ["8 6", 102],
    ["24", 288], // bare number = feet
    ["8.5'", 102],
    ["8.5", 102],
    [`102.5"`, 102.5],
    ["6 1/2", 6.5], // mixed number = inches
    ["3/8", 0.375],
    ["1 yd", 36],
    ["2.6m", 2.6 * (1000 / 25.4)],
    ["260 cm", 2.6 * (1000 / 25.4)],
    ["2600mm", 2.6 * (1000 / 25.4)],
    [`6"`, 6],
    ["6 in", 6],
    // Full unit words must not be shadowed by their short aliases.
    ["6 inch", 6],
    ["6 inches", 6],
    ["8 feet", 96],
    ["8 foot", 96],
    ["2 yards", 72],
    ["2 yard", 72],
    ["3 meters", 3 * (1000 / 25.4)],
    ["0", 0],
  ];

  for (const [input, expected] of cases) {
    it(`parses ${JSON.stringify(input)} -> ${expected} in`, () => {
      expect(parseLength(input)).toBeCloseTo(expected, 9);
    });
  }

  it("returns null on blank", () => {
    expect(parseLength("")).toBeNull();
    expect(parseLength("   ")).toBeNull();
  });

  it("rejects garbage, negatives, and bad compounds", () => {
    expect(() => parseLength("abc")).toThrow(CalcError);
    expect(() => parseLength("-8'")).toThrow(/negative/);
    expect(() => parseLength("2m 6in")).toThrow(/single number/);
    expect(() => parseLength(`6" 8'`)).toThrow(CalcError);
    expect(() => parseLength("1/0")).toThrow(/zero on the bottom/);
  });

  it("parses plain numbers for angles", () => {
    expect(parseNumber("36.87")).toBeCloseTo(36.87);
    expect(parseNumber("")).toBeNull();
    expect(() => parseNumber("12x")).toThrow(CalcError);
  });
});

describe("parseLengthResult", () => {
  it("returns inches on success", () => {
    expect(parseLengthResult(`8' 6-1/2"`)).toEqual({
      inches: 102.5,
      error: null,
    });
  });

  it("returns a message instead of throwing on bad input", () => {
    const bad = parseLengthResult("abc");
    expect(bad.inches).toBeNull();
    expect(bad.error).toMatch(/Couldn't read/);
  });

  it("returns null inches and no error on blank", () => {
    expect(parseLengthResult("  ")).toEqual({ inches: null, error: null });
  });
});

function press(keys: CalcKey[], from: CalcState = INITIAL_CALC_STATE): CalcState {
  return keys.reduce(calcReducer, from);
}

function type(sequence: string): CalcKey[] {
  // Compact key script: digits, ".", "/" fraction, "f" ft, "i" in,
  // "+-*x÷" ops, "=" equals.
  const keys: CalcKey[] = [];
  for (const ch of sequence) {
    if (/\d/.test(ch)) keys.push({ type: "digit", digit: ch });
    else if (ch === ".") keys.push({ type: "dot" });
    else if (ch === "/") keys.push({ type: "slash" });
    else if (ch === "f") keys.push({ type: "ft" });
    else if (ch === "i") keys.push({ type: "in" });
    else if (ch === "+") keys.push({ type: "op", op: "+" });
    else if (ch === "-") keys.push({ type: "op", op: "-" });
    else if (ch === "x") keys.push({ type: "op", op: "*" });
    else if (ch === "÷") keys.push({ type: "op", op: "/" });
    else if (ch === "=") keys.push({ type: "equals" });
    else throw new Error(`bad key script char ${ch}`);
  }
  return keys;
}

describe("calc engine", () => {
  it("enters compound feet-inch-fraction and adds", () => {
    // 8' 6" + 3' 6" = 12' 0"
    const state = press(type("8f6i+3f6i="));
    expect(state.value).toEqual(inches(144));
    expect(displayMain(state)).toBe(`12' 0"`);
  });

  it("handles fraction segments attached to inches", () => {
    // 8' 6" 1/2 + 1/2 (bare fraction after in/ft = inches) = wait: second operand bare fraction = scalar -> error
    const state = press(type("8f6i1/2="));
    expect(state.value).toEqual(inches(102.5));
    expect(displayMain(state)).toBe(`8' 6-1/2"`);
  });

  it("treats a bare fraction as a scalar", () => {
    const state = press(type("1/2="));
    expect(state.value).toEqual(scalar(0.5));
  });

  it("shows entry as typed mid-entry", () => {
    expect(displayMain(press(type("8f6")))).toBe(`8' 6`);
    expect(displayMain(press(type("8f6i1/")))).toBe(`8' 6" 1/`);
  });

  it("is a chain calculator (no precedence)", () => {
    // Operations evaluate left to right: (2 + 3) * 4 = 20.
    const state = press(type("2+3x4="));
    expect(state.value).toEqual(scalar(20));
  });

  it("folds a value operand (π) into a pending op before swapping", () => {
    // 2 + π × 3 = must be (2 + π) × 3, not 2 × 3. The middle operand comes
    // from `value` (not a typed entry), so the pending + has to apply.
    const state = press([
      ...type("2+"),
      { type: "pi" },
      { type: "op", op: "*" },
      ...type("3="),
    ]);
    expect(state.value?.value).toBeCloseTo((2 + Math.PI) * 3);
  });

  it("folds a function result operand into a pending op", () => {
    // 2 + √9 × 3 = -> (2 + 3) × 3 = 15
    const state = press([
      ...type("2+9"),
      { type: "sqrt" },
      { type: "op", op: "*" },
      ...type("3="),
    ]);
    expect(state.value).toEqual(scalar(15));
  });

  it("folds a unit-chip-committed operand into a pending op", () => {
    // 2 FT + 3 [m chip] + 1 FT = -> 24" + 3m + 12", all linear. Pressing the
    // second + must fold the chip-committed 3m into the pending +, not drop it.
    const IN_PER_M = 1000 / 25.4;
    const state = press([
      ...type("2f+3"),
      { type: "unit", kind: "linear", unit: "m" },
      ...type("+1f="),
    ]);
    expect(state.value?.kind).toBe("linear");
    expect(state.value?.value).toBeCloseTo(24 + 3 * IN_PER_M + 12);
  });

  it("still treats a lone operator press as a bare op swap", () => {
    // 2 + × 3 = -> the × replaces the pending +, giving 2 × 3 = 6
    const state = press(type("2+x3="));
    expect(state.value).toEqual(scalar(6));
  });

  it("multiplies lengths into area and divides back", () => {
    const area = press(type("10fx10f="));
    expect(area.value).toEqual({ value: 14400, kind: "area" });
    expect(displayMain(area)).toBe("100 sq ft");

    const back = press(type("÷4f="), { ...area, justEvaluated: false });
    expect(back.value).toEqual(inches(300));
    expect(displayMain(back)).toBe(`25' 0"`);
  });

  it("computes volume for a concrete pour and shows cubic units", () => {
    // 20' x 10' x 6" = 100 cu ft
    const state = press(type("20fx10fx6i="));
    expect(state.value?.kind).toBe("volume");
    expect(state.value?.value).toBeCloseTo(172800);
    expect(displayMain(state)).toBe("100 cu ft");
    const inYards = calcReducer(state, {
      type: "unit",
      kind: "volume",
      unit: "cuyd",
    });
    expect(displayMain(inYards)).toBe("3.7037 cu yd");
  });

  it("surfaces mixed-kind errors and recovers on next key", () => {
    const state = press(type("5f+3="));
    expect(state.error).toBe("Can't add a length and a plain number");
    const recovered = press(type("2+2="), state);
    expect(recovered.error).toBeNull();
    expect(recovered.value).toEqual(scalar(4));
  });

  it("does trig in degrees with inverse toggle", () => {
    const tan = press([...type("45"), { type: "trig", fn: "tan" }]);
    expect(tan.value?.value).toBeCloseTo(1);

    const atan = press([
      ...type("1"),
      { type: "inv" },
      { type: "trig", fn: "tan" },
    ]);
    expect(atan.value?.value).toBeCloseTo(45);
    expect(atan.inv).toBe(false); // inverse resets after use

    const bad = press([...type("2"), { type: "inv" }, { type: "trig", fn: "sin" }]);
    expect(bad.error).toMatch(/between -1 and 1/);

    const undef = press([...type("90"), { type: "trig", fn: "tan" }]);
    expect(undef.error).toMatch(/undefined/);
  });

  it("rejects trig on lengths", () => {
    const state = press([...type("5f"), { type: "equals" }, { type: "trig", fn: "sin" }]);
    expect(state.error).toBe("Angle math needs a plain number of degrees");
  });

  it("squares a length into an area and roots it back", () => {
    const squared = press([...type("12f"), { type: "square" }]);
    expect(squared.value).toEqual({ value: 20736, kind: "area" });
    const rooted = calcReducer(squared, { type: "sqrt" });
    expect(rooted.value).toEqual(inches(144));
  });

  it("converts display units via chips on a completed value", () => {
    const state = press(type("3f="));
    const inYd = calcReducer(state, { type: "unit", kind: "linear", unit: "yd" });
    expect(displayMain(inYd)).toBe("1 yd");
    const inM = calcReducer(inYd, { type: "unit", kind: "linear", unit: "m" });
    expect(displayMain(inM)).toBe("0.9144 m");
  });

  it("commits a bare number as a unit when a chip is tapped mid-entry", () => {
    const state = press(type("2.6"));
    const metric = calcReducer(state, { type: "unit", kind: "linear", unit: "m" });
    expect(metric.value?.kind).toBe("linear");
    expect(metric.value?.value).toBeCloseTo(2.6 * (1000 / 25.4));
    // and 2.6 m + 1' works
    const sum = press(type("+1f="), metric);
    expect(sum.value?.value).toBeCloseTo(2.6 * (1000 / 25.4) + 12);
  });

  it("backspace unwinds segments in reverse order", () => {
    let state = press(type("8f6i1/2"));
    state = calcReducer(state, { type: "backspace" }); // drop denominator
    expect(displayMain(state)).toBe(`8' 6" 1/`);
    state = calcReducer(state, { type: "backspace" }); // 1/ -> buffer "1"
    state = calcReducer(state, { type: "backspace" }); // buffer "1" -> ""
    state = calcReducer(state, { type: "backspace" }); // inches 6 -> buffer "6"
    expect(displayMain(state)).toBe(`8' 6`);
  });

  it("shows the pending operation line", () => {
    const state = press(type("8f6i+"));
    expect(displaySub(state)).toBe(`8' 6" +`);
  });

  it("clears everything but unit prefs", () => {
    let state = press(type("3f="));
    state = calcReducer(state, { type: "unit", kind: "linear", unit: "yd" });
    state = calcReducer(state, { type: "clear" });
    expect(state.value).toBeNull();
    expect(state.prefs.linear).toBe("yd");
    expect(displayMain(state)).toBe("0");
  });

  it("starts a fresh entry after equals", () => {
    const state = press(type("2+2=5="));
    expect(state.value).toEqual(scalar(5));
  });

  it("uses pi as an operand", () => {
    const state = press([...type("2x"), { type: "pi" }, { type: "equals" }]);
    expect(state.value?.value).toBeCloseTo(2 * Math.PI);
  });
});

describe("slashMeansFraction (keyboard / disambiguation)", () => {
  it("is a fraction for a standalone whole number with nothing chained", () => {
    expect(slashMeansFraction(press(type("6")))).toBe(true);
  });

  it("is a fraction while completing a compound measurement", () => {
    // 8' 6" then a digit -> the / finishes the inches as 6-1/…"
    expect(slashMeansFraction(press(type("8f6i1")))).toBe(true);
    // even with a pending op: 5' + 6" 1/2
    expect(slashMeansFraction(press(type("5f+6i1")))).toBe(true);
  });

  it("is divide for a bare number once a binary op is pending", () => {
    // 8 + 6 / 2 must chain-divide to (8+6)/2, so / here is the operator
    expect(slashMeansFraction(press(type("8+6")))).toBe(false);
  });

  it("is divide when no fraction could be started", () => {
    expect(slashMeansFraction(INITIAL_CALC_STATE)).toBe(false); // nothing typed
    expect(slashMeansFraction(press(type("10f")))).toBe(false); // buffer empty after FT
    expect(slashMeansFraction(press(type("8f=")))).toBe(false); // completed value, no entry
    expect(slashMeansFraction(press(type("2.5")))).toBe(false); // decimals aren't numerators
    expect(slashMeansFraction(press(type("6i1/2")))).toBe(false); // fraction already entered
  });

  it("the resulting divide chain evaluates as (8 + 6) / 2 = 7", () => {
    // With slashMeansFraction=false the keyboard handler dispatches op "/",
    // so the chain is (8 + 6) / 2 = 7, not 8 + (6/2) = 11.
    const divided = press([
      ...type("8+6"),
      { type: "op", op: "/" },
      ...type("2="),
    ]);
    expect(divided.value).toEqual(scalar(7));
  });
});

describe("geometry", () => {
  it("solves a 3-4-5 right triangle from rise and run", () => {
    const t = solveRightTriangle({ rise: 36, run: 48 });
    expect(t.diagonal).toBeCloseTo(60);
    expect(t.angleDeg).toBeCloseTo(36.8699, 3);
    expect(t.slopePct).toBeCloseTo(75);
    expect(t.areaSqIn).toBeCloseTo(864);
  });

  it("solves from diagonal and angle", () => {
    const t = solveRightTriangle({ diagonal: 60, angleDeg: 36.8699 });
    expect(t.rise).toBeCloseTo(36, 3);
    expect(t.run).toBeCloseTo(48, 3);
  });

  it("solves from rise and diagonal / run and angle", () => {
    expect(solveRightTriangle({ rise: 36, diagonal: 60 }).run).toBeCloseTo(48);
    expect(solveRightTriangle({ run: 48, angleDeg: 36.8699 }).rise).toBeCloseTo(
      36,
      3,
    );
  });

  it("rejects wrong value counts and impossible triangles", () => {
    expect(() => solveRightTriangle({ rise: 36 })).toThrow(/exactly two/);
    expect(() =>
      solveRightTriangle({ rise: 36, run: 48, diagonal: 60 }),
    ).toThrow(/exactly two/);
    expect(() => solveRightTriangle({ rise: 60, diagonal: 36 })).toThrow(
      /longer than the rise/,
    );
    expect(() => solveRightTriangle({ rise: 36, angleDeg: 95 })).toThrow(
      /less than 90/,
    );
  });

  it("solves circles from any single input", () => {
    const fromRadius = solveCircle({ radius: 12 });
    expect(fromRadius.circumference).toBeCloseTo(75.398, 2);
    expect(fromRadius.areaSqIn).toBeCloseTo(452.389, 2);
    expect(solveCircle({ diameter: 24 }).radius).toBe(12);
    expect(
      solveCircle({ circumference: 2 * Math.PI * 12 }).radius,
    ).toBeCloseTo(12);
    expect(() => solveCircle({})).toThrow(/exactly one/);
    expect(() => solveCircle({ radius: 12, diameter: 24 })).toThrow(
      /exactly one/,
    );
  });

  it("solves arcs", () => {
    const arc = solveArc(120, 90);
    expect(arc.arcLength).toBeCloseTo(188.4956, 3);
    expect(arc.chordLength).toBeCloseTo(169.7056, 3);
    expect(arc.riseHeight).toBeCloseTo(120 * (1 - Math.SQRT1_2), 3);
    expect(() => solveArc(120, 0)).toThrow(CalcError);
  });

  it("solves regular polygons", () => {
    const hex = solvePolygon({ sides: 6, sideLength: 12 });
    expect(hex.radius).toBeCloseTo(12);
    expect(hex.perimeter).toBe(72);
    expect(hex.areaSqIn).toBeCloseTo(374.123, 2);
    expect(hex.interiorAngleDeg).toBe(120);
    expect(hex.centralAngleDeg).toBe(60);

    const fromRadius = solvePolygon({ sides: 6, radius: 12 });
    expect(fromRadius.sideLength).toBeCloseTo(12);

    expect(() => solvePolygon({ sides: 2, sideLength: 12 })).toThrow(
      /at least 3/,
    );
    expect(() => solvePolygon({ sides: 6 })).toThrow(/just one/);
    expect(() =>
      solvePolygon({ sides: 6, sideLength: 12, radius: 12 }),
    ).toThrow(/just one/);
  });

  it("rejects a non-integer side count distinctly from too-few sides", () => {
    expect(() => solvePolygon({ sides: 6.5, sideLength: 12 })).toThrow(
      /whole number/,
    );
    expect(() => solvePolygon({ sides: 2, sideLength: 12 })).toThrow(
      /at least 3/,
    );
  });

  it("exposes apothem and radius for the flats/height display split", () => {
    // Even n: true across-flats span is apothem*2.
    const hex = solvePolygon({ sides: 6, sideLength: 12 });
    expect(hex.apothem * 2).toBeCloseTo(20.785, 2);
    // Odd n has no parallel flats; the useful span is apothem + circumradius,
    // which equals the equilateral-triangle height 12*(√3/2).
    const tri = solvePolygon({ sides: 3, sideLength: 12 });
    expect(tri.apothem + tri.radius).toBeCloseTo(10.392, 2);
    const pent = solvePolygon({ sides: 5, sideLength: 12 });
    expect(pent.apothem + pent.radius).toBeCloseTo(18.466, 2);
  });
});
