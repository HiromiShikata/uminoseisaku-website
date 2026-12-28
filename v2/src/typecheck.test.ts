import { spawnSync } from "child_process";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

const TSC_TIMEOUT_MS = 60_000;
const TEST_TIMEOUT_MS = TSC_TIMEOUT_MS + 5_000;

describe("v2 TypeScript project type-check", () => {
  it(
    "tsc --noEmit exits 0 and produces no stdout or stderr output",
    () => {
      const tscPath = resolve("node_modules/.bin/tsc");
      const result = spawnSync(tscPath, ["--noEmit"], {
        encoding: "utf-8",
        timeout: TSC_TIMEOUT_MS,
      });
      expect(result.status).toBe(0);
      expect(result.stdout).toBe("");
      expect(result.stderr).toBe("");
    },
    TEST_TIMEOUT_MS,
  );
});
