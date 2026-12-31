import { exec } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import main from "./main";

const execute = promisify(exec);
const v2Directory = process.cwd();
const bookingStoryId = "expo2027booking";

async function readStorybookIndex(outputDirectory: string) {
  return JSON.parse(
    await readFile(`${outputDirectory}/index.json`, "utf8"),
  ) as {
    entries: Record<string, unknown>;
  };
}

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = `${directory}/${entry.name}`;
      return entry.isDirectory() ? listFiles(path) : [path];
    }),
  );
  return files.flat();
}

async function runBuildPages(flag: string | undefined) {
  const packageJson = JSON.parse(
    await readFile(`${v2Directory}/package.json`, "utf8"),
  ) as { scripts: { "build:pages": string } };
  const storybookCommand = packageJson.scripts["build:pages"]
    .split("&&")[1]
    .trim();
  const outputDirectory = await mkdtemp(`${tmpdir()}/storybook-pages-`);
  const environment = { ...process.env };
  delete environment.EXPO2027_BOOKING_ENABLED;
  if (flag !== undefined) environment.EXPO2027_BOOKING_ENABLED = flag;

  try {
    const command = storybookCommand.replace(
      "../_site/storybook",
      outputDirectory,
    );
    await execute(command, {
      cwd: v2Directory,
      env: {
        ...environment,
        PATH: `${v2Directory}/node_modules/.bin:${environment.PATH ?? ""}`,
      },
    });
    return {
      outputDirectory,
      index: await readStorybookIndex(outputDirectory),
    };
  } catch (error) {
    await rm(outputDirectory, { recursive: true, force: true });
    throw error;
  }
}

describe("published Storybook artifact", () => {
  it("omits booking stories and booking code when the flag is unset", async () => {
    const { outputDirectory, index } = await runBuildPages(undefined);

    try {
      const storyIds = Object.keys(index.entries);
      expect(storyIds.some((storyId) => storyId.includes(bookingStoryId))).toBe(
        false,
      );
      expect(storyIds).toEqual(
        expect.arrayContaining([
          "components-siteheader--default",
          "components-sitefooter--default",
        ]),
      );
      const builtFiles = await listFiles(outputDirectory);
      const builtText = (
        await Promise.all(builtFiles.map((file) => readFile(file, "utf8")))
      ).join("\n");
      expect(builtText).not.toContain(bookingStoryId);
      expect(builtText).not.toContain("BookingAppStory");
      expect(builtText).not.toContain("ApplicantGridStory");
      expect(builtText).not.toContain("ReservationFormStory");
    } finally {
      await rm(outputDirectory, { recursive: true, force: true });
    }
  }, 110_000);

  it("includes booking stories when the flag is enabled", async () => {
    const { outputDirectory, index } = await runBuildPages("1");

    try {
      expect(
        Object.keys(index.entries).some((storyId) =>
          storyId.includes(bookingStoryId),
        ),
      ).toBe(true);
    } finally {
      await rm(outputDirectory, { recursive: true, force: true });
    }
  }, 110_000);

  it("keeps booking stories in build-storybook with the flag unset", async () => {
    const packageJson = JSON.parse(
      await readFile(`${v2Directory}/package.json`, "utf8"),
    ) as { scripts: { "build-storybook": string } };
    const outputDirectory = await mkdtemp(`${tmpdir()}/storybook-build-`);
    const environment = { ...process.env };
    delete environment.EXPO2027_BOOKING_ENABLED;

    try {
      await execute(
        `${packageJson.scripts["build-storybook"]} -o ${outputDirectory}`,
        {
          cwd: v2Directory,
          env: {
            ...environment,
            PATH: `${v2Directory}/node_modules/.bin:${environment.PATH ?? ""}`,
          },
        },
      );
      const index = await readStorybookIndex(outputDirectory);
      expect(
        Object.keys(index.entries).some((storyId) =>
          storyId.includes(bookingStoryId),
        ),
      ).toBe(true);
    } finally {
      await rm(outputDirectory, { recursive: true, force: true });
    }
  }, 110_000);
});

describe("Storybook main config", () => {
  it("declares docgen off", () => {
    expect(main.features?.docgenServer).toBe(false);
    expect(main.typescript?.reactDocgen).toBe(false);
  });
});
