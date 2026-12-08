// ADDED (ai-summary)
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import ReputationSummaryCard from "./ReputationSummaryCard";

const duckweed = {
  businessId: 7,
  summary: "Customers rate you 5.0 stars and you reply to every review. But your newest review is 9 months old.",
  priority: {
    code: "GET_FRESH_REVIEWS",
    title: "Get fresh reviews this week",
    detail: "Ask your last 10 customers this week.",
    action: "ask",
  },
  source: "template",
};

describe("ReputationSummaryCard", () => {
  it("shows the summary, the top priority and one button for it", () => {
    const onAction = vi.fn();
    render(<ReputationSummaryCard summary={duckweed} onAction={onAction} />);

    expect(screen.getByRole("heading", { level: 2, name: "Your reputation check-up" })).toBeInTheDocument();
    expect(screen.getByText(/newest review is 9 months old/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Get fresh reviews this week" })).toBeInTheDocument();
    expect(screen.getByText("Based on your review numbers. Updated daily.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ask for reviews" }));
    expect(onAction).toHaveBeenCalledWith("ask");
  });

  it("labels the button for each kind of action", () => {
    const { rerender } = render(
      <ReputationSummaryCard summary={{ ...duckweed, priority: { ...duckweed.priority, action: "connect_google" } }} />
    );
    expect(screen.getByRole("button", { name: "Connect Google" })).toBeInTheDocument();
    rerender(<ReputationSummaryCard summary={{ ...duckweed, priority: { ...duckweed.priority, action: "reply" } }} />);
    expect(screen.getByRole("button", { name: "Reply now" })).toBeInTheDocument();
  });

  it("shows a skeleton while loading", () => {
    render(<ReputationSummaryCard loading />);
    expect(screen.getByTestId("summary-skeleton")).toBeInTheDocument();
  });

  it("shows the error with a retry", () => {
    const onRetry = vi.fn();
    render(<ReputationSummaryCard error="Couldn't load your reputation check-up." onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load your reputation check-up.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("renders nothing without a summary", () => {
    const { container } = render(<ReputationSummaryCard summary={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
