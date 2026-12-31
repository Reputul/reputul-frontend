// ADDED (logo storage)
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import axios from "axios";
import { toast } from "sonner";
import BusinessLogoUpload from "./BusinessLogoUpload";

vi.mock("axios");
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const OLD = "https://api.example.com/old.png";
const pick = (container, type, name = "logo") =>
  fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [new File(["x"], name, { type })] } });

describe("BusinessLogoUpload", () => {
  beforeEach(() => vi.resetAllMocks());

  it("refuses anything but PNG and JPG before sending it", () => {
    const { container } = render(<BusinessLogoUpload business={{ id: 7 }} />);
    pick(container, "image/svg+xml");
    pick(container, "image/webp");
    expect(toast.error).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenCalledWith("Use a PNG or JPG picture.");
    expect(axios.post).not.toHaveBeenCalled();
    expect(container.querySelector('input[type="file"]').accept).toBe("image/png,image/jpeg");
  });

  it("shows the server's reason when a file is refused", async () => {
    axios.post.mockRejectedValue({ response: { data: { error: "We couldn't read that picture." } } });
    const { container } = render(<BusinessLogoUpload business={{ id: 7 }} />);
    pick(container, "image/png");
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("We couldn't read that picture."));
  });

  it("says when the logo is gone, and shows the new one after an upload", async () => {
    axios.post.mockResolvedValue({ data: { logoUrl: "https://api.example.com/new.png" } });
    const { container } = render(<BusinessLogoUpload business={{ id: 7, logoUrl: OLD }} />);
    fireEvent.error(screen.getByAltText("Logo preview"));
    expect(screen.getByText("We can't find your logo. Please upload it again.")).toBeInTheDocument();
    pick(container, "image/jpeg");
    await waitFor(() => expect(screen.getByAltText("Logo preview").src).toBe("https://api.example.com/new.png"));
  });
});
