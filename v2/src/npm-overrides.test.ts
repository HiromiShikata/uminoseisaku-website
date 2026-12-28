import { parse } from "smol-toml";
import { stringify, parse as devalueParse } from "devalue";
import { expand } from "brace-expansion";
import sharp from "sharp";
import { SourceMapGenerator, SourceMapConsumer } from "source-map-js";
import CachePolicy from "http-cache-semantics";
import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

describe("npm security overrides", () => {
  it("smol-toml resolves to a version outside the CVE-2026-85730 range (>1.7.0)", () => {
    const pkgPath = resolve("node_modules/smol-toml/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 1 ||
      (major === 1 && minor < 7) ||
      (major === 1 && minor === 7 && patch <= 0);
    expect(isVulnerable).toBe(false);
  });

  it("smol-toml parses valid TOML documents", () => {
    const result = parse('key = "value"\ncount = 42');
    expect(result).toEqual({ key: "value", count: 42 });
  });

  it("smol-toml resolves to a version outside the GHSA-r4xh-jqrq-34v2 range (>=1.9.0)", () => {
    const pkgPath = resolve("node_modules/smol-toml/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor] = pkg.version.split(".").map(Number);
    const isVulnerable = major < 1 || (major === 1 && minor < 9);
    expect(isVulnerable).toBe(false);
  });

  it("smol-toml's package-lock.json entry declares a version outside the GHSA-r4xh-jqrq-34v2 range (>=1.9.0), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/smol-toml"];
    const [major, minor] = pkg.version.split(".").map(Number);
    const isVulnerable = major < 1 || (major === 1 && minor < 9);
    expect(isVulnerable).toBe(false);
  });

  it("v2/package.json's overrides field pins smol-toml to a version outside the GHSA-r4xh-jqrq-34v2 range (>=1.9.0)", () => {
    const pkgJsonPath = resolve("package.json");
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf-8")) as {
      overrides: Record<string, string>;
    };
    const override = pkgJson.overrides["smol-toml"];
    const [major, minor] = override.replace(">=", "").split(".").map(Number);
    const isVulnerable = major < 1 || (major === 1 && minor < 9);
    expect(isVulnerable).toBe(false);
  });

  it("devalue resolves to a version outside the CVE-2026-81176 range (>=5.8.2)", () => {
    const pkgPath = resolve("node_modules/devalue/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 5 ||
      (major === 5 && minor < 8) ||
      (major === 5 && minor === 8 && patch < 2);
    expect(isVulnerable).toBe(false);
  });

  it("devalue round-trips values without error", () => {
    const value = { name: "test", count: 42, items: [1, 2, 3] };
    const serialized = stringify(value);
    const deserialized = devalueParse(serialized);
    expect(deserialized).toEqual(value);
  });

  it("devalue resolves to a version outside the GHSA-4q55-j62x-fr9h and related advisories range (>=5.9.3)", () => {
    const pkgPath = resolve("node_modules/devalue/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 5 ||
      (major === 5 && minor < 9) ||
      (major === 5 && minor === 9 && patch < 3);
    expect(isVulnerable).toBe(false);
  });

  it("devalue's package-lock.json entry declares a version outside the GHSA-4q55-j62x-fr9h and related advisories range (>=5.9.3), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/devalue"];
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 5 ||
      (major === 5 && minor < 9) ||
      (major === 5 && minor === 9 && patch < 3);
    expect(isVulnerable).toBe(false);
  });

  it("brace-expansion resolves to a version outside the CVE-2026-102276/CVE-2026-102277/CVE-2026-102278 range (>=5.0.12)", () => {
    const pkgPath = resolve("node_modules/brace-expansion/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 5 || (major === 5 && minor === 0 && patch < 12);
    expect(isVulnerable).toBe(false);
  });

  it("brace-expansion expands a simple comma group", () => {
    expect(expand("{a,b}c")).toEqual(["ac", "bc"]);
  });

  it("brace-expansion's package-lock.json entry declares a version outside the CVE-2026-102276/CVE-2026-102277/CVE-2026-102278 range (>=5.0.12), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/brace-expansion"];
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 5 || (major === 5 && minor === 0 && patch < 12);
    expect(isVulnerable).toBe(false);
  });

  it("sharp resolves to a version outside the GHSA-wq5f-xc86-pv6w range (>=0.35.5)", () => {
    const pkgPath = resolve("node_modules/sharp/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 0 ||
      (major === 0 && minor < 35) ||
      (major === 0 && minor === 35 && patch < 5);
    expect(isVulnerable).toBe(false);
  });

  it("sharp's package-lock.json entry declares a version outside the GHSA-wq5f-xc86-pv6w range (>=0.35.5), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/sharp"];
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 0 ||
      (major === 0 && minor < 35) ||
      (major === 0 && minor === 35 && patch < 5);
    expect(isVulnerable).toBe(false);
  });

  it("v2/package.json's overrides field pins sharp to a version outside the GHSA-wq5f-xc86-pv6w range (>=0.35.5)", () => {
    const pkgJsonPath = resolve("package.json");
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf-8")) as {
      overrides: Record<string, string>;
    };
    const override = pkgJson.overrides.sharp;
    const [major, minor, patch] = override
      .replace(">=", "")
      .split(".")
      .map(Number);
    const isVulnerable =
      major < 0 ||
      (major === 0 && minor < 35) ||
      (major === 0 && minor === 35 && patch < 5);
    expect(isVulnerable).toBe(false);
  });

  it("sharp encodes a solid-color image to a non-empty PNG buffer", async () => {
    const buf = await sharp({
      create: { width: 2, height: 2, channels: 3, background: "#ffffff" },
    })
      .png()
      .toBuffer();
    expect(buf.length).toBeGreaterThan(0);
  });

  it("source-map-js resolves to a version outside the GHSA-68fv-2mgg-jv7q/CVE-2026-93749 range (>=1.2.2)", () => {
    const pkgPath = resolve("node_modules/source-map-js/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 1 ||
      (major === 1 && minor < 2) ||
      (major === 1 && minor === 2 && patch < 2);
    expect(isVulnerable).toBe(false);
  });

  it("source-map-js's package-lock.json entry declares a version outside the GHSA-68fv-2mgg-jv7q/CVE-2026-93749 range (>=1.2.2), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/source-map-js"];
    const [major, minor, patch] = pkg.version.split(".").map(Number);
    const isVulnerable =
      major < 1 ||
      (major === 1 && minor < 2) ||
      (major === 1 && minor === 2 && patch < 2);
    expect(isVulnerable).toBe(false);
  });

  it("v2/package.json's overrides field pins source-map-js to a version outside the GHSA-68fv-2mgg-jv7q/CVE-2026-93749 range (>=1.2.2)", () => {
    const pkgJsonPath = resolve("package.json");
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf-8")) as {
      overrides: Record<string, string>;
    };
    const override = pkgJson.overrides["source-map-js"];
    const [major, minor, patch] = override
      .replace(">=", "")
      .split(".")
      .map(Number);
    const isVulnerable =
      major < 1 ||
      (major === 1 && minor < 2) ||
      (major === 1 && minor === 2 && patch < 2);
    expect(isVulnerable).toBe(false);
  });

  it("source-map-js generates and consumes a source map to recover the original position", () => {
    const gen = new SourceMapGenerator({ file: "out.js" });
    gen.addMapping({
      generated: { line: 1, column: 0 },
      original: { line: 1, column: 0 },
      source: "in.js",
    });
    const consumer = new SourceMapConsumer(gen.toJSON());
    const pos = consumer.originalPositionFor({ line: 1, column: 0 });
    expect(pos.source).toBe("in.js");
    expect(pos.line).toBe(1);
    expect(pos.column).toBe(0);
  });

  it("http-cache-semantics resolves to a version outside the GHSA-ch52-4w7c-c8xp range (>=4.3.0)", () => {
    const pkgPath = resolve("node_modules/http-cache-semantics/package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      version: string;
    };
    const [major, minor] = pkg.version.split(".").map(Number);
    const isVulnerable = major < 4 || (major === 4 && minor < 3);
    expect(isVulnerable).toBe(false);
  });

  it("http-cache-semantics's package-lock.json entry declares a version outside the GHSA-ch52-4w7c-c8xp range (>=4.3.0), independent of installed node_modules", () => {
    const lockfilePath = resolve("package-lock.json");
    const lockfile = JSON.parse(readFileSync(lockfilePath, "utf-8")) as {
      packages: Record<string, { version: string }>;
    };
    const pkg = lockfile.packages["node_modules/http-cache-semantics"];
    const [major, minor] = pkg.version.split(".").map(Number);
    const isVulnerable = major < 4 || (major === 4 && minor < 3);
    expect(isVulnerable).toBe(false);
  });

  it("v2/package.json's overrides field pins http-cache-semantics to a version outside the GHSA-ch52-4w7c-c8xp range (>=4.3.0)", () => {
    const pkgJsonPath = resolve("package.json");
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf-8")) as {
      overrides: Record<string, string>;
    };
    const override = pkgJson.overrides["http-cache-semantics"];
    const [major, minor] = override.replace(">=", "").split(".").map(Number);
    const isVulnerable = major < 4 || (major === 4 && minor < 3);
    expect(isVulnerable).toBe(false);
  });

  it("http-cache-semantics determines storability and a positive time-to-live for a cacheable response", () => {
    const policy = new CachePolicy(
      { method: "GET", url: "https://example.com/image.png", headers: {} },
      { status: 200, headers: { "cache-control": "max-age=3600" } },
    );
    expect(policy.storable()).toBe(true);
    expect(policy.timeToLive()).toBeGreaterThan(0);
  });
});
