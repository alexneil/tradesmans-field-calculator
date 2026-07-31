/**
 * Parse a typed measurement into canonical inches.
 *
 * Accepts the ways contractors actually write lengths:
 *   8' 6-1/2"   8ft 6in   8 6 1/2   102.5"   8.5'   6 1/2   3/8   2.6m   260 cm   10 yd
 *
 * Bare-number rules (no units given):
 *   - single whole/decimal number        -> feet   ("24" = 24')
 *   - number containing a fraction part  -> inches ("6 1/2" = 6-1/2")
 *   - two numbers                        -> feet + inches ("8 6" = 8' 6")
 *   - three where the last is a fraction -> feet + inches + fraction
 */

import { CalcError } from "./quantity";

const UNIT_FACTORS: Record<string, number> = {
  "'": 12,
  "′": 12,
  ft: 12,
  feet: 12,
  foot: 12,
  '"': 1,
  "″": 1,
  in: 1,
  inch: 1,
  inches: 1,
  yd: 36,
  yds: 36,
  yard: 36,
  yards: 36,
  m: 1000 / 25.4,
  meter: 1000 / 25.4,
  meters: 1000 / 25.4,
  metre: 1000 / 25.4,
  metres: 1000 / 25.4,
  cm: 10 / 25.4,
  mm: 1 / 25.4,
};

const METRIC_OR_YD = new Set(["yd", "m", "cm", "mm"]);

interface Segment {
  value: number;
  hasFraction: boolean;
  unit: string | null; // normalized: ft | in | yd | m | cm | mm
}

function normalizeUnit(raw: string): string {
  const u = raw.toLowerCase();
  if (u === "'" || u === "′" || u.startsWith("f")) return "ft";
  if (u === '"' || u === "″" || u.startsWith("i")) return "in";
  if (u.startsWith("y")) return "yd";
  if (u === "cm") return "cm";
  if (u === "mm") return "mm";
  return "m";
}

// Unit alternatives are ordered longest-first within each family so a short
// alias never shadows a longer word it prefixes — otherwise `inches` matches
// `in` and leaves `ches` as junk. Same guard for `yd`/`yards`, `m`/`meters`.
const TOKEN_RE =
  /(\d+(?:\.\d+)?|\.\d+)\s*\/\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?|\.\d+)|(feet|foot|ft|inches|inch|in|yards|yard|yds|yd|meters|metres|meter|metre|mm|cm|m|'|"|′|″)|(\S)/gi;

/**
 * Returns canonical inches, or null for blank input.
 * Throws CalcError with a contractor-readable message on bad input.
 */
export function parseLength(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === "") return null;
  if (trimmed.startsWith("-")) {
    throw new CalcError("Measurements can't be negative");
  }

  // Every internal dash here is a separator, never a minus: a fraction dash
  // ("6-1/2") or a feet-inch dash ("8'-6\""). A leading "-" was rejected above
  // and there's no subtraction, so normalize all dashes to spaces.
  const prepared = trimmed.replace(/-/g, " ");

  const badInput = new CalcError(
    `Couldn't read "${trimmed}" — try 8' 6-1/2", 102.5", or 2.6m`,
  );

  const segments: Segment[] = [];
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(prepared)) !== null) {
    const [, fracNum, fracDen, number, unit, junk] = match;
    if (junk !== undefined) throw badInput;
    if (fracNum !== undefined) {
      const den = Number(fracDen);
      if (den === 0) throw new CalcError("Fraction can't have zero on the bottom");
      const fraction = Number(fracNum) / den;
      const prev = segments[segments.length - 1];
      if (prev && (prev.unit === null || prev.unit === "in") && !prev.hasFraction) {
        // Mixed number: "6 1/2" or "6 in 1/2" -> one segment worth 6.5
        prev.value += fraction;
        prev.hasFraction = true;
      } else {
        segments.push({ value: fraction, hasFraction: true, unit: null });
      }
    } else if (number !== undefined) {
      segments.push({ value: Number(number), hasFraction: false, unit: null });
    } else if (unit !== undefined) {
      const prev = segments[segments.length - 1];
      if (!prev || prev.unit !== null) throw badInput;
      prev.unit = normalizeUnit(unit);
    }
  }
  if (segments.length === 0) throw badInput;

  // Metric/yard entries must stand alone — no "2m 6 in" compounds.
  const hasMetric = segments.some((s) => s.unit !== null && METRIC_OR_YD.has(s.unit));
  if (hasMetric && segments.length > 1) {
    throw new CalcError("Enter metric or yard measurements as a single number");
  }

  // Resolve units for bare segments.
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg === undefined) throw badInput;
    if (seg.unit !== null) continue;
    const prev = i > 0 ? segments[i - 1] : null;
    if (seg.hasFraction) {
      seg.unit = "in";
    } else if (prev && prev.unit === "ft") {
      seg.unit = "in";
    } else if (i === 0) {
      seg.unit = "ft";
    } else {
      throw badInput;
    }
  }

  // Sanity: reject "6 in 8 ft" style out-of-order compounds.
  const order = ["ft", "in"];
  let lastIndex = -1;
  for (const seg of segments) {
    const idx = order.indexOf(seg.unit as string);
    if (idx === -1) continue;
    if (idx <= lastIndex) throw badInput;
    lastIndex = idx;
  }

  let total = 0;
  for (const seg of segments) {
    const factor = UNIT_FACTORS[seg.unit as string];
    if (factor === undefined) throw badInput;
    total += seg.value * factor;
  }
  return total;
}

export interface ParseLengthResult {
  inches: number | null;
  error: string | null;
}

/**
 * parseLength wrapped for UI use: catches CalcError into a message instead of
 * throwing, so callers get one parse result to both preview and consume.
 */
export function parseLengthResult(input: string): ParseLengthResult {
  try {
    return { inches: parseLength(input), error: null };
  } catch (error) {
    if (error instanceof CalcError) return { inches: null, error: error.message };
    throw error;
  }
}

/** Parse a plain decimal (angles, counts). Returns null for blank. */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === "") return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    throw new CalcError(`Couldn't read "${trimmed}" as a number`);
  }
  return value;
}
