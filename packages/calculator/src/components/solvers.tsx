"use client";

import { useId, useState, type Dispatch, type SetStateAction } from "react";

import { formatFtIn, formatNumber } from "../core/format";
import {
  type ArcResult,
  type CircleResult,
  type PolygonResult,
  type TriangleResult,
  solveArc,
  solveCircle,
  solvePolygon,
  solveRightTriangle,
} from "../core/geometry";
import {
  parseLength,
  parseLengthResult,
  parseNumber,
  type ParseLengthResult,
} from "../core/parse-length";
import { CalcError } from "../core/quantity";
import { LINEAR_UNITS, WEIGHT_UNITS, type WeightUnit } from "../core/units";

interface ResultItem {
  label: string;
  value: string;
}

function Results({ items }: { items: ResultItem[] }) {
  return (
    <dl className="tfc-results">
      {items.map((item) => (
        <div className="tfc-result" key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ErrorMessage({ message }: { message: string | null }) {
  return message === null ? null : (
    <p className="tfc-alert" role="alert">{message}</p>
  );
}

function Input({
  id,
  label,
  value,
  onChange,
  placeholder,
  mode = "decimal",
  invalid = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: Dispatch<SetStateAction<string>> | ((value: string) => void);
  placeholder?: string;
  mode?: "decimal" | "numeric" | "text";
  invalid?: boolean;
}) {
  return (
    <label className="tfc-field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        inputMode={mode}
        autoComplete="off"
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function LengthInput({
  id,
  label,
  value,
  onChange,
  parsed,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  parsed?: ParseLengthResult;
}) {
  const result = parsed ?? parseLengthResult(value);
  return (
    <div className="tfc-length-field">
      <Input
        id={id}
        label={label}
        value={value}
        onChange={onChange}
        placeholder={'8\' 6-1/2"'}
        mode="text"
        invalid={result.error !== null}
      />
      <span className={result.error === null ? "tfc-preview" : "tfc-field-error"}>
        {result.error ?? (result.inches === null ? "" : `= ${formatFtIn(result.inches)}`)}
      </span>
    </div>
  );
}

function Actions({ onSolve, onClear }: { onSolve: () => void; onClear?: () => void }) {
  return (
    <div className="tfc-actions">
      <button type="button" className="tfc-button tfc-button--primary" onClick={onSolve}>Solve</button>
      {onClear ? <button type="button" className="tfc-button" onClick={onClear}>Clear</button> : null}
    </div>
  );
}

function degrees(value: number): string {
  return `${Math.round(value * 100) / 100}°`;
}

export function TrianglePanel() {
  const id = useId();
  const [rise, setRise] = useState("");
  const [run, setRun] = useState("");
  const [diagonal, setDiagonal] = useState("");
  const [angle, setAngle] = useState("");
  const [result, setResult] = useState<TriangleResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function solve() {
    try {
      setResult(solveRightTriangle({
        rise: parseLength(rise),
        run: parseLength(run),
        diagonal: parseLength(diagonal),
        angleDeg: parseNumber(angle),
      }));
      setError(null);
    } catch (cause) {
      if (!(cause instanceof CalcError)) throw cause;
      setResult(null);
      setError(cause.message);
    }
  }

  function clear() {
    setRise(""); setRun(""); setDiagonal(""); setAngle(""); setResult(null); setError(null);
  }

  return (
    <section className="tfc-panel-section" aria-label="Right triangle solver">
      <p className="tfc-intro">Provide exactly two known values.</p>
      <div className="tfc-fields">
        <LengthInput id={`${id}-triangle-rise`} label="Rise" value={rise} onChange={setRise} />
        <LengthInput id={`${id}-triangle-run`} label="Run" value={run} onChange={setRun} />
        <LengthInput id={`${id}-triangle-diagonal`} label="Diagonal" value={diagonal} onChange={setDiagonal} />
        <Input id={`${id}-triangle-angle`} label="Angle (degrees)" value={angle} onChange={setAngle} placeholder="36.87" />
      </div>
      <Actions onSolve={solve} onClear={clear} />
      <ErrorMessage message={error} />
      {result ? <Results items={[
        { label: "Rise", value: formatFtIn(result.rise) },
        { label: "Run", value: formatFtIn(result.run) },
        { label: "Diagonal", value: formatFtIn(result.diagonal) },
        { label: "Angle", value: degrees(result.angleDeg) },
        { label: "Slope", value: `${formatNumber(result.slopePct)}%` },
        { label: "Area", value: `${formatNumber(result.areaSqIn / 144)} sq ft` },
      ]} /> : null}
    </section>
  );
}

export function CirclePanel() {
  const id = useId();
  const [diameter, setDiameter] = useState("");
  const [radius, setRadius] = useState("");
  const [circumference, setCircumference] = useState("");
  const [circle, setCircle] = useState<CircleResult | null>(null);
  const [circleError, setCircleError] = useState<string | null>(null);
  const [arcRadius, setArcRadius] = useState("");
  const [arcAngle, setArcAngle] = useState("");
  const [arc, setArc] = useState<ArcResult | null>(null);
  const [arcError, setArcError] = useState<string | null>(null);

  function calculateCircle() {
    try {
      setCircle(solveCircle({
        diameter: parseLength(diameter),
        radius: parseLength(radius),
        circumference: parseLength(circumference),
      }));
      setCircleError(null);
    } catch (cause) {
      if (!(cause instanceof CalcError)) throw cause;
      setCircle(null); setCircleError(cause.message);
    }
  }

  function calculateArc() {
    try {
      const radiusValue = parseLength(arcRadius);
      const angleValue = parseNumber(arcAngle);
      if (radiusValue === null || angleValue === null) throw new CalcError("Enter a radius and angle");
      setArc(solveArc(radiusValue, angleValue));
      setArcError(null);
    } catch (cause) {
      if (!(cause instanceof CalcError)) throw cause;
      setArc(null); setArcError(cause.message);
    }
  }

  return (
    <div className="tfc-stacked-sections">
      <section className="tfc-panel-section" aria-label="Circle solver">
        <p className="tfc-intro">Provide one circle measurement.</p>
        <div className="tfc-fields">
          <LengthInput id={`${id}-circle-diameter`} label="Diameter" value={diameter} onChange={setDiameter} />
          <LengthInput id={`${id}-circle-radius`} label="Radius" value={radius} onChange={setRadius} />
          <LengthInput id={`${id}-circle-circumference`} label="Circumference" value={circumference} onChange={setCircumference} />
        </div>
        <Actions onSolve={calculateCircle} />
        <ErrorMessage message={circleError} />
        {circle ? <Results items={[
          { label: "Diameter", value: formatFtIn(circle.diameter) },
          { label: "Radius", value: formatFtIn(circle.radius) },
          { label: "Circumference", value: formatFtIn(circle.circumference) },
          { label: "Area", value: `${formatNumber(circle.areaSqIn / 144)} sq ft` },
        ]} /> : null}
      </section>
      <section className="tfc-panel-section" aria-label="Arc solver">
        <h3>Arc</h3>
        <div className="tfc-fields">
          <LengthInput id={`${id}-arc-radius`} label="Radius" value={arcRadius} onChange={setArcRadius} />
          <Input id={`${id}-arc-angle`} label="Central angle (degrees)" value={arcAngle} onChange={setArcAngle} placeholder="90" />
        </div>
        <Actions onSolve={calculateArc} />
        <ErrorMessage message={arcError} />
        {arc ? <Results items={[
          { label: "Arc length", value: formatFtIn(arc.arcLength) },
          { label: "Chord", value: formatFtIn(arc.chordLength) },
          { label: "Rise", value: formatFtIn(arc.riseHeight) },
        ]} /> : null}
      </section>
    </div>
  );
}

export function PolygonPanel() {
  const id = useId();
  const [sides, setSides] = useState("6");
  const [sideLength, setSideLength] = useState("");
  const [radius, setRadius] = useState("");
  const [result, setResult] = useState<PolygonResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function solve() {
    try {
      const sideCount = parseNumber(sides);
      if (sideCount === null) throw new CalcError("Enter the number of sides");
      setResult(solvePolygon({ sides: sideCount, sideLength: parseLength(sideLength), radius: parseLength(radius) }));
      setError(null);
    } catch (cause) {
      if (!(cause instanceof CalcError)) throw cause;
      setResult(null); setError(cause.message);
    }
  }

  function clear() {
    setSides("6"); setSideLength(""); setRadius(""); setResult(null); setError(null);
  }

  return (
    <section className="tfc-panel-section" aria-label="Regular polygon solver">
      <p className="tfc-intro">Provide the number of sides and one measurement.</p>
      <div className="tfc-fields">
        <Input id={`${id}-polygon-sides`} label="Number of sides" value={sides} onChange={setSides} placeholder="6" mode="numeric" />
        <LengthInput id={`${id}-polygon-side`} label="Side length" value={sideLength} onChange={setSideLength} />
        <LengthInput id={`${id}-polygon-radius`} label="Center-to-corner radius" value={radius} onChange={setRadius} />
      </div>
      <Actions onSolve={solve} onClear={clear} />
      <ErrorMessage message={error} />
      {result ? <Results items={[
        { label: "Side length", value: formatFtIn(result.sideLength) },
        { label: "Radius", value: formatFtIn(result.radius) },
        { label: result.sides % 2 === 0 ? "Across flats" : "Height", value: formatFtIn(result.sides % 2 === 0 ? result.apothem * 2 : result.apothem + result.radius) },
        { label: "Perimeter", value: formatFtIn(result.perimeter) },
        { label: "Area", value: `${formatNumber(result.areaSqIn / 144)} sq ft` },
        { label: "Corner angle", value: degrees(result.interiorAngleDeg) },
        { label: "Center angle", value: degrees(result.centralAngleDeg) },
      ]} /> : null}
    </section>
  );
}

const WEIGHT_NAMES: Record<WeightUnit, string> = {
  lb: "Pounds", oz: "Ounces", ton: "Tons", kg: "Kilograms", g: "Grams",
};

export function ConvertPanel() {
  const id = useId();
  const [length, setLength] = useState("");
  const [weight, setWeight] = useState("");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("lb");
  const [thickness, setThickness] = useState("");
  const [width, setWidth] = useState("");
  const [boardLength, setBoardLength] = useState("");
  const [pieces, setPieces] = useState("1");
  const parsedLength = parseLengthResult(length);

  let pounds: number | null = null;
  let weightError: string | null = null;
  let boardFeet: number | null = null;
  let boardError: string | null = null;
  try {
    const value = parseNumber(weight);
    if (value !== null) pounds = value * WEIGHT_UNITS[weightUnit].factor;
  } catch (cause) {
    if (!(cause instanceof CalcError)) throw cause;
    weightError = cause.message;
  }
  try {
    const t = parseNumber(thickness);
    const w = parseNumber(width);
    const l = parseNumber(boardLength);
    const count = parseNumber(pieces) ?? 1;
    if (t !== null && w !== null && l !== null) boardFeet = ((t * w * l) / 12) * count;
  } catch (cause) {
    if (!(cause instanceof CalcError)) throw cause;
    boardError = cause.message;
  }

  return (
    <div className="tfc-stacked-sections">
      <section className="tfc-panel-section" aria-label="Length converter">
        <h3>Length</h3>
        <LengthInput id={`${id}-convert-length`} label="Measurement" value={length} onChange={setLength} parsed={parsedLength} />
        {parsedLength.inches !== null ? <Results items={[
          { label: "FT–IN", value: formatFtIn(parsedLength.inches) },
          { label: "Feet", value: formatNumber(parsedLength.inches / LINEAR_UNITS.ft.factor) },
          { label: "Inches", value: formatNumber(parsedLength.inches) },
          { label: "Yards", value: formatNumber(parsedLength.inches / LINEAR_UNITS.yd.factor) },
          { label: "Meters", value: formatNumber(parsedLength.inches / LINEAR_UNITS.m.factor) },
          { label: "Centimeters", value: formatNumber(parsedLength.inches / LINEAR_UNITS.cm.factor) },
          { label: "Millimeters", value: formatNumber(parsedLength.inches / LINEAR_UNITS.mm.factor) },
        ]} /> : null}
      </section>

      <section className="tfc-panel-section" aria-label="Weight converter">
        <h3>Weight</h3>
        <div className="tfc-fields">
          <Input id={`${id}-convert-weight`} label="Amount" value={weight} onChange={setWeight} placeholder="50" invalid={weightError !== null} />
          <label className="tfc-field" htmlFor={`${id}-convert-weight-unit`}>
            <span>Unit</span>
            <select id={`${id}-convert-weight-unit`} value={weightUnit} onChange={(event) => setWeightUnit(event.target.value as WeightUnit)}>
              {(Object.keys(WEIGHT_UNITS) as WeightUnit[]).map((unit) => <option key={unit} value={unit}>{WEIGHT_NAMES[unit]}</option>)}
            </select>
          </label>
        </div>
        <ErrorMessage message={weightError} />
        {pounds !== null ? <Results items={(Object.keys(WEIGHT_UNITS) as WeightUnit[]).map((unit) => ({
          label: WEIGHT_NAMES[unit], value: formatNumber(pounds / WEIGHT_UNITS[unit].factor),
        }))} /> : null}
      </section>

      <section className="tfc-panel-section" aria-label="Board feet calculator">
        <h3>Board feet</h3>
        <div className="tfc-fields tfc-fields--four">
          <Input id={`${id}-board-thickness`} label="Thickness (in)" value={thickness} onChange={setThickness} placeholder="1" />
          <Input id={`${id}-board-width`} label="Width (in)" value={width} onChange={setWidth} placeholder="6" />
          <Input id={`${id}-board-length`} label="Length (ft)" value={boardLength} onChange={setBoardLength} placeholder="8" />
          <Input id={`${id}-board-pieces`} label="Pieces" value={pieces} onChange={setPieces} placeholder="1" mode="numeric" />
        </div>
        <ErrorMessage message={boardError} />
        {boardFeet !== null ? <Results items={[{ label: "Board feet", value: formatNumber(boardFeet) }]} /> : null}
      </section>
    </div>
  );
}
