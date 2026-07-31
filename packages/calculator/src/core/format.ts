/**
 * Display formatting for construction measurements.
 * Fractions round to the nearest 1/16 and reduce (8/16 -> 1/2).
 */

import type { Qty } from "./quantity";
import {
  AREA_UNITS,
  LINEAR_UNITS,
  VOLUME_UNITS,
  type UnitPrefs,
} from "./units";

export const FRACTION_DENOM = 16;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Format a length in canonical inches as feet-inch-fraction, e.g. 8' 6-1/2". */
export function formatFtIn(
  totalInches: number,
  denom: number = FRACTION_DENOM,
): string {
  // Round to the nearest 1/denom first so carries (11.99" -> 1') work out.
  const ticks = Math.round(Math.abs(totalInches) * denom);
  // Take the sign from the rounded value, not the raw input, so a tiny
  // negative that rounds to zero (-0.001") reads as 0", not -0".
  const sign = totalInches < 0 && ticks > 0 ? "-" : "";
  const feet = Math.floor(ticks / (12 * denom));
  const remTicks = ticks - feet * 12 * denom;
  const wholeInches = Math.floor(remTicks / denom);
  let numerator = remTicks - wholeInches * denom;
  let reducedDenom = denom;
  if (numerator > 0) {
    const g = gcd(numerator, denom);
    numerator /= g;
    reducedDenom = denom / g;
  }

  const inchPart =
    numerator > 0
      ? wholeInches > 0
        ? `${wholeInches}-${numerator}/${reducedDenom}"`
        : `${numerator}/${reducedDenom}"`
      : `${wholeInches}"`;

  if (feet > 0) return `${sign}${feet}' ${inchPart}`;
  return `${sign}${inchPart}`;
}

const NUMBER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});

export function formatNumber(value: number): string {
  // Snap floating point dust (0.30000000000000004 -> 0.3) before formatting.
  const snapped = Math.abs(value) < 1e12 ? Math.round(value * 1e8) / 1e8 : value;
  return NUMBER_FORMAT.format(snapped);
}

/** Format a quantity using the calculator's per-kind display units. */
export function formatQty(q: Qty, prefs: UnitPrefs): string {
  switch (q.kind) {
    case "scalar":
      return formatNumber(q.value);
    case "linear": {
      if (prefs.linear === "ft-in") return formatFtIn(q.value);
      const unit = LINEAR_UNITS[prefs.linear];
      return `${formatNumber(q.value / unit.factor)} ${unit.label}`;
    }
    case "area": {
      const unit = AREA_UNITS[prefs.area];
      return `${formatNumber(q.value / unit.factor)} ${unit.label}`;
    }
    case "volume": {
      const unit = VOLUME_UNITS[prefs.volume];
      return `${formatNumber(q.value / unit.factor)} ${unit.label}`;
    }
  }
}
