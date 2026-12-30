// ADDED (texting setup): the dashboard card, the links to the guide, the industry list and the public picture address.
import React from "react";
import fs from "fs";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import TextingCard from "./TextingCard";
import TextingOffNote from "./TextingOffNote";
import TextConsentFields from "../customers/TextConsentFields";
import { INDUSTRIES, isListedIndustry, jobWord } from "../../utils/industries";

vi.mock("axios");

const card = (data) => {
  axios.get.mockResolvedValue({ data });
  return render(<MemoryRouter><TextingCard token="t" businessId={7} /></MemoryRouter>);
};

describe("texting links", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it("shows one card that stays hidden, and comes back only for a fix", async () => {
    const first = card({ status: "NOT_STARTED", canRequest: true });
    expect(await screen.findByRole("link", { name: "Set up texting" })).toHaveAttribute("href", "/settings/texting");
    fireEvent.click(screen.getByRole("button", { name: 'Hide "Set up texting"' }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    first.unmount();

    const second = card({ status: "NOT_STARTED", canRequest: true });
    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    second.unmount();

    card({ status: "NEEDS_FIX", canRequest: true, statusChangedAt: "2026-12-30" });
    expect(await screen.findByRole("link", { name: "See what to fix" })).toBeInTheDocument();
  });

  it.each([["RECEIVED", true], ["IN_REVIEW", true], ["APPROVED", true], ["NOT_STARTED", false], [undefined, true]])(
    "shows no card for %s (can request: %s)",
    async (status, canRequest) => {
      const { container } = card({ status, canRequest });
      await waitFor(() => expect(axios.get).toHaveBeenCalled());
      await Promise.resolve();
      expect(container).toBeEmptyDOMElement();
    }
  );

  it("links to the guide when texting is off, and closes the dialog it's in", () => {
    const onLeave = vi.fn();
    render(<MemoryRouter><TextingOffNote onLeave={onLeave} /></MemoryRouter>);
    const link = screen.getByRole("link", { name: "Set up texting" });
    expect(link).toHaveAttribute("href", "/settings/texting");
    fireEvent.click(link);
    expect(onLeave).toHaveBeenCalled();
  });

  it('answers "Why do I need this?" in a new tab', () => {
    render(<TextConsentFields agreed={false} method="" onChange={() => {}} />);
    const link = screen.getByRole("link", { name: /Why do I need this\?/ });
    expect(link).toHaveAttribute("href", "/settings/texting#why");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("has set words for the industries in the list, and job for anything typed in", () => {
    const words = Object.fromEntries(INDUSTRIES.map((i) => [i.label, jobWord(i.value)]));
    expect(words).toEqual({
      Roofing: "job", HVAC: "job", Plumbing: "job", Electrical: "job", Landscaping: "job", "General Contractor": "job",
      "Home services": "job", Cleaning: "visit", Salon: "appointment", "Auto repair": "appointment",
      "Auto detailing": "appointment", "Pet services": "appointment", Other: "job",
    });
    expect(jobWord("Chimney sweep")).toBe("job");
    expect(isListedIndustry("Chimney sweep")).toBe(false);
  });

  it("sends the public picture address to the API before the app's catch-all", () => {
    const { rewrites } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
    const at = rewrites.findIndex((r) => r.source === "/optin/:token");
    expect(rewrites[at].destination).toBe("https://api.reputul.com/api/v1/public/texting-proofs/:token");
    expect(at).toBeLessThan(rewrites.findIndex((r) => r.destination === "/index.html"));
  });
});
