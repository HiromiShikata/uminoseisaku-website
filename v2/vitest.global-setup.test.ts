import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({
  execFileSync: vi.fn(),
}));

const environmentBeforeEachTest = { ...process.env };

afterEach(() => {
  for (const environmentVariableName of Object.keys(process.env)) {
    delete process.env[environmentVariableName];
  }
  Object.assign(process.env, environmentBeforeEachTest);
  vi.mocked(execFileSync).mockReset();
});

describe("globalSetup", () => {
  it("disables Astro telemetry in the build environment", async () => {
    const { default: globalSetup } = await import("./vitest.global-setup");
    delete process.env.ASTRO_TELEMETRY_DISABLED;

    globalSetup();

    expect(vi.mocked(execFileSync)).toHaveBeenCalledWith(
      "npm",
      ["run", "build:pages"],
      expect.objectContaining({
        env: expect.objectContaining({ ASTRO_TELEMETRY_DISABLED: "1" }),
      }),
    );
  });

  it("pins the build command options and inherited environment", async () => {
    const { default: globalSetup } = await import("./vitest.global-setup");
    const originalNodeOptions = process.env.NODE_OPTIONS;
    const inheritedEnvironmentEntry = "GLOBAL_SETUP_TEST_INHERITED_ENTRY";
    const inheritedEnvironment = Object.fromEntries(
      Object.entries(environmentBeforeEachTest).filter(
        ([environmentVariableName]) =>
          environmentVariableName !== "ASTRO_TELEMETRY_DISABLED",
      ),
    );
    process.env[inheritedEnvironmentEntry] = "inherited-value";
    delete process.env.ASTRO_TELEMETRY_DISABLED;

    globalSetup();

    const expectedNodeOptions = [
      originalNodeOptions,
      "--max-old-space-size=4096",
    ]
      .filter(Boolean)
      .join(" ");
    expect(vi.mocked(execFileSync)).toHaveBeenCalledWith(
      "npm",
      ["run", "build:pages"],
      {
        cwd: import.meta.dirname,
        timeout: 300000,
        env: expect.objectContaining({
          ...inheritedEnvironment,
          [inheritedEnvironmentEntry]: "inherited-value",
          NODE_OPTIONS: expectedNodeOptions,
        }),
        stdio: "pipe",
      },
    );
    expect(process.env.NODE_OPTIONS).toBe(expectedNodeOptions);
  });
});
