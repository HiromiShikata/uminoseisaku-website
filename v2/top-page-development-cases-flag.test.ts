import { describe, expect, it } from "vitest";
import {
  topPageDevelopmentCasesCommittedValue,
  topPageDevelopmentCasesEnabled,
} from "./top-page-development-cases-flag.mjs";

describe("topPageDevelopmentCasesEnabled", () => {
  it.each([
    {
      name: "no override uses the committed value",
      override: undefined,
      expected: topPageDevelopmentCasesCommittedValue,
    },
    {
      name: "an empty override uses the committed value",
      override: "",
      expected: topPageDevelopmentCasesCommittedValue,
    },
    { name: "override 1 turns the section on", override: "1", expected: true },
    {
      name: "override 0 turns the section off",
      override: "0",
      expected: false,
    },
    {
      name: "any other value turns the section off",
      override: "true",
      expected: false,
    },
  ])("$name", ({ override, expected }) => {
    expect(topPageDevelopmentCasesEnabled(override)).toBe(expected);
  });

  it("commits the section on so the approved content is published", () => {
    expect(topPageDevelopmentCasesCommittedValue).toBe(true);
  });
});
