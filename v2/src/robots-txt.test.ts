import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

type RobotsGroup = {
  userAgents: string[];
  disallows: string[];
};

const robotsPath = resolve(__dirname, "../../_site/robots.txt");

function parseRobotsGroups(content: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let currentGroup: RobotsGroup = { userAgents: [], disallows: [] };

  const appendCurrentGroup = () => {
    if (currentGroup.userAgents.length > 0) {
      groups.push(currentGroup);
    }
    currentGroup = { userAgents: [], disallows: [] };
  };

  for (const line of content.split(/\r?\n/)) {
    const trimmedLine = line.trim();
    if (trimmedLine === "") {
      appendCurrentGroup();
      continue;
    }
    if (trimmedLine.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf(":");
    if (separatorIndex === -1) {
      continue;
    }

    const directive = trimmedLine.slice(0, separatorIndex).trim().toLowerCase();
    const value = trimmedLine.slice(separatorIndex + 1).trim();
    if (directive === "user-agent") {
      currentGroup.userAgents.push(value);
    } else if (directive === "disallow") {
      currentGroup.disallows.push(value);
    }
  }
  appendCurrentGroup();

  return groups;
}

function isPathAllowed(groups: RobotsGroup[], path: string): boolean {
  const wildcardGroup = groups.find((group) =>
    group.userAgents.some((userAgent) => userAgent.toLowerCase() === "*"),
  );
  if (!wildcardGroup) {
    throw new Error("robots.txt must define a wildcard user-agent group");
  }

  return !wildcardGroup.disallows.some(
    (disallow) => disallow !== "" && path.startsWith(disallow),
  );
}

describe("robots.txt rules", () => {
  it("does not contain a Disallow directive", () => {
    expect(readFileSync(robotsPath, "utf8")).not.toMatch(/^\s*disallow\s*:/im);
  });

  it("allows crawling of every page", () => {
    const groups = parseRobotsGroups(readFileSync(robotsPath, "utf8"));

    for (const testCase of [
      { path: "/about.html", allowed: true },
      { path: "/privacypolicy.html", allowed: true },
      { path: "/termsofservice.html", allowed: true },
      { path: "/md/", allowed: true },
      { path: "/md/some-file.md", allowed: true },
      { path: "/", allowed: true },
    ]) {
      expect
        .soft(isPathAllowed(groups, testCase.path), testCase.path)
        .toBe(testCase.allowed);
    }
  });
});
