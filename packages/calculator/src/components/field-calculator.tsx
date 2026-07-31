"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { Calculator, X } from "lucide-react";
import {
  useReducer,
  useState,
  type KeyboardEvent,
} from "react";

import {
  calcReducer,
  type CalcKey,
  type CalcState,
  INITIAL_CALC_STATE,
  slashMeansFraction,
} from "../core/engine";
import { Keypad } from "./keypad";
import {
  CirclePanel,
  ConvertPanel,
  PolygonPanel,
  TrianglePanel,
} from "./solvers";

export type CalculatorTab = "calc" | "triangle" | "circle" | "polygon" | "convert";

export interface FieldCalculatorProps {
  className?: string;
  defaultTab?: CalculatorTab;
  tab?: CalculatorTab;
  onTabChange?: (tab: CalculatorTab) => void;
}

export interface FloatingFieldCalculatorProps extends FieldCalculatorProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerLabel?: string;
}

const TAB_OPTIONS: Array<{ value: CalculatorTab; label: string }> = [
  { value: "calc", label: "Calculator" },
  { value: "triangle", label: "Triangle" },
  { value: "circle", label: "Circle & Arc" },
  { value: "polygon", label: "Polygon" },
  { value: "convert", label: "Convert" },
];

function actionFromKeyboard(event: KeyboardEvent, state: CalcState): CalcKey | null {
  if (/^\d$/.test(event.key)) return { type: "digit", digit: event.key };
  switch (event.key.toLowerCase()) {
    case ".": return { type: "dot" };
    case "/": return slashMeansFraction(state) ? { type: "slash" } : { type: "op", op: "/" };
    case "+": return { type: "op", op: "+" };
    case "-": return { type: "op", op: "-" };
    case "*":
    case "x": return { type: "op", op: "*" };
    case "=": return { type: "equals" };
    case "backspace": return { type: "backspace" };
    case "f": return { type: "ft" };
    case "i": return { type: "in" };
    default: return null;
  }
}

function CalculatorBody({
  className,
  defaultTab = "calc",
  tab: controlledTab,
  onTabChange,
  state,
  dispatch,
}: FieldCalculatorProps & { state: CalcState; dispatch: (key: CalcKey) => void }) {
  const [localTab, setLocalTab] = useState<CalculatorTab>(defaultTab);
  const activeTab = controlledTab ?? localTab;

  function changeTab(value: string) {
    const next = value as CalculatorTab;
    if (controlledTab === undefined) setLocalTab(next);
    onTabChange?.(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (activeTab !== "calc") return;
    const target = event.target as HTMLElement;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable
    ) return;

    // Keep native button activation intact. Enter is an equals shortcut only
    // when focus is on the calculator container or another non-button target.
    if (event.key === "Enter" && target instanceof HTMLButtonElement) return;

    const action = event.key === "Enter" ? { type: "equals" } as const : actionFromKeyboard(event, state);
    if (action !== null) {
      event.preventDefault();
      dispatch(action);
    }
  }

  return (
    <section
      className={`tfc-root${className ? ` ${className}` : ""}`}
      aria-label="Tradesman’s Field Calculator"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <header className="tfc-header">
        <div className="tfc-brand-mark" aria-hidden="true"><Calculator size={22} /></div>
        <div>
          <h2>Tradesman’s Field Calculator</h2>
          <p>Measurement math and geometry for the jobsite.</p>
        </div>
      </header>

      <Tabs.Root className="tfc-tabs" value={activeTab} onValueChange={changeTab}>
        <Tabs.List className="tfc-tab-list" aria-label="Calculator tools">
          {TAB_OPTIONS.map((option) => (
            <Tabs.Trigger className="tfc-tab" key={option.value} value={option.value}>
              {option.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="tfc-content">
          <Tabs.Content className="tfc-tab-panel" value="calc" forceMount hidden={activeTab !== "calc"}>
            <Keypad state={state} dispatch={dispatch} />
          </Tabs.Content>
          <Tabs.Content className="tfc-tab-panel" value="triangle" forceMount hidden={activeTab !== "triangle"}>
            <TrianglePanel />
          </Tabs.Content>
          <Tabs.Content className="tfc-tab-panel" value="circle" forceMount hidden={activeTab !== "circle"}>
            <CirclePanel />
          </Tabs.Content>
          <Tabs.Content className="tfc-tab-panel" value="polygon" forceMount hidden={activeTab !== "polygon"}>
            <PolygonPanel />
          </Tabs.Content>
          <Tabs.Content className="tfc-tab-panel" value="convert" forceMount hidden={activeTab !== "convert"}>
            <ConvertPanel />
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </section>
  );
}

export function FieldCalculator(props: FieldCalculatorProps) {
  const [state, dispatch] = useReducer(calcReducer, INITIAL_CALC_STATE);
  return <CalculatorBody {...props} state={state} dispatch={dispatch} />;
}

export function FloatingFieldCalculator({
  open,
  defaultOpen = false,
  onOpenChange,
  triggerLabel = "Open field calculator",
  ...calculatorProps
}: FloatingFieldCalculatorProps) {
  const [state, dispatch] = useReducer(calcReducer, INITIAL_CALC_STATE);
  return (
    <Dialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <button type="button" className="tfc-floating-trigger" aria-label={triggerLabel}>
          <Calculator aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="tfc-overlay" />
        <Dialog.Content className="tfc-dialog">
          <Dialog.Title className="tfc-visually-hidden">Tradesman’s Field Calculator</Dialog.Title>
          <Dialog.Description className="tfc-visually-hidden">
            Measurement calculator with geometry and conversion tools.
          </Dialog.Description>
          <Dialog.Close className="tfc-close" aria-label="Close field calculator">
            <X aria-hidden="true" />
          </Dialog.Close>
          <CalculatorBody {...calculatorProps} state={state} dispatch={dispatch} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
