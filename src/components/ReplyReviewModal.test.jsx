// ADDED (Facebook reviews): reply window per platform
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import axios from "axios";
import ReplyReviewModal, { facebookReviewLink } from "./ReplyReviewModal";

vi.mock("axios");
// CHANGED (popups): success shows as a sonner toast instead of window.alert
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
import { toast } from "sonner";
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
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Reply posted to Facebook")); // CHANGED (popups)
    expect(alertSpy).not.toHaveBeenCalled();
    expect(onReplySuccess).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it("sends older Facebook reviews to Facebook and explains reconnecting", () => {
    render(
      <ReplyReviewModal review={{ ...base, source: "facebook" }} business={business} onClose={vi.fn()} onReplySuccess={vi.fn()} />
    );
    // CHANGED (Facebook replies): a real link; no review URL and no Page id -> Facebook itself, never a broken URL
    expect(screen.getByRole("link", { name: /go to facebook/i })).toHaveAttribute("href", "https://www.facebook.com/");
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
        review={{ ...base, source: "facebook", canReplyOnPlatform: true, platformResponse: "Thanks for the review!",
          sourceReviewUrl: "https://www.facebook.com/351749837450359" }}
        business={business}
        onClose={vi.fn()}
        onReplySuccess={onReplySuccess}
      />
    );

    await userEvent.type(screen.getByPlaceholderText(/write your reply/i), "Thanks again!");
    await userEvent.click(screen.getByRole("button", { name: /post to facebook/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/written on facebook/i);
    expect(alertSpy).not.toHaveBeenCalled();
    // "Edit on Facebook" links straight to this review on Facebook
    const editLink = screen.getByRole("link", { name: /edit on facebook/i });
    expect(editLink).toHaveAttribute("href", "https://www.facebook.com/351749837450359");
    expect(editLink).toHaveAttribute("target", "_blank");
    expect(editLink).toHaveAttribute("rel", expect.stringContaining("noopener"));

    await userEvent.click(screen.getByRole("button", { name: /post as a new reply/i }));

    await waitFor(() => expect(onReplySuccess).toHaveBeenCalled());
    expect(axios.post).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/v1/reviews/9/reply"),
      { responseText: "Thanks again!", asNewReply: true },
      expect.anything()
    );
    alertSpy.mockRestore();
  });

  it("only links to real https Facebook URLs", () => {
    expect(facebookReviewLink({ sourceReviewUrl: "https://www.facebook.com/123" })).toBe("https://www.facebook.com/123");
    expect(facebookReviewLink({ sourceReviewUrl: "javascript:alert(1)" })).toBeNull();
    expect(facebookReviewLink({ sourceReviewUrl: "https://evil.example/facebook.com/1" })).toBeNull();
    expect(facebookReviewLink({})).toBeNull();
  });
});

// ADDED (popups): errors show under the reply box, in plain words, never as a browser alert
describe("ReplyReviewModal errors", () => {
  afterEach(() => vi.clearAllMocks());

  it("shows the server's sentence, not a bare code", async () => {
    axios.post.mockRejectedValueOnce({ response: { status: 500, data: { error: "INTERNAL_ERROR" } } });
    render(<ReplyReviewModal review={{ ...base, source: "facebook", canReplyOnPlatform: true }} business={business} onClose={vi.fn()} onReplySuccess={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText(/write your reply/i), "Thanks!");
    await userEvent.click(screen.getByRole("button", { name: /post to facebook/i }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't post your reply. Try again.");
    expect(alert).not.toHaveTextContent("INTERNAL_ERROR");
  });
});
