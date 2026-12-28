import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const sourceRoots = ["v2/src", "v2/e2e", "docs", ".github"];
const apiKeyLiteralPattern = /AIza[A-Za-z0-9_-]{30,}/g;

describe("Google Maps source safety", () => {
  it("does not track a Google Maps API key literal", () => {
    const trackedFiles = execFileSync(
      "git",
      ["ls-files", "--", ...sourceRoots],
      { cwd: repositoryRoot, encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .filter(Boolean);
    const violations: string[] = [];

    for (const relativePath of trackedFiles) {
      const contents = readFileSync(
        resolve(repositoryRoot, relativePath),
        "utf8",
      );
      contents.split("\n").forEach((line, index) => {
        if (apiKeyLiteralPattern.test(line)) {
          violations.push(`${relativePath}:${index + 1}`);
        }
        apiKeyLiteralPattern.lastIndex = 0;
      });
    }

    expect(violations).toEqual([]);
  });
});
