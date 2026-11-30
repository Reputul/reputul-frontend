// ADDED (plan limits)
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import UpgradePrompt from "./UpgradePrompt";

describe("UpgradePrompt", () => {
  it("renders nothing without an error", () => {
    const { container } = render(<MemoryRouter><UpgradePrompt error={null} /></MemoryRouter>);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the reason and links to plans", () => {
    render(
      <MemoryRouter>
        <UpgradePrompt error={{ code: "SMS_LIMIT_REACHED", message: "You've used all 100 texts.", upgradeUrl: "/pricing" }} />
      </MemoryRouter>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("You're out of texts for this period");
    expect(screen.getByText("You've used all 100 texts.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see plans/i })).toHaveAttribute("href", "/pricing");
  });

  it("can be dismissed", async () => {
    const onDismiss = vi.fn();
    render(
      <MemoryRouter>
        <UpgradePrompt error={{ code: "TRIAL_EXPIRED", message: "Trial ended", upgradeUrl: "/pricing" }} onDismiss={onDismiss} />
      </MemoryRouter>
    );
    await userEvent.click(screen.getByRole("button", { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalled();
  });
});
