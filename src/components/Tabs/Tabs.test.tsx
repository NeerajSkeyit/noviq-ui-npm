import React, { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Tabs from "./Tabs";

const items = [
  { id: "general", label: "General" },
  { id: "leave", label: "Leave", disabled: true },
  { id: "expense", label: "Expense" },
];

function Controlled() {
  const [value, setValue] = useState("general");
  return <Tabs items={items} value={value} onChange={setValue} ariaLabel="Requests" />;
}

describe("Tabs", () => {
  it("is a tablist with one selected tab, and selects on click", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    expect(screen.getByRole("tablist", { name: "Requests" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "General" })).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("tab", { name: "Expense" }));
    expect(screen.getByRole("tab", { name: "Expense" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Expense" })).toHaveClass("nq-tab-active");
  });

  it("moves with the arrow keys, skipping disabled tabs", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Expense" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Expense" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "General" })).toHaveFocus();
  });

  it("renders a row with hrefs as navigation, through renderLink when given", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Tabs
        ariaLabel="Sections"
        value="a"
        onChange={onChange}
        items={[
          { id: "a", label: "Alpha", href: "#a" },
          { id: "b", label: "Beta", href: "#b" },
        ]}
        renderLink={(props) => <a {...props} data-router="yes" />}
      />
    );
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeInTheDocument();
    const alpha = screen.getByRole("link", { name: "Alpha" });
    expect(alpha).toHaveAttribute("aria-current", "page");
    expect(alpha).toHaveAttribute("data-router", "yes");

    await user.click(screen.getByRole("link", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b", expect.objectContaining({ id: "b" }));
  });
});
