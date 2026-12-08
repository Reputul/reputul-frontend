// ADDED (owner alerts)
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import axios from "axios";
import NotificationSettings from "./NotificationSettings";
import * as push from "../../utils/push";

vi.mock("axios");
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ token: "t" }),
}));
vi.mock("../../utils/push", () => ({
  isPushSupported: vi.fn(() => true),
  isIos: vi.fn(() => false),
  isStandalone: vi.fn(() => false),
  getCurrentSubscription: vi.fn(() => Promise.resolve(null)),
  enablePush: vi.fn(() => Promise.resolve({})),
  disablePush: vi.fn(() => Promise.resolve()),
  sendTestPush: vi.fn(() => Promise.resolve({ data: { sent: 1 } })),
}));

const prefs = (over = {}) => ({
  emailAlerts: true,
  smsAlerts: false,
  pushAlerts: true,
  dailyDigest: true,
  smsPhoneOnFile: true,
  pushAvailable: true,
  pushDevices: 0,
  ...over,
});

describe("NotificationSettings", () => {
  beforeEach(() => {
    push.isPushSupported.mockReturnValue(true);
    push.isIos.mockReturnValue(false);
    push.isStandalone.mockReturnValue(false);
    push.getCurrentSubscription.mockResolvedValue(null);
  });
  afterEach(() => vi.clearAllMocks());

  it("shows a loading skeleton, then labelled switches with the saved settings", async () => {
    axios.get.mockResolvedValue({ data: prefs() });
    render(<NotificationSettings />);

    expect(screen.getByTestId("notification-settings-loading")).toBeInTheDocument();
    const email = await screen.findByRole("switch", { name: /email me right away/i });
    expect(email).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("switch", { name: /text me right away/i })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("switch", { name: /daily summary/i })).toHaveAttribute("aria-checked", "true");
  });

  it("saves a change and shows Saved", async () => {
    axios.get.mockResolvedValue({ data: prefs() });
    axios.put.mockResolvedValue({ data: prefs({ smsAlerts: true }) });
    render(<NotificationSettings />);

    fireEvent.click(await screen.findByRole("switch", { name: /text me right away/i }));

    await waitFor(() => expect(screen.getByText("Saved.")).toBeInTheDocument());
    expect(axios.put).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/users/me/notification-preferences"),
      { emailAlerts: true, smsAlerts: true, pushAlerts: true, dailyDigest: true },
      expect.anything()
    );
    expect(screen.getByRole("switch", { name: /text me right away/i })).toHaveAttribute("aria-checked", "true");
  });

  it("puts the switch back and shows the server's message when saving fails", async () => {
    axios.get.mockResolvedValue({ data: prefs() });
    axios.put.mockRejectedValue({ response: { data: { error: "Something broke on our end." } } });
    render(<NotificationSettings />);

    fireEvent.click(await screen.findByRole("switch", { name: /email me right away/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Something broke on our end.");
    expect(screen.getByRole("switch", { name: /email me right away/i })).toHaveAttribute("aria-checked", "true");
  });

  it("can't turn on texts without a phone number", async () => {
    axios.get.mockResolvedValue({ data: prefs({ smsPhoneOnFile: false }) });
    render(<NotificationSettings />);

    const sms = await screen.findByRole("switch", { name: /text me right away/i });
    expect(sms).toBeDisabled();
    expect(screen.getByText(/add a mobile number to your profile/i)).toBeInTheDocument();
  });

  it("shows a retry when settings can't load", async () => {
    axios.get.mockRejectedValueOnce({ response: { data: { error: "Please sign in again." } } });
    axios.get.mockResolvedValueOnce({ data: prefs() });
    render(<NotificationSettings />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Please sign in again.");
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByRole("switch", { name: /email me right away/i })).toBeInTheDocument();
  });

  it("turns on phone alerts for this device, then offers a test", async () => {
    axios.get.mockResolvedValue({ data: prefs() });
    render(<NotificationSettings />);

    fireEvent.click(await screen.findByRole("button", { name: /turn on phone alerts/i }));

    expect(await screen.findByText("Phone alerts are on for this device.")).toBeInTheDocument();
    expect(push.enablePush).toHaveBeenCalledWith("t");
    fireEvent.click(screen.getByRole("button", { name: /send a test/i }));
    await waitFor(() => expect(push.sendTestPush).toHaveBeenCalledWith("t"));
    expect(await screen.findByText(/test sent/i)).toBeInTheDocument();
  });

  it("explains a blocked permission in plain words", async () => {
    axios.get.mockResolvedValue({ data: prefs() });
    push.enablePush.mockRejectedValueOnce(new Error("Alerts are blocked for this site."));
    render(<NotificationSettings />);

    fireEvent.click(await screen.findByRole("button", { name: /turn on phone alerts/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Alerts are blocked for this site.");
  });

  it("tells iPhone users to add Reputul to the Home Screen first", async () => {
    push.isIos.mockReturnValue(true);
    push.isStandalone.mockReturnValue(false);
    axios.get.mockResolvedValue({ data: prefs() });
    render(<NotificationSettings />);

    expect(await screen.findByText(/add reputul to your home screen/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /turn on phone alerts/i })).not.toBeInTheDocument();
  });

  it("says when phone alerts aren't set up on the server", async () => {
    axios.get.mockResolvedValue({ data: prefs({ pushAvailable: false }) });
    render(<NotificationSettings />);

    expect(await screen.findByText(/phone alerts aren't set up yet/i)).toBeInTheDocument();
  });
});
