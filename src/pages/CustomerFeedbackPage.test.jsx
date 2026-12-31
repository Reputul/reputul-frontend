// ADDED (old feedback links): the page must not look up or show anything about the customer in the address
import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test, vi } from "vitest";
import axios from "axios";
import CustomerFeedbackPage from "./CustomerFeedbackPage";

vi.mock("axios");

test("an old link explains itself, asks the server for nothing and has no form", () => {
  const { container } = render(
    <MemoryRouter initialEntries={["/feedback/42?from=gate&rating=2"]}>
      <Routes>
        <Route path="/feedback/:customerId" element={<CustomerFeedbackPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByRole("heading", { level: 1, name: "This link no longer works" })).toBeInTheDocument();
  expect(screen.getByText(/contact the business directly/)).toBeInTheDocument();
  expect(container).not.toHaveTextContent("42");
  expect(container.querySelector("form, input, textarea")).toBeNull();
  expect(axios.get).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
});
