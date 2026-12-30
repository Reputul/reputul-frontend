// ADDED (popups)
import { describe, it, expect } from "vitest";
import { friendlyError, isReadableMessage } from "./friendlyError";

const err = (data, status = 400) => ({ response: { status, data } });

describe("friendlyError", () => {
  it("uses the server's error sentence", () => {
    expect(friendlyError(err({ error: "A customer with this email already exists." }), "x")).toBe(
      "A customer with this email already exists."
    );
  });

  it("falls back to detail (problem+json)", () => {
    expect(friendlyError(err({ detail: "Phone number is not valid." }), "x")).toBe("Phone number is not valid.");
  });

  it("ignores bare codes, exceptions and stack traces", () => {
    expect(friendlyError(err({ error: "INTERNAL_ERROR" }), "fallback")).toBe("fallback");
    expect(friendlyError(err({ error: "java.lang.NullPointerException: boom" }), "fallback")).toBe("fallback");
    expect(friendlyError(err({ message: "Something at com.reputul.Foo.bar(Foo.java:12)" }), "fallback")).toBe(
      "fallback"
    );
    expect(friendlyError(err("<html>502</html>"), "fallback")).toBe("fallback");
  });

  it("explains network failures", () => {
    expect(friendlyError({ message: "Network Error" })).toMatch(/connection/);
  });

  it("rejects single words and very long text", () => {
    expect(isReadableMessage("Forbidden")).toBe(false);
    expect(isReadableMessage("a ".repeat(200))).toBe(false);
  });
});
