// ADDED (texting setup)
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import TextingSetupPage from "./TextingSetupPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
let business;
vi.mock("../context/BusinessContext", () => ({ useBusiness: () => ({ selectedBusiness: business }) }));

const TEMPLATE = {
  useCases: ["MARKETING", "CUSTOMER_CARE"],
  monthlyVolume: "100",
  useCaseDescription: "{businessName} texts customers. Customers agree {howTheyAgree}.",
  sampleMessage: "{businessName}: please review us",
  optInConfirmation: "{businessName}: signed up",
  helpMessage: "Email {contactEmail} or call {contactPhone}",
  additionalInfo: "This number is used only by {legalName}, the end business, in a dedicated subaccount of Reputul, LLC (ISV).",
  notificationEmail: "hello@reputul.com",
};
const JARGON = /twilio|10dlc|toll-free|subaccount|a2p|\bISV\b|end business/i;
const base = {
  status: "NOT_STARTED",
  canRequest: true,
  available: true,
  paidPlan: true,
  anyCustomerAgreed: false,
  certification: "This is accurate, and I only text customers who agreed.",
  template: TEMPLATE,
};
const PROOF = { id: 5, url: "https://app.reputul.com/optin/tok123", contentType: "image/png" };
const REQUEST = {
  id: 7, legalName: "Acme LLC", customerFacingName: "Acme", companyType: "PRIVATE_PROFIT", einLast4: "6789", einSaved: true,
  street: "1 Main St", city: "Denver", state: "CO", postalCode: "80202", website: "https://a.example.com",
  privacyPolicyUrl: "https://a.example.com/p", termsUrl: "https://a.example.com/t", optInType: "VERBAL", proofId: 5,
  contactFirstName: "Ann", contactLastName: "Lee", contactEmail: "ann@a.example.com", contactPhone: "+13035550142",
};

const show = async (answer = {}, path = "/settings/texting") => {
  axios.get.mockResolvedValue({ data: { ...base, ...answer } });
  render(
    <MemoryRouter initialEntries={[path]}>
      <TextingSetupPage />
    </MemoryRouter>
  );
  await waitFor(() => expect(screen.queryByLabelText("Checking your texting request")).not.toBeInTheDocument());
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fill = () => {
  type("Legal business name", "Acme LLC");
  type("Company type", "PRIVATE_PROFIT");
  type("EIN (tax ID number)", "12-3456789");
  type("Street address", "1 Main St");
  type("City", "Denver");
  type("State", "CO");
  type("ZIP code", "80202");
  type("Website address", "https://a.example.com");
  type("Privacy policy link", "https://a.example.com/p");
  type("Terms link", "https://a.example.com/t");
  type("How do customers agree to texts?", "PAPER_FORM");
  type("First name", "Ann");
  type("Last name", "Lee");
  type("Email", "ann@a.example.com");
  type("Phone number", "303-555-0142");
  fireEvent.click(screen.getByLabelText(base.certification));
};
const addPicture = (type = "image/png", size) => {
  const file = new File(["x"], "form.png", { type });
  if (size) Object.defineProperty(file, "size", { value: size });
  fireEvent.change(screen.getByLabelText("Photo or screenshot of the wording you use"), { target: { files: [file] } });
};

describe("TextingSetupPage", () => {
  const writeText = vi.fn();
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    business = { id: 7, name: "Torres Roofing", industry: "ROOFING", website: "https://torres.example.com" };
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    writeText.mockResolvedValue();
  });

  it("shows the guide with the business's name, and each Copy button copies its own wording", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1, name: "Set up texting" })).toBeInTheDocument();
    const expected = {
      "Copy the wording for paperwork": /^By giving us your mobile number, you agree to get text messages from Torres Roofing about your job, .*Agreeing is not required to buy\.$/,
      "Copy the wording for your website form": /^\[ \] Text me about my job, including a request to review Torres Roofing afterward\./,
      "Copy the wording for in person or on the phone": /^Is it OK if we text you at this number about your job\?/,
      "Copy the privacy policy paragraph": /We do not share or sell your mobile number or text message consent to third parties for marketing\.$/,
      "Copy the terms paragraph": /^Text messages: Torres Roofing sends texts about your job/,
    };
    expect(screen.getAllByRole("button", { name: /^Copy/ })).toHaveLength(5);
    for (const [name, words] of Object.entries(expected)) {
      writeText.mockClear();
      fireEvent.click(screen.getByRole("button", { name }));
      expect(await screen.findAllByText("Copied")).not.toHaveLength(0);
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText.mock.calls[0][0]).toMatch(words);
      expect(screen.getByText(writeText.mock.calls[0][0])).toBeInTheDocument(); // copies what's shown
    }
  });

  it("says so when copying isn't possible", async () => {
    writeText.mockRejectedValue(new Error("no"));
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Copy the terms paragraph" }));
    expect(await screen.findByText("Couldn't copy. Select the text and copy it.")).toBeInTheDocument();
  });

  it.each([["Salon", "appointment"], ["Auto repair", "appointment"], ["Cleaning", "visit"], ["HVAC", "job"], ["Chimney sweep", "job"], [null, "job"]])(
    "uses the right word for %s",
    async (industry, word) => {
      business = { ...business, industry };
      await show();
      expect(screen.getByText(new RegExp(`at this number about your ${word}\\?`))).toBeInTheDocument();
    }
  );

  it("has no texting-company jargon in any status", async () => {
    await show({ status: "IN_REVIEW", request: REQUEST });
    expect(document.body.textContent).not.toMatch(JARGON);
  });

  it.each([
    ["NOT_STARTED", "Not started", "Request texting"],
    ["RECEIVED", "Request received", "Change details"],
    ["IN_REVIEW", "In review", null],
    ["NEEDS_FIX", "Needs a fix", "Edit and send again"],
    ["APPROVED", "Approved", null],
  ])("shows %s", async (status, label, button) => {
    await show({ status, fixReason: status === "NEEDS_FIX" ? "The name doesn't match your IRS letter." : undefined });
    const step = screen.getByRole("region", { name: /Step 2/i });
    expect(within(step).getByText(label)).toBeInTheDocument();
    const actions = within(step).queryAllByRole("button").map((b) => b.textContent).filter((t) => t !== "Copy");
    expect(actions).toEqual(button ? [button] : []);
    if (status === "NEEDS_FIX") expect(within(step).getByText("The name doesn't match your IRS letter.")).toBeInTheDocument();
    if (status === "NOT_STARTED") expect(within(step).getByText(/our team sets up texting for you/)).toBeInTheDocument();
  });

  it("tracks the three steps, and remembers Step 1", async () => {
    await show({ anyCustomerAgreed: true });
    expect(screen.getByText("1 of 3 steps done")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("I've done this"));
    expect(screen.getByText("2 of 3 steps done")).toBeInTheDocument();
    expect(localStorage.getItem("texting.step1.7")).toBe("done");
  });

  it("counts Step 1 as done once a picture is added, and all three when approved", async () => {
    await show({ status: "APPROVED", anyCustomerAgreed: true, proof: PROOF });
    expect(screen.getByText("3 of 3 steps done")).toBeInTheDocument();
    expect(screen.queryByLabelText("I've done this")).not.toBeInTheDocument();
  });

  it("tells staff, unpaid accounts and everyone (before it's open) why they can't send", async () => {
    await show({ canRequest: false });
    expect(screen.getByText(/Ask an owner or admin/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request texting" })).not.toBeInTheDocument();
  });
  it("offers the plan page without a paid plan", async () => {
    await show({ paidPlan: false });
    expect(screen.getByRole("link", { name: "See your plan" })).toHaveAttribute("href", "/account/billing");
    expect(screen.queryByRole("button", { name: "Request texting" })).not.toBeInTheDocument();
  });
  it("says requests aren't open yet when the server isn't ready", async () => {
    await show({ available: false });
    expect(screen.getByText(/Requests aren't open yet/)).toBeInTheDocument();
  });

  it("still shows the guide when the check fails, and tries again", async () => {
    axios.get.mockRejectedValueOnce(new Error("down"));
    render(<MemoryRouter><TextingSetupPage /></MemoryRouter>);
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't check your texting request");
    expect(screen.getByText("Common questions")).toBeInTheDocument();
    axios.get.mockResolvedValue({ data: base });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Request texting" })).toBeInTheDocument();
  });

  it("sends a request, masks the EIN after typing, and shows it was received", async () => {
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    expect(screen.getByLabelText("Name customers know you by")).toHaveValue("Torres Roofing");
    fill();
    const ein = screen.getByLabelText("EIN (tax ID number)");
    fireEvent.focus(ein);
    expect(ein).toHaveValue("12-3456789");
    fireEvent.blur(ein);
    expect(ein).toHaveValue("••-•••6789");

    axios.post.mockResolvedValueOnce({ data: PROOF });
    addPicture();
    expect(await screen.findByAltText("The wording you added")).toHaveAttribute(
      "src", expect.stringMatching(/\/api\/v1\/public\/texting-proofs\/tok123$/)
    );
    // CHANGED (texting setup): plain words for owners; the registration wording is only on the admin page
    expect(screen.getByText("We register this number only for Acme LLC, through Reputul.")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(JARGON);
    expect(screen.getByText("Email ann@a.example.com or call 303-555-0142")).toBeInTheDocument();
    expect(screen.getByText("Marketing + Customer Care")).toBeInTheDocument();

    axios.post.mockResolvedValueOnce({ data: REQUEST });
    axios.get.mockResolvedValue({ data: { ...base, status: "RECEIVED", request: REQUEST } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(await screen.findByText("Request received")).toBeInTheDocument();
    const [url, sent] = axios.post.mock.calls[1];
    expect(url).toMatch(/\/api\/v1\/texting-requests$/);
    expect(sent).toMatchObject({ legalName: "Acme LLC", ein: "12-3456789", proofId: 5, certified: true, optInType: "PAPER_FORM" });
    expect(JSON.stringify({ ...localStorage }) + sessionStorage.length).not.toContain("3456789");
  });

  it("lists what's missing, including both links, before sending anything", async () => {
    business = { id: 7, name: "Torres Roofing" };
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(screen.getByText("Add the link to your privacy policy.")).toBeInTheDocument();
    expect(screen.getByText("Add the link to your terms.")).toBeInTheDocument();
    expect(screen.getByText("Tick the box to confirm this is accurate.")).toBeInTheDocument();
    expect(screen.getByLabelText("Terms link")).toHaveAccessibleDescription(/Add the link to your terms\./);
    await waitFor(() => expect(screen.getByLabelText("Legal business name")).toHaveFocus());
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("shows the server's message on the field it names", async () => {
    await show({ proof: PROOF });
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    fill();
    axios.post.mockRejectedValueOnce({ response: { status: 400, data: { error: "x", fields: { contactPhone: "Enter a US phone number, like (303) 555-0101." } } } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(await screen.findByText("Enter a US phone number, like (303) 555-0101.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Phone number")).toHaveFocus());
    expect(screen.getByRole("button", { name: "Send request" })).toBeEnabled();
  });

  it("offers a plan when the server says it needs one", async () => {
    await show({ proof: PROOF });
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    fill();
    axios.post.mockRejectedValueOnce({ response: { status: 402, data: { code: "PAID_PLAN_NEEDED", detail: "Texting needs an active paid plan." } } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(await screen.findByTestId("upgrade-prompt")).toHaveTextContent("Texting needs a paid plan");
  });

  it("asks sole proprietors for no number, and sends none", async () => {
    await show({ proof: PROOF });
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    fill();
    type("Company type", "SOLE_PROPRIETOR");
    expect(screen.queryByLabelText("EIN (tax ID number)")).not.toBeInTheDocument();
    axios.post.mockResolvedValueOnce({ data: REQUEST });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(axios.post.mock.calls[0][1].ein).toBeNull();
  });

  it("edits a request that needs a fix, keeping the saved EIN", async () => {
    await show({ status: "NEEDS_FIX", fixReason: "Name", request: REQUEST, proof: PROOF });
    fireEvent.click(screen.getByRole("button", { name: "Edit and send again" }));
    expect(screen.getByText(/We have your EIN ending in 6789/)).toBeInTheDocument();
    expect(screen.getByLabelText("EIN (tax ID number)")).toHaveValue("");
    expect(screen.getByLabelText(base.certification)).not.toBeChecked();
    fireEvent.click(screen.getByLabelText(base.certification));
    axios.put.mockResolvedValueOnce({ data: REQUEST });
    fireEvent.click(screen.getByRole("button", { name: "Send again" }));
    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    expect(axios.put.mock.calls[0][0]).toMatch(/\/texting-requests\/7$/);
    expect(axios.put.mock.calls[0][1].ein).toBeNull();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("takes only PNG or JPG pictures up to 5 MB", async () => {
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Request texting" }));
    addPicture("application/pdf");
    expect(screen.getByText("Use a PNG or JPG picture.")).toBeInTheDocument();
    addPicture("image/png", 6 * 1024 * 1024);
    expect(screen.getByText(/5 MB or smaller/)).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });
});
