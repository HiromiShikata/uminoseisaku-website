import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { optimize } from "svgo";

type PackageLockFile = {
  packages: Record<string, { version: string }>;
};

type PackageJsonFile = {
  overrides?: Record<string, string>;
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
  { packageName: "css-select", floorVersion: "7.0.0" },
  { packageName: "domutils", floorVersion: "4.1.0" },
];

describe("dependency-update-20261224 version floors", () => {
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

  it.each(packageVersionFloors)(
    'package.json overrides $packageName as ">=$floorVersion"',
    ({ packageName, floorVersion }) => {
      const packageJson = JSON.parse(
        readFileSync(resolve("package.json"), "utf-8"),
      ) as PackageJsonFile;
      const declaredVersion = packageJson.overrides?.[packageName];
      expect(
        declaredVersion,
        `expected package.json overrides to declare "${packageName}"`,
      ).toBeDefined();
      if (declaredVersion === undefined) return;
      expect(declaredVersion).toBe(`>=${floorVersion}`);
    },
  );
});

describe("svgo selector-based optimization", () => {
  it("keeps inlineStyles and removeAttributesBySelector output unchanged", () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><style type="text/css">rect { fill: red; } .primary { stroke: blue; } #special { opacity: .5; } [aria-label="target"] { stroke-width: 2; } .wrapper rect { rx: 3; } .wrapper > circle { cy: 12; }</style><g id="wrapper" class="wrapper" data-remove="yes"><rect id="special" class="primary" aria-label="target" width="10" height="10"/><circle class="primary" cx="5" r="4"/></g></svg>`;

    const result = optimize(svg, {
      plugins: [
        { name: "inlineStyles", params: { onlyMatchedOnce: false } },
        {
          name: "removeAttributesBySelector",
          params: {
            selector: "[data-remove]",
            attributes: "data-remove",
          } as never,
        },
      ],
    });

    expect(result.data).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><g id="wrapper" class="wrapper"><rect aria-label="target" width="10" height="10" style="fill:red;stroke:blue;stroke-width:2;rx:3;opacity:.5"/><circle cx="5" r="4" style="stroke:blue;cy:12"/></g></svg>',
    );
  });
});
