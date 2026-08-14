import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FieldCalculator, FloatingFieldCalculator } from "../index";

describe("FieldCalculator", () => {
  it("renders all tool tabs and respects the default tab", () => {
    render(<FieldCalculator defaultTab="triangle" />);
    expect(screen.getByRole("tab", { name: "Calculator" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Triangle" })).toHaveAttribute("data-state", "active");
    expect(screen.getByRole("region", { name: "Right triangle solver" })).toBeVisible();
  });

  it("calculates with keypad buttons", async () => {
    const user = userEvent.setup();
    const { container } = render(<FieldCalculator />);
    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "3" }));
    await user.click(screen.getByRole("button", { name: "Equals" }));
    expect(container.querySelector(".tfc-display__value")).toHaveTextContent("5");
  });

  it("supports hardware keyboard entry", () => {
    const { container } = render(<FieldCalculator />);
    const calculator = screen.getByRole("region", { name: "Tradesman’s Field Calculator" });
    for (const key of ["8", "+", "6", "Enter"]) fireEvent.keyDown(calculator, { key });
    expect(container.querySelector(".tfc-display__value")).toHaveTextContent("14");
  });

  it("evaluates when Enter follows keypad-button input", async () => {
    const user = userEvent.setup();
    const { container } = render(<FieldCalculator />);
    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "3" }));
    await user.keyboard("{Enter}");
    expect(container.querySelector(".tfc-display__value")).toHaveTextContent("5");
  });

  it("keeps Enter as native activation for non-keypad buttons", async () => {
    const user = userEvent.setup();
    render(<FieldCalculator />);
    const triangle = screen.getByRole("tab", { name: "Triangle" });
    triangle.focus();
    await user.keyboard("{Enter}");
    expect(triangle).toHaveAttribute("data-state", "active");
  });

  it("reports calculation errors in an accessible alert", async () => {
    const user = userEvent.setup();
    render(<FieldCalculator />);
    await user.click(screen.getByRole("button", { name: "8" }));
    await user.click(screen.getByRole("button", { name: "Divide" }));
    await user.click(screen.getByRole("button", { name: "0" }));
    await user.click(screen.getByRole("button", { name: "Equals" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Can't divide by zero");
  });

  it("supports a controlled tab", async () => {
    const onTabChange = vi.fn();
    const user = userEvent.setup();
    render(<FieldCalculator tab="circle" onTabChange={onTabChange} />);
    await user.click(screen.getByRole("tab", { name: "Convert" }));
    expect(onTabChange).toHaveBeenCalledWith("convert");
    expect(screen.getByRole("tab", { name: "Circle & Arc" })).toHaveAttribute("data-state", "active");
  });
});

describe("FloatingFieldCalculator", () => {
  it("renders every package icon with the themeable Lucide selector", () => {
    const { container } = render(<FloatingFieldCalculator defaultOpen />);
    const calculator = screen.getByRole("region", { name: "Tradesman’s Field Calculator" });
    const close = screen.getByRole("button", { name: "Close field calculator" });

    expect(calculator.querySelector("svg.lucide")).toBeInTheDocument();
    expect(container.querySelector(".tfc-floating-trigger svg.lucide")).toBeInTheDocument();
    expect(close.querySelector("svg.lucide")).toBeInTheDocument();
  });

  it("generates unique IDs alongside an embedded calculator", () => {
    render(
      <>
        <FieldCalculator />
        <FloatingFieldCalculator defaultOpen />
      </>,
    );
    const ids = Array.from(document.querySelectorAll<HTMLElement>("[id]"), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("opens, closes, and retains calculator state", async () => {
    const user = userEvent.setup();
    const { container } = render(<FloatingFieldCalculator />);
    await user.click(screen.getByRole("button", { name: "Open field calculator" }));
    await user.click(screen.getByRole("button", { name: "7" }));
    await user.click(screen.getByRole("button", { name: "Close field calculator" }));
    await user.click(screen.getByRole("button", { name: "Open field calculator" }));
    expect(container.ownerDocument.querySelector(".tfc-display__value")).toHaveTextContent("7");
  });

  it("accepts keyboard input immediately after opening", async () => {
    const user = userEvent.setup();
    const { container } = render(<FloatingFieldCalculator />);
    await user.click(screen.getByRole("button", { name: "Open field calculator" }));
    expect(screen.getByRole("button", { name: "Close field calculator" })).toHaveFocus();
    await user.keyboard("7");
    expect(container.ownerDocument.querySelector(".tfc-display__value")).toHaveTextContent("7");
  });

  it("keeps Enter as native activation for the focused close button", async () => {
    const user = userEvent.setup();
    render(<FloatingFieldCalculator />);
    await user.click(screen.getByRole("button", { name: "Open field calculator" }));
    const close = screen.getByRole("button", { name: "Close field calculator" });
    expect(close).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reports controlled open changes", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<FloatingFieldCalculator open onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Close field calculator" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
