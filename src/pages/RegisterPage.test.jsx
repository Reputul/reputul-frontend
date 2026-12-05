// ADDED (signup): sign-up signs the owner straight in, with a short form and accessible errors
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import RegisterPage, { validateSignup } from "./RegisterPage";

vi.mock("axios");

const login = vi.fn();
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: null, login }) }));

const LoginStub = () => {
  const location = useLocation();
  return <div>Login page: {location.state?.message}</div>;
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<div>Dashboard page</div>} />
        <Route path="/login" element={<LoginStub />} />
      </Routes>
    </MemoryRouter>
  );

const fillValidForm = ({ password = "longenough" } = {}) => {
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Pat Roofer" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "pat@roofco.test" } });
  fireEvent.change(screen.getByLabelText("Mobile phone"), { target: { value: "(555) 123-4567" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("checkbox", { name: /i agree to the terms/i }));
};

const submit = () => fireEvent.click(screen.getByRole("button", { name: /create account/i }));

describe("RegisterPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("has no confirm-password field and shows a single password rule", () => {
    renderPage();
    expect(screen.queryByLabelText(/confirm/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("At least 8 characters");
    expect(screen.queryByText(/uppercase/i)).not.toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    renderPage();
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("registers, signs in and goes straight to the dashboard", async () => {
    axios.post.mockResolvedValue({ data: "User registered successfully!" });
    login.mockResolvedValue({});
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/register"),
      { name: "Pat Roofer", email: "pat@roofco.test", phone: "(555) 123-4567", password: "longenough" }
    );
    expect(login).toHaveBeenCalledWith("pat@roofco.test", "longenough");
  });

  it("falls back to the sign-in page when the automatic sign-in fails", async () => {
    axios.post.mockResolvedValue({ data: "User registered successfully!" });
    login.mockRejectedValue(new Error("Login failed"));
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByText(/Login page: Your account is ready\. Sign in to continue\./)).toBeInTheDocument();
    expect(screen.queryByText(/please|registration successful/i)).not.toBeInTheDocument();
  });

  it("enforces the 8-character rule, links the error and moves focus to it", async () => {
    renderPage();
    fillValidForm({ password: "short" });
    submit();

    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAccessibleDescription(/Use at least 8 characters for your password\./);
    expect(password).toHaveFocus();
    expect(axios.post).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
  });

  it("focuses the first field with an error when several are wrong", () => {
    renderPage();
    submit();

    const name = screen.getByLabelText("Your name");
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription("Enter your name.");
    expect(screen.getByLabelText("Mobile phone")).toHaveAccessibleDescription(/Enter your mobile number\./);
    expect(screen.getByRole("checkbox", { name: /i agree/i })).toHaveAccessibleDescription(
      "Check the box to agree to the terms and account texts."
    );
  });

  it("announces a server error in an alert and keeps the owner on the form", async () => {
    axios.post.mockRejectedValue({ response: { status: 400, data: "Email is already registered." } });
    renderPage();
    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That email already has an account. Sign in instead."
    );
    expect(login).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
  });

  it("validateSignup accepts a valid form and an 8-character password", () => {
    const form = { name: "A", email: "a@b.co", phone: "5551234567", password: "12345678" };
    expect(validateSignup(form, true)).toEqual({});
    expect(validateSignup({ ...form, password: "1234567" }, true)).toHaveProperty("password");
  });
});
