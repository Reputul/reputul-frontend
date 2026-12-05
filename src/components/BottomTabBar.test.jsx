// ADDED (mobile nav)
import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { vi } from "vitest";

const mockLogout = vi.fn();
const mockSelectBusiness = vi.fn();
let mockBusinesses = [];

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { name: "Pat Lee", email: "pat@example.com" }, logout: mockLogout }),
}));
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({
    selectedBusiness: mockBusinesses[0] || null,
    businesses: mockBusinesses,
    loading: false,
    selectBusiness: mockSelectBusiness,
  }),
}));
vi.mock("./plan/PlanBanner", () => ({ default: () => null }));
// The desktop sidebar is only checked for presence here
vi.mock("./Sidebar", () => ({ default: () => <aside data-testid="sidebar" /> }));

import DashboardLayout from "./DashboardLayout";
import BottomTabBar from "./BottomTabBar";

const setViewport = (width) => {
  window.matchMedia = vi.fn().mockImplementation((query) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] || 0);
    return {
      matches: width >= min,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    };
  });
};

const ShowPath = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderLayout = (path = "/dashboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={
            <DashboardLayout>
              <ShowPath />
            </DashboardLayout>
          }
        />
      </Routes>
    </MemoryRouter>
  );

const tabBar = () => screen.getByRole("navigation", { name: "Main" });

describe("DashboardLayout on phones and desktops", () => {
  afterEach(() => {
    delete window.matchMedia;
  });

  it("shows the bottom tab bar and no sidebar below lg", () => {
    setViewport(375);
    renderLayout();
    expect(screen.getByTestId("bottom-tab-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("sidebar")).not.toBeInTheDocument();
    for (const label of ["Inbox", "Reviews", "Ask", "More"]) {
      expect(within(tabBar()).getByText(label)).toBeInTheDocument();
    }
    // the scroll area leaves room for the bar
    expect(screen.getByTestId("dashboard-scroll-area")).toHaveClass("pb-[calc(56px+env(safe-area-inset-bottom))]");
  });

  it("keeps the sidebar and no tab bar at lg and up", () => {
    setViewport(1280);
    renderLayout();
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.queryByTestId("bottom-tab-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("dashboard-scroll-area").className).not.toContain("pb-[");
  });
});

describe("BottomTabBar", () => {
  beforeEach(() => {
    mockBusinesses = [
      { id: 1, name: "Acme Roofing", industry: "Roofing" },
      { id: 2, name: "Best HVAC" },
    ];
    mockLogout.mockClear();
    mockSelectBusiness.mockClear();
  });

  const renderBar = (path) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <BottomTabBar />
        <ShowPath />
      </MemoryRouter>
    );

  it.each([
    ["/dashboard", "Inbox"],
    ["/reviews", "Reviews"],
    ["/review-requests", "Ask"],
  ])("marks the tab for %s as current", (path, label) => {
    renderBar(path);
    const active = within(tabBar()).getByRole("link", { name: label });
    expect(active).toHaveAttribute("aria-current", "page");
    const others = within(tabBar()).getAllByRole("link").filter((l) => l !== active);
    others.forEach((l) => expect(l).not.toHaveAttribute("aria-current"));
  });

  it("moves the active tab when you tap another tab", () => {
    renderBar("/dashboard");
    fireEvent.click(within(tabBar()).getByRole("link", { name: "Reviews" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/reviews");
    expect(within(tabBar()).getByRole("link", { name: "Reviews" })).toHaveAttribute("aria-current", "page");
    expect(within(tabBar()).getByRole("link", { name: "Inbox" })).not.toHaveAttribute("aria-current");
  });

  it("opens More as a dialog with the remaining links, business switcher, Profile and Log out", () => {
    renderBar("/dashboard");
    const more = within(tabBar()).getByRole("button", { name: "More" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");

    const dialog = screen.getByRole("dialog", { name: "More" });
    for (const name of [
      "Insights", "Contacts", "Email Templates", "Campaigns", "Widgets",
      "Business Profile", "Platform Settings", "Integrations", "Account & Billing",
    ]) {
      expect(within(dialog).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("link", { name: /Profile pat@example.com/ })).toHaveAttribute("href", "/profile");
    // tabs aren't repeated in the sheet
    expect(within(dialog).queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();

    // business switcher
    fireEvent.click(within(dialog).getByRole("button", { name: /Best HVAC/ }));
    expect(mockSelectBusiness).toHaveBeenCalledWith(mockBusinesses[1]);
    expect(within(dialog).getByRole("button", { name: /Acme Roofing/ })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(dialog).getByRole("button", { name: "Log out" }));
    expect(mockLogout).toHaveBeenCalled();
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
  });

  it("traps focus inside the sheet and closes on Escape, returning focus to More", () => {
    renderBar("/dashboard");
    const more = within(tabBar()).getByRole("button", { name: "More" });
    fireEvent.click(more);
    const dialog = screen.getByRole("dialog");
    const close = within(dialog).getByRole("button", { name: "Close menu" });
    expect(close).toHaveFocus();

    // Shift+Tab from the first element wraps to the last
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    const logOut = within(dialog).getByRole("button", { name: "Log out" });
    expect(logOut).toHaveFocus();
    // Tab from the last wraps to the first
    fireEvent.keyDown(logOut, { key: "Tab" });
    expect(close).toHaveFocus();

    fireEvent.keyDown(close, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(more).toHaveFocus();
    expect(more).toHaveAttribute("aria-expanded", "false");
  });

  it("closes from the close button, the backdrop, and after picking a page", () => {
    renderBar("/dashboard");
    const more = within(tabBar()).getByRole("button", { name: "More" });

    fireEvent.click(more);
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(more);
    fireEvent.click(screen.getByTestId("more-sheet-backdrop"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(more);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Insights" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("path")).toHaveTextContent("/insights");
  });

  it("highlights More when the current page lives under it", () => {
    renderBar("/insights");
    const more = within(tabBar()).getByRole("button", { name: "More" });
    expect(more.className).toContain("text-[#6D28D9]");
    within(tabBar()).getAllByRole("link").forEach((l) => expect(l).not.toHaveAttribute("aria-current"));
  });
});
