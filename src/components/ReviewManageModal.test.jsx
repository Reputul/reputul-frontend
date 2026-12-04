// ADDED (post replies from Reputul): the Manage window posts Google/Facebook replies through Reputul
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import axios from "axios";
import ReviewManageModal, { safeFacebookUrl } from "./ReviewManageModal";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const business = { id: 3, name: "Duckweed Digital Solutions" };
const fbReview = {
  id: 10, rating: 5, comment: "Great work", customerName: "Sean Kahra", createdAt: "2023-12-08T21:52:14Z",
  source: "facebook", canReplyOnPlatform: true, platformResponse: "Thanks for the review!",
  sourceReviewUrl: "https://www.facebook.com/351749837450359",
};

const open = (review, props = {}) =>
  render(<ReviewManageModal review={review} isOpen onClose={vi.fn()} businessName="Duckweed" business={business} {...props} />);

const writeAndPost = async (text, buttonName) => {
  await userEvent.click(screen.getByRole("button", { name: /^reply$/i }));
  await userEvent.type(screen.getByPlaceholderText(/type your reply here/i), text);
  await userEvent.click(screen.getByRole("button", { name: buttonName }));
};

describe("ReviewManageModal", () => {
  afterEach(() => vi.clearAllMocks());

  it("posts a Facebook reply through Reputul and shows it as the live reply", async () => {
    axios.post.mockResolvedValue({ data: { success: true, postedToPlatform: true } });
    const onReplyPosted = vi.fn();
    open(fbReview, { onReplyPosted });

    expect(screen.getByText("Thanks for the review!")).toBeInTheDocument();
    await writeAndPost("Thanks again, Sean!", /post to facebook/i);

    await waitFor(() => expect(onReplyPosted).toHaveBeenCalledWith(10, "Thanks again, Sean!"));
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reviews/10/reply"),
      { responseText: "Thanks again, Sean!" },
      expect.anything()
    );
    expect(screen.getByText("Thanks again, Sean!")).toBeInTheDocument();
  });

  it("offers 'Post as a new reply' and a direct 'Edit on Facebook' link when the reply was written on Facebook", async () => {
    axios.post
      .mockRejectedValueOnce({ response: { status: 409, data: { code: "REPLY_NOT_EDITABLE", error: "written on Facebook" } } })
      .mockResolvedValueOnce({ data: { success: true, postedToPlatform: true } });
    open(fbReview);

    await writeAndPost("Thanks again!", /post to facebook/i);

    expect(await screen.findByRole("alert")).toHaveTextContent(/written on facebook/i);
    expect(screen.getByRole("link", { name: /edit on facebook/i }))
      .toHaveAttribute("href", "https://www.facebook.com/351749837450359");

    await userEvent.click(screen.getByRole("button", { name: /post as a new reply/i }));
    await waitFor(() => expect(axios.post).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/v1/reviews/10/reply"),
      { responseText: "Thanks again!", asNewReply: true },
      expect.anything()
    ));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("shows the server's error when the platform rejects the reply", async () => {
    axios.post.mockRejectedValueOnce({ response: { status: 502, data: { error: "Facebook didn't accept the reply" } } });
    open(fbReview);

    await writeAndPost("Hi", /post to facebook/i);

    expect(await screen.findByText(/facebook didn't accept the reply/i)).toBeInTheDocument();
  });

  it("keeps copy-and-open for reviews Reputul can't answer directly", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    open({ ...fbReview, canReplyOnPlatform: false });

    await writeAndPost("Thanks!", /submit reply/i);

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Thanks!"));
    expect(axios.post).not.toHaveBeenCalled();
    expect(openSpy).toHaveBeenCalledWith("https://www.facebook.com/351749837450359", "_blank", "noopener,noreferrer");
    openSpy.mockRestore();
  });

  it("only trusts https facebook.com links", () => {
    expect(safeFacebookUrl("https://www.facebook.com/1")).toBe("https://www.facebook.com/1");
    expect(safeFacebookUrl("javascript:alert(1)")).toBeNull();
    expect(safeFacebookUrl("https://evil.example/facebook.com/")).toBeNull();
  });
});
