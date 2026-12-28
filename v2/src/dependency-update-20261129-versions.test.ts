import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

type PackageLockFile = {
  packages: Record<string, { version: string }>;
};

type PackageJsonFile = {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

function isVersionAtLeast(version: string, floorVersion: string): boolean {
  const [major, minor, patch] = version.split(".").map(Number);
  const [floorMajor, floorMinor, floorPatch] = floorVersion
    .split(".")
    .map(Number);
  if (major !== floorMajor) return major > floorMajor;
  if (minor !== floorMinor) return minor > floorMinor;
  return patch >= floorPatch;
}

describe("dependency-update-20261129 minimum version floors", () => {
  const lockfilePackageFloors: Array<{
    packageName: string;
    lockfileKey: string;
    floorVersion: string;
  }> = [
    {
      packageName: "@astrojs/react",
      lockfileKey: "node_modules/@astrojs/react",
      floorVersion: "7.1.9",
    },
    {
      packageName: "@storybook/react-vite",
      lockfileKey: "node_modules/@storybook/react-vite",
      floorVersion: "10.6.8",
    },
    {
      packageName: "@testing-library/jest-dom",
      lockfileKey: "node_modules/@testing-library/jest-dom",
      floorVersion: "8.0.0",
    },
    {
      packageName: "@types/node",
      lockfileKey: "node_modules/@types/node",
      floorVersion: "26.6.6",
    },
    {
      packageName: "pdfjs-dist",
      lockfileKey: "node_modules/pdfjs-dist",
      floorVersion: "6.5.438",
    },
    {
      packageName: "storybook",
      lockfileKey: "node_modules/storybook",
      floorVersion: "10.6.8",
    },
    {
      packageName: "unpdf",
      lockfileKey: "node_modules/unpdf",
      floorVersion: "2.2.1",
    },
    {
      packageName: "vitest",
      lockfileKey: "node_modules/vitest",
      floorVersion: "5.1.1",
    },
  ];

  it.each(lockfilePackageFloors)(
    "package-lock.json resolves $packageName to at least $floorVersion",
    ({ packageName, lockfileKey, floorVersion }) => {
      const lockfile = JSON.parse(
        readFileSync(resolve("package-lock.json"), "utf-8"),
      ) as PackageLockFile;
      const resolvedPackage = lockfile.packages[lockfileKey];
      expect(
        resolvedPackage,
        `expected package-lock.json to declare an entry for "${lockfileKey}"`,
      ).toBeDefined();
      expect(
        isVersionAtLeast(resolvedPackage.version, floorVersion),
        `expected ${packageName}'s package-lock.json version "${resolvedPackage.version}" to be at least "${floorVersion}"`,
      ).toBe(true);
    },
  );

  it("package.json declares pdfjs-dist as an exact pin at 6.5.438", () => {
    const pkgJson = JSON.parse(
      readFileSync(resolve("package.json"), "utf-8"),
    ) as PackageJsonFile;
    expect(pkgJson.devDependencies["pdfjs-dist"]).toBe("6.5.438");
  });
});
