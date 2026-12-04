// ADDED (Facebook reviews): reply window per platform
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import axios from "axios";
import ReplyReviewModal from "./ReplyReviewModal";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const business = { id: 3, name: "Duckweed Digital Solutions" };
const base = { id: 9, rating: 5, comment: "Super helpful", customerName: "Pat Lee" };

describe("ReplyReviewModal", () => {
  afterEach(() => vi.clearAllMocks());

  it("lets the owner reply to a Facebook review from Reputul when the story is known", async () => {
    axios.post.mockResolvedValue({ data: { success: true, postedToPlatform: true } });
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const onReplySuccess = vi.fn();

    render(
      <ReplyReviewModal
        review={{ ...base, source: "facebook", canReplyOnPlatform: true }}
        business={business}
        onClose={vi.fn()}
        onReplySuccess={onReplySuccess}
      />
    );

    expect(screen.getByText(/this will post directly to facebook/i)).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText(/write your reply/i), "Thanks Pat!");
    await userEvent.click(screen.getByRole("button", { name: /post to facebook/i }));

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/reviews/9/reply"),
      { responseText: "Thanks Pat!" },
      expect.anything()
    );
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("✅ Reply posted to Facebook successfully!"));
    expect(onReplySuccess).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it("sends older Facebook reviews to Facebook and explains reconnecting", () => {
    render(
      <ReplyReviewModal review={{ ...base, source: "facebook" }} business={business} onClose={vi.fn()} onReplySuccess={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /go to facebook/i })).toBeInTheDocument();
    expect(screen.getByText(/reconnect facebook in settings/i)).toBeInTheDocument();
  });

  it("still posts Google replies to Google", () => {
    render(
      <ReplyReviewModal
        review={{ ...base, source: "google_my_business", canReplyOnPlatform: true }}
        business={business}
        onClose={vi.fn()}
        onReplySuccess={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /post to google/i })).toBeInTheDocument();
  });

  // ADDED (Facebook replies)
  it("offers to post as a new reply when the current Facebook reply was written on Facebook", async () => {
    axios.post
      .mockRejectedValueOnce({ response: { status: 409, data: { code: "REPLY_NOT_EDITABLE", error: "written on Facebook" } } })
      .mockResolvedValueOnce({ data: { success: true, postedToPlatform: true } });
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const onReplySuccess = vi.fn();

    render(
      <ReplyReviewModal
        review={{ ...base, source: "facebook", canReplyOnPlatform: true, platformResponse: "Thanks for the review!" }}
        business={business}
        onClose={vi.fn()}
        onReplySuccess={onReplySuccess}
      />
    );

    await userEvent.type(screen.getByPlaceholderText(/write your reply/i), "Thanks again!");
    await userEvent.click(screen.getByRole("button", { name: /post to facebook/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/written on facebook/i);
    expect(alertSpy).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: /post as a new reply/i }));

    await waitFor(() => expect(onReplySuccess).toHaveBeenCalled());
    expect(axios.post).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/v1/reviews/9/reply"),
      { responseText: "Thanks again!", asNewReply: true },
      expect.anything()
    );
    alertSpy.mockRestore();
  });
});
