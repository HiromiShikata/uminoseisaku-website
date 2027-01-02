import { describe, expect, it } from "vitest";
import { constantTimeEquals } from "./constant-time-equals.ts";

describe("constantTimeEquals", () => {
  it.each([
    { name: "identical values", left: "metrics-key-1", right: "metrics-key-1", expected: true },
    { name: "same length, one character differs", left: "abc", right: "abd", expected: false },
    { name: "a prefix of the other value", left: "abc", right: "ab", expected: false },
    { name: "an extension of the other value", left: "ab", right: "abc", expected: false },
    { name: "both empty", left: "", right: "", expected: true },
    { name: "empty against non-empty", left: "", right: "x", expected: false },
    { name: "multibyte identical values", left: "鍵", right: "鍵", expected: true },
    { name: "multibyte different values", left: "鍵", right: "錠", expected: false },
  ])("$name", ({ left, right, expected }) => {
    expect(constantTimeEquals(left, right)).toBe(expected);
  });
});
