import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Sidebar, { type SidebarItem, type SidebarProps } from "./Sidebar";

const single = vi.fn();
const items: SidebarItem[] = [
  { id: "home", label: "Home", children: [{ id: "dashboard", label: "Dashboard", onClick: single }] },
  {
    id: "org",
    label: "Org",
    children: [
      { id: "employees", label: "Employees", href: "#employees" },
      { id: "exits", label: "Exits", href: "#exits" },
    ],
  },
];

const renderSidebar = (props: Partial<SidebarProps> = {}) => {
  const onClose = vi.fn();
  const view = render(<Sidebar items={items} isOpen onClose={onClose} {...props} />);
  return { ...view, onClose };
};

describe("Sidebar", () => {
  it("expands and collapses a group without closing", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSidebar();
    const org = screen.getByRole("button", { name: "Org" });
    expect(org).toHaveAttribute("aria-expanded", "false");
    await user.click(org);
    expect(screen.getByRole("link", { name: "Exits" })).toBeInTheDocument();
    await user.click(org);
    expect(screen.queryByRole("link", { name: "Exits" })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("goes straight to an only child, and closes", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSidebar();
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(single).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("opens the group of the current page and marks it", () => {
    renderSidebar({ activeId: "exits" });
    expect(screen.getByRole("button", { name: "Org" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Exits" })).toHaveAttribute("aria-current", "page");
  });

  it("closes on Escape and on the backdrop", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSidebar();
    await user.keyboard("{Escape}");
    await user.click(document.querySelector(".nq-sidebar-overlay") as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("is hidden from assistive tech while closed, with no backdrop", () => {
    renderSidebar({ isOpen: false });
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(document.querySelector(".nq-sidebar-overlay")).toBeNull();
  });

  it("names its navigation, and shows the logo and footer", () => {
    renderSidebar({ logo: <span>Acme</span>, footer: <span>v1</span> });
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("v1")).toBeInTheDocument();
  });
});
