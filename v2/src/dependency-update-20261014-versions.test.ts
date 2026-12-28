import { readFileSync } from "fs";
import { resolve } from "path";
import { spawnSync } from "child_process";
import { describe, expect, it } from "vitest";

type PackageLockFile = {
  packages: Record<string, { version: string }>;
};

type PackageJsonFile = {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  overrides?: Record<string, string>;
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

describe("dependency-update-20261014 scheduled version pins", () => {
  const lockfilePackageFloors: Array<{
    packageName: string;
    lockfileKey: string;
    floorVersion: string;
  }> = [
    {
      packageName: "@astrojs/mdx",
      lockfileKey: "node_modules/@astrojs/mdx",
      floorVersion: "8.0.3",
    },
    {
      packageName: "@storybook/react-vite",
      lockfileKey: "node_modules/@storybook/react-vite",
      floorVersion: "10.6.1",
    },
    {
      packageName: "@vitejs/plugin-react",
      lockfileKey: "node_modules/@vitejs/plugin-react",
      floorVersion: "6.1.2",
    },
    {
      packageName: "astro",
      lockfileKey: "node_modules/astro",
      floorVersion: "7.4.7",
    },
    {
      packageName: "prettier",
      lockfileKey: "node_modules/prettier",
      floorVersion: "3.9.10",
    },
    {
      packageName: "storybook",
      lockfileKey: "node_modules/storybook",
      floorVersion: "10.6.1",
    },
    {
      packageName: "vite",
      lockfileKey: "node_modules/vite",
      floorVersion: "8.3.4",
    },
  ];

  it.each(lockfilePackageFloors)(
    "package-lock.json resolves $packageName to at least $floorVersion",
    ({ packageName, lockfileKey, floorVersion }) => {
      const lockfilePath = resolve("package-lock.json");
      const lockfile = JSON.parse(
        readFileSync(lockfilePath, "utf-8"),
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

  it("package.json pins @vitejs/plugin-react to an exact version at least 6.1.2", () => {
    const pkgJsonPath = resolve("package.json");
    const pkgJson = JSON.parse(
      readFileSync(pkgJsonPath, "utf-8"),
    ) as PackageJsonFile;
    const declaredVersion = pkgJson.devDependencies["@vitejs/plugin-react"];
    expect(
      declaredVersion,
      'expected package.json devDependencies to declare "@vitejs/plugin-react"',
    ).toBeDefined();
    expect(
      /^[\^~]/.test(declaredVersion),
      `expected package.json's "@vitejs/plugin-react" declaration "${declaredVersion}" to remain an exact pin (no ^ or ~ prefix)`,
    ).toBe(false);
    expect(
      isVersionAtLeast(declaredVersion, "6.1.2"),
      `expected package.json's declared "@vitejs/plugin-react" version "${declaredVersion}" to be at least "6.1.2"`,
    ).toBe(true);
  });

  const declaredPackageVersions: Array<{
    dependencySection: "dependencies" | "devDependencies";
    packageName: string;
    declaredVersion: string;
  }> = [
    {
      dependencySection: "dependencies",
      packageName: "@astrojs/react",
      declaredVersion: "^7.1.10",
    },
    {
      dependencySection: "devDependencies",
      packageName: "@types/node",
      declaredVersion: "26.6.12",
    },
  ];

  it.each(declaredPackageVersions)(
    "package.json declares $packageName as $declaredVersion",
    ({ dependencySection, packageName, declaredVersion }) => {
      const pkgJsonPath = resolve("package.json");
      const pkgJson = JSON.parse(
        readFileSync(pkgJsonPath, "utf-8"),
      ) as PackageJsonFile;
      const actualDeclaredVersion = pkgJson[dependencySection][packageName];
      expect(
        actualDeclaredVersion,
        `expected package.json ${dependencySection} to declare "${packageName}"`,
      ).toBeDefined();
      expect(
        actualDeclaredVersion,
        `expected package.json's "${packageName}" declaration to be "${declaredVersion}", got "${actualDeclaredVersion}"`,
      ).toBe(declaredVersion);
    },
  );

  const lockedPackageVersions: Array<{
    packageName: string;
    lockfileKey: string;
    lockedVersion: string;
  }> = [
    {
      packageName: "@astrojs/react",
      lockfileKey: "node_modules/@astrojs/react",
      lockedVersion: "7.1.10",
    },
    {
      packageName: "@types/node",
      lockfileKey: "node_modules/@types/node",
      lockedVersion: "26.6.12",
    },
  ];

  it.each(lockedPackageVersions)(
    "package-lock.json locks $packageName at $lockedVersion",
    ({ packageName, lockfileKey, lockedVersion }) => {
      const lockfilePath = resolve("package-lock.json");
      const lockfile = JSON.parse(
        readFileSync(lockfilePath, "utf-8"),
      ) as PackageLockFile;
      const resolvedPackage = lockfile.packages[lockfileKey];
      expect(
        resolvedPackage,
        `expected package-lock.json to declare an entry for "${lockfileKey}"`,
      ).toBeDefined();
      expect(
        resolvedPackage.version,
        `expected ${packageName}'s package-lock.json version to be "${lockedVersion}", got "${resolvedPackage.version}"`,
      ).toBe(lockedVersion);
    },
  );
});

describe("Storybook security advisory version floors", () => {
  const patchedStorybookVersion = "10.6.2";
  const storybookPackages = [
    {
      packageName: "@storybook/react-vite",
      lockfileKey: "node_modules/@storybook/react-vite",
    },
    {
      packageName: "storybook",
      lockfileKey: "node_modules/storybook",
    },
  ];

  it.each(storybookPackages)(
    "package-lock.json resolves $packageName to the patched minimum",
    ({ packageName, lockfileKey }) => {
      const lockfilePath = resolve("package-lock.json");
      const lockfile = JSON.parse(
        readFileSync(lockfilePath, "utf-8"),
      ) as PackageLockFile;
      const resolvedPackage = lockfile.packages[lockfileKey];
      expect(
        resolvedPackage,
        `expected package-lock.json to declare an entry for "${lockfileKey}"`,
      ).toBeDefined();
      expect(
        isVersionAtLeast(resolvedPackage.version, patchedStorybookVersion),
        `expected ${packageName}'s package-lock.json version "${resolvedPackage.version}" to be at least the patched minimum "${patchedStorybookVersion}"`,
      ).toBe(true);
    },
  );

  it.each(storybookPackages)(
    "package.json declares $packageName at the patched minimum",
    ({ packageName }) => {
      const pkgJsonPath = resolve("package.json");
      const pkgJson = JSON.parse(
        readFileSync(pkgJsonPath, "utf-8"),
      ) as PackageJsonFile;
      const declaredVersion = pkgJson.devDependencies[packageName];
      expect(
        declaredVersion,
        `expected package.json devDependencies to declare "${packageName}"`,
      ).toBeDefined();
      expect(
        isVersionAtLeast(
          declaredVersion.replace(/^[\^~]/, ""),
          patchedStorybookVersion,
        ),
        `expected package.json's "${packageName}" declaration "${declaredVersion}" to start at the patched minimum "${patchedStorybookVersion}"`,
      ).toBe(true);
    },
  );
});

describe("dependency security advisory version floors", () => {
  const advisoryPackageFloors = [
    { packageName: "glob", floorVersion: "14.0.6" },
    { packageName: "minimatch", floorVersion: "11.0.10" },
    { packageName: "undici", floorVersion: "8.12.2" },
    { packageName: "zod", floorVersion: "4.6.6" },
  ];

  it.each(advisoryPackageFloors)(
    "package.json overrides $packageName to at least $floorVersion",
    ({ packageName, floorVersion }) => {
      const pkgJsonPath = resolve("package.json");
      const pkgJson = JSON.parse(
        readFileSync(pkgJsonPath, "utf-8"),
      ) as PackageJsonFile;
      const declaredVersion = pkgJson.overrides?.[packageName];
      expect(
        declaredVersion,
        `expected package.json overrides to declare "${packageName}"`,
      ).toBeDefined();
      if (declaredVersion === undefined) return;
      expect(
        isVersionAtLeast(declaredVersion.replace(/^[^0-9]*/, ""), floorVersion),
        `expected package.json's "${packageName}" override "${declaredVersion}" to be at least "${floorVersion}"`,
      ).toBe(true);
    },
  );

  it.each(advisoryPackageFloors)(
    "package-lock.json resolves $packageName to at least $floorVersion",
    ({ packageName, floorVersion }) => {
      const lockfilePath = resolve("package-lock.json");
      const lockfile = JSON.parse(
        readFileSync(lockfilePath, "utf-8"),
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

  it("osv-scanner reports none of the specified advisory identifiers", () => {
    const result = spawnSync(
      "osv-scanner",
      ["--lockfile=v2/package-lock.json"],
      { cwd: resolve(".."), encoding: "utf-8", timeout: 60_000 },
    );
    const output = `${result.stdout}${result.stderr}`;
    expect(
      result.status,
      result.error
        ? `osv-scanner failed to start: ${result.error.message}`
        : `osv-scanner exited with status ${result.status}`,
    ).toBe(0);
    for (const advisoryId of [
      "GHSA-4qv8-2p9j-2685",
      "GHSA-f72v-6w45-q472",
      "GHSA-xjj6-f33q-929c",
      "GHSA-mrhx-c7xc-m3w5",
      "GHSA-3g3m-2fjr-6pw4",
      "GHSA-g3hv-75wg-m249",
      "GHSA-mh32-jxcr-mh9f",
      "GHSA-r3h5-4585-7x3w",
      "GHSA-qxr8-q827-836c",
      "GHSA-3924-r96c-gp9w",
    ]) {
      expect(output).not.toContain(advisoryId);
    }
  });
});
