// ADDED (mobile nav)
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { SIDEBAR_COLLAPSED_KEY } from "./navigation/usePersistentState";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { name: "Pat Lee", email: "pat@example.com" }, logout: vi.fn() }),
}));
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({
    selectedBusiness: { id: 1, name: "Acme Roofing" },
    businesses: [{ id: 1, name: "Acme Roofing" }],
    loading: false,
    selectBusiness: vi.fn(),
  }),
}));

import Sidebar from "./Sidebar";

const renderSidebar = (path = "/dashboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar />
    </MemoryRouter>
  );

// The sidebar's root element carries the width class
const width = (container) => container.firstChild.className.match(/\bw-(20|64)\b/)[0];

describe("Sidebar collapsed state", () => {
  beforeEach(() => localStorage.clear());

  it("starts expanded with the same links as before", () => {
    const { container } = renderSidebar();
    expect(width(container)).toBe("w-64");
    expect(screen.getByRole("link", { name: /Dashboard/ })).toHaveClass("bg-blue-600");
    expect(screen.getByRole("link", { name: /Account & Billing/ })).toHaveAttribute("href", "/account/billing");
  });

  it("remembers collapsing across page changes and reloads", () => {
    const first = renderSidebar("/dashboard");
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(width(first.container)).toBe("w-20");
    expect(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe("true");
    first.unmount();

    // a new page mounts a new Sidebar
    const second = renderSidebar("/reviews");
    expect(width(second.container)).toBe("w-20");

    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(width(second.container)).toBe("w-64");
    expect(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe("false");
  });

  it("still works when localStorage throws", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { container } = renderSidebar();
    expect(width(container)).toBe("w-64");
    spy.mockRestore();
  });
});
