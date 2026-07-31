/**
 * Plane geometry solvers for field measurements.
 * Lengths are canonical inches; angles are degrees.
 */

import { CalcError } from "./quantity";

const DEG = Math.PI / 180;

export interface TriangleInput {
  rise?: number | null;
  run?: number | null;
  diagonal?: number | null;
  angleDeg?: number | null;
}

export interface TriangleResult {
  rise: number;
  run: number;
  diagonal: number;
  angleDeg: number;
  slopePct: number;
  areaSqIn: number;
}

/**
 * Solve a right triangle from exactly two of rise, run, diagonal, angle.
 * The angle is between the run and the diagonal.
 */
export function solveRightTriangle(input: TriangleInput): TriangleResult {
  const given = {
    rise: input.rise ?? null,
    run: input.run ?? null,
    diagonal: input.diagonal ?? null,
    angleDeg: input.angleDeg ?? null,
  };
  const count = Object.values(given).filter((v) => v !== null).length;
  if (count !== 2) {
    throw new CalcError("Enter exactly two values to solve the triangle");
  }
  for (const [name, value] of Object.entries(given)) {
    if (value !== null && value <= 0) {
      throw new CalcError(`${name === "angleDeg" ? "Angle" : "Each side"} must be greater than zero`);
    }
  }
  if (given.angleDeg !== null && given.angleDeg >= 90) {
    throw new CalcError("Angle must be less than 90°");
  }

  let { rise, run, diagonal, angleDeg } = given;

  if (rise !== null && run !== null) {
    diagonal = Math.hypot(rise, run);
    angleDeg = Math.atan2(rise, run) / DEG;
  } else if (rise !== null && diagonal !== null) {
    if (diagonal <= rise) {
      throw new CalcError("Diagonal must be longer than the rise");
    }
    run = Math.sqrt(diagonal * diagonal - rise * rise);
    angleDeg = Math.asin(rise / diagonal) / DEG;
  } else if (run !== null && diagonal !== null) {
    if (diagonal <= run) {
      throw new CalcError("Diagonal must be longer than the run");
    }
    rise = Math.sqrt(diagonal * diagonal - run * run);
    angleDeg = Math.acos(run / diagonal) / DEG;
  } else if (rise !== null && angleDeg !== null) {
    run = rise / Math.tan(angleDeg * DEG);
    diagonal = rise / Math.sin(angleDeg * DEG);
  } else if (run !== null && angleDeg !== null) {
    rise = run * Math.tan(angleDeg * DEG);
    diagonal = run / Math.cos(angleDeg * DEG);
  } else if (diagonal !== null && angleDeg !== null) {
    rise = diagonal * Math.sin(angleDeg * DEG);
    run = diagonal * Math.cos(angleDeg * DEG);
  }

  return {
    rise: rise as number,
    run: run as number,
    diagonal: diagonal as number,
    angleDeg: angleDeg as number,
    slopePct: ((rise as number) / (run as number)) * 100,
    areaSqIn: ((rise as number) * (run as number)) / 2,
  };
}

export interface CircleInput {
  diameter?: number | null;
  radius?: number | null;
  circumference?: number | null;
}

export interface CircleResult {
  radius: number;
  diameter: number;
  circumference: number;
  areaSqIn: number;
}

/** Solve a circle from exactly one of diameter, radius, circumference. */
export function solveCircle(input: CircleInput): CircleResult {
  const given = [input.diameter ?? null, input.radius ?? null, input.circumference ?? null];
  if (given.filter((v) => v !== null).length !== 1) {
    throw new CalcError("Enter exactly one value to solve the circle");
  }
  let radius: number;
  if (input.diameter != null) radius = input.diameter / 2;
  else if (input.radius != null) radius = input.radius;
  else radius = (input.circumference as number) / (2 * Math.PI);
  if (radius <= 0) {
    throw new CalcError("Circle measurements must be greater than zero");
  }
  return {
    radius,
    diameter: radius * 2,
    circumference: 2 * Math.PI * radius,
    areaSqIn: Math.PI * radius * radius,
  };
}

export interface ArcResult {
  arcLength: number;
  chordLength: number;
  riseHeight: number; // sagitta — height from chord midpoint to the arc
}

/** Solve an arc from its radius and central angle. */
export function solveArc(radius: number, angleDeg: number): ArcResult {
  if (radius <= 0) throw new CalcError("Radius must be greater than zero");
  if (angleDeg <= 0 || angleDeg > 360) {
    throw new CalcError("Arc angle must be between 0° and 360°");
  }
  const rad = angleDeg * DEG;
  return {
    arcLength: radius * rad,
    chordLength: 2 * radius * Math.sin(rad / 2),
    riseHeight: radius * (1 - Math.cos(rad / 2)),
  };
}

export interface PolygonInput {
  sides: number;
  sideLength?: number | null;
  radius?: number | null; // center to corner (circumscribed)
}

export interface PolygonResult {
  sides: number;
  sideLength: number;
  radius: number;
  apothem: number;
  perimeter: number;
  areaSqIn: number;
  interiorAngleDeg: number;
  centralAngleDeg: number;
}

/** Solve a regular polygon from its side count plus side length or radius. */
export function solvePolygon(input: PolygonInput): PolygonResult {
  const { sides } = input;
  if (!Number.isInteger(sides)) {
    throw new CalcError("Number of sides must be a whole number");
  }
  if (sides < 3) {
    throw new CalcError("A polygon needs at least 3 sides");
  }
  if (sides > 200) {
    throw new CalcError("That's too many sides — use a circle instead");
  }
  const givenCount = [input.sideLength ?? null, input.radius ?? null].filter(
    (v) => v !== null,
  ).length;
  if (givenCount !== 1) {
    throw new CalcError("Enter a side length or a radius — just one");
  }

  const halfCentral = Math.PI / sides;
  let sideLength: number;
  if (input.sideLength != null) sideLength = input.sideLength;
  else sideLength = 2 * (input.radius as number) * Math.sin(halfCentral);
  if (sideLength <= 0) {
    throw new CalcError("Polygon measurements must be greater than zero");
  }

  const radius = sideLength / (2 * Math.sin(halfCentral));
  const apothem = sideLength / (2 * Math.tan(halfCentral));
  return {
    sides,
    sideLength,
    radius,
    apothem,
    perimeter: sideLength * sides,
    areaSqIn: (sideLength * apothem * sides) / 2,
    interiorAngleDeg: ((sides - 2) * 180) / sides,
    centralAngleDeg: 360 / sides,
  };
}
