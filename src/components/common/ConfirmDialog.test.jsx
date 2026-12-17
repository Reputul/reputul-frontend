// ADDED (popups): ConfirmDialog opens, confirms, cancels, closes on Escape, traps and returns focus.
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ConfirmDialog, { useConfirm } from "./ConfirmDialog";

function Harness({ onResult, tone = "danger" }) {
  const [askConfirm, dialog] = useConfirm();
  return (
    <div>
      <button
        type="button"
        onClick={async () =>
          onResult(
            await askConfirm({
              title: "Delete Mike Smith?",
              message: "Their review requests stay in your history.",
              confirmLabel: "Delete customer",
              tone,
            })
          )
        }
      >
        Delete Mike
      </button>
      {dialog}
    </div>
  );
}

const flush = () => act(() => Promise.resolve());

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    render(<ConfirmDialog open={false} title="Hi" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens as an accessible dialog that names what will happen", () => {
    const onResult = vi.fn();
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Mike" }));
    const dialog = screen.getByRole("dialog", { name: "Delete Mike Smith?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Their review requests stay in your history.");
    expect(screen.getByRole("button", { name: "Delete customer" }).className).toMatch(/bg-red-600/);
  });

  it("resolves true on confirm and closes", async () => {
    const onResult = vi.fn();
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Mike" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete customer" }));
    await flush();
    expect(onResult).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("resolves false on Cancel", async () => {
    const onResult = vi.fn();
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Mike" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await flush();
    expect(onResult).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("resolves false on Escape and doesn't let Escape reach handlers underneath", async () => {
    const onResult = vi.fn();
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Mike" }));
    fireEvent.keyDown(document.activeElement, { key: "Escape" });
    await flush();
    expect(onResult).toHaveBeenCalledWith(false);
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener("keydown", outer);
  });

  it("focuses Cancel for deletes, traps Tab, and returns focus to the opener", async () => {
    render(<Harness onResult={() => {}} />);
    const opener = screen.getByRole("button", { name: "Delete Mike" });
    opener.focus();
    fireEvent.click(opener);
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirmBtn = screen.getByRole("button", { name: "Delete customer" });
    expect(cancel).toHaveFocus();

    confirmBtn.focus();
    fireEvent.keyDown(confirmBtn, { key: "Tab" });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(cancel, { key: "Tab", shiftKey: true });
    expect(confirmBtn).toHaveFocus();

    fireEvent.click(cancel);
    await flush();
    expect(opener).toHaveFocus();
  });

  it("uses the purple button and focuses it when the action isn't a delete", () => {
    render(<Harness onResult={() => {}} tone="primary" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Mike" }));
    const btn = screen.getByRole("button", { name: "Delete customer" });
    expect(btn.className).toMatch(/bg-\[#7d2ae8\]/);
    expect(btn).toHaveFocus();
  });
});
