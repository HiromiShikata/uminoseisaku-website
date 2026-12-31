import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

type PackageLockFile = {
  packages: Record<string, { version: string }>;
};

function isVersionAtLeast(version: string, floorVersion: string): boolean {
  const versionParts = version.split(".").map(Number);
  const floorParts = floorVersion.split(".").map(Number);
  for (let index = 0; index < floorParts.length; index += 1) {
    if (versionParts[index] !== floorParts[index]) {
      return versionParts[index] > floorParts[index];
    }
  }
  return true;
}

const packageVersionFloors = [
  { packageName: "typescript", floorVersion: "7.1.2" },
  {
    packageName: "@cloudflare/workers-types",
    floorVersion: "5.20261229.1",
  },
  { packageName: "@types/node", floorVersion: "26.6.12" },
  { packageName: "magic-string", floorVersion: "1.5.4" },
  { packageName: "vite", floorVersion: "8.4.6" },
  { packageName: "wrangler", floorVersion: "4.177.0" },
  { packageName: "ws", floorVersion: "8.23.4" },
  { packageName: "@playwright/test", floorVersion: "1.66.1" },
  { packageName: "vitest", floorVersion: "5.1.2" },
];

describe("dependency-update-20261231 version floors", () => {
  it.each(packageVersionFloors)(
    "package-lock.json resolves $packageName to at least $floorVersion",
    ({ packageName, floorVersion }) => {
      const lockfile = JSON.parse(
        readFileSync(resolve("package-lock.json"), "utf-8"),
      ) as PackageLockFile;
      const resolvedPackage = lockfile.packages[`node_modules/${packageName}`];
      expect(
        resolvedPackage,
        `expected package-lock.json to declare an entry for "node_modules/${packageName}"`,
      ).toBeDefined();
      expect(
        isVersionAtLeast(resolvedPackage.version, floorVersion),
        `expected ${packageName}'s package-lock.json version "${resolvedPackage.version}" to be at least "${floorVersion}"`,
      ).toBe(true);
    },
  );

  it.each(packageVersionFloors)(
    "installed $packageName resolves to at least $floorVersion",
    ({ packageName, floorVersion }) => {
      const installedPackage = JSON.parse(
        readFileSync(
          resolve(`node_modules/${packageName}/package.json`),
          "utf-8",
        ),
      ) as { version: string };
      expect(
        isVersionAtLeast(installedPackage.version, floorVersion),
        `expected installed ${packageName} version "${installedPackage.version}" to be at least "${floorVersion}"`,
      ).toBe(true);
    },
  );
});
