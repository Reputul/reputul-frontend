// ADDED (reviewer photos)
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ReviewerAvatar from "./ReviewerAvatar";

const avatar = () => screen.getByTestId("reviewer-avatar");

describe("ReviewerAvatar", () => {
  it("shows the reviewer's photo when there is one", () => {
    render(<ReviewerAvatar review={{ customerName: "Pat Lee", reviewerPhotoUrl: "https://lh3.googleusercontent.com/a/pat" }} className="w-12 h-12" />);
    const img = avatar().querySelector("img");
    expect(img).toHaveAttribute("src", "https://lh3.googleusercontent.com/a/pat");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(avatar()).not.toHaveTextContent("P");
  });

  it("falls back to the first letter when the photo fails to load", () => {
    render(<ReviewerAvatar review={{ customerName: "pat lee", reviewerPhotoUrl: "https://lh3.googleusercontent.com/a/gone" }} />);
    fireEvent.error(avatar().querySelector("img"));
    expect(avatar().querySelector("img")).toBeNull();
    expect(avatar()).toHaveTextContent("P");
  });

  it("uses the letter when there is no photo, and never loads non-https links", () => {
    const { rerender } = render(<ReviewerAvatar review={{ customerName: "Sam" }} />);
    expect(avatar()).toHaveTextContent("S");
    rerender(<ReviewerAvatar review={{ customerName: "Sam", reviewerPhotoUrl: "javascript:alert(1)" }} />);
    expect(avatar().querySelector("img")).toBeNull();
  });

  it("shows A for an anonymous review", () => {
    render(<ReviewerAvatar review={{}} />);
    expect(avatar()).toHaveTextContent("A");
  });
});
