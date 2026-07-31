/**
 * Unit tables for measurement calculations.
 * Factors convert FROM the unit TO the canonical unit
 * (inches, sq inches, cu inches, pounds).
 */

import type { Kind } from "./quantity";

const IN_PER_M = 1000 / 25.4;

export const LINEAR_UNITS = {
  "ft-in": { factor: 12, label: "ft-in" }, // display composite; factor unused for formatting
  ft: { factor: 12, label: "ft" },
  in: { factor: 1, label: "in" },
  yd: { factor: 36, label: "yd" },
  m: { factor: IN_PER_M, label: "m" },
  cm: { factor: IN_PER_M / 100, label: "cm" },
  mm: { factor: IN_PER_M / 1000, label: "mm" },
} as const;

export const AREA_UNITS = {
  sqft: { factor: 144, label: "sq ft" },
  sqin: { factor: 1, label: "sq in" },
  sqyd: { factor: 1296, label: "sq yd" },
  sqm: { factor: IN_PER_M * IN_PER_M, label: "sq m" },
} as const;

export const VOLUME_UNITS = {
  cuyd: { factor: 46656, label: "cu yd" },
  cuft: { factor: 1728, label: "cu ft" },
  cuin: { factor: 1, label: "cu in" },
  cum: { factor: IN_PER_M ** 3, label: "cu m" },
  bdft: { factor: 144, label: "bd ft" }, // 1 board foot = 144 cu in
} as const;

export const WEIGHT_UNITS = {
  lb: { factor: 1, label: "lb" },
  oz: { factor: 1 / 16, label: "oz" },
  ton: { factor: 2000, label: "ton" },
  kg: { factor: 2.204622621848776, label: "kg" },
  g: { factor: 0.002204622621848776, label: "g" },
} as const;

export type LinearUnit = keyof typeof LINEAR_UNITS;
export type AreaUnit = keyof typeof AREA_UNITS;
export type VolumeUnit = keyof typeof VOLUME_UNITS;
export type WeightUnit = keyof typeof WEIGHT_UNITS;

/** Per-kind display unit preferences held by the calculator. */
export interface UnitPrefs {
  linear: LinearUnit;
  area: AreaUnit;
  volume: VolumeUnit;
}

export const DEFAULT_UNIT_PREFS: UnitPrefs = {
  linear: "ft-in",
  area: "sqft",
  volume: "cuft",
};

export const UNIT_CHOICES: Record<Exclude<Kind, "scalar">, string[]> = {
  linear: Object.keys(LINEAR_UNITS),
  area: Object.keys(AREA_UNITS),
  volume: Object.keys(VOLUME_UNITS),
};
