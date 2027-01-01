import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const scriptPath = resolve(
  import.meta.dirname,
  "../scripts/check-expo2027-booking-absent.mjs",
);
const applicantsPath = resolve(
  import.meta.dirname,
  "features/expo2027-booking/applicants.json",
);

let site: string;

const writeSiteFile = (relativePath: string, contents: string) => {
  const path = join(site, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
};
const writeFlagOffSite = () => {
  writeSiteFile("index.html", "<html><body>トップ</body></html>");
  writeSiteFile("about.html", "<html><body>会社案内</body></html>");
  writeSiteFile(
    "ai-shain/index.html",
    "<html><body>白川 航 足す前に、減らせるものを探します。 面接を予約する</body></html>",
  );
  writeSiteFile(
    "ai-shain/general-affairs/index.html",
    "<html><body>白川 航 足す前に、減らせるものを探します。</body></html>",
  );
  writeSiteFile("ai-shain/general-affairs.webp", "portrait");
};

const runCheck = (mode: "absent" | "present") =>
  spawnSync(
    process.execPath,
    [scriptPath, "--site", site, "--data", applicantsPath, "--mode", mode],
    { encoding: "utf8" },
  );

beforeEach(() => {
  site = mkdtempSync(join(tmpdir(), "expo2027-absent-check-"));
});

afterEach(() => {
  rmSync(site, { recursive: true, force: true });
});

describe("expo2027 booking absent check", () => {
  it("passes a flag-off build whose public ai-shain pages show the staff", () => {
    writeFlagOffSite();

    const result = runCheck("absent");

    expect(result.stderr).toBe("");
    expect(result.stdout).toBe("booking data absent check passed\n");
    expect(result.status).toBe(0);
  });

  it("fails when a booking marker is inside the ai-shain output", () => {
    writeFlagOffSite();
    writeSiteFile(
      "ai-shain/index.html",
      '<html><body><main class="expo2027-book-page">白川 航</main></body></html>',
    );

    const result = runCheck("absent");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("booking marker expo2027-book-page");
    expect(result.stderr).toContain("ai-shain/index.html");
  });

  it("fails when a staff name appears in another page", () => {
    writeFlagOffSite();
    writeSiteFile("about.html", "<html><body>担当: 白川 航</body></html>");

    const result = runCheck("absent");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("about.html: 白川 航");
  });

  it("fails when the booking route directory exists", () => {
    writeFlagOffSite();
    writeSiteFile("expo2027osaka/book/index.html", "<html></html>");

    const result = runCheck("absent");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("booking route directory expo2027osaka");
  });

  it("fails when a portrait of a staff member is shipped outside the ai-shain output", () => {
    writeFlagOffSite();
    writeSiteFile("astro-assets/general-affairs.Di7CkQvb.webp", "portrait");

    const result = runCheck("absent");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("general-affairs portrait asset");
  });

  it("keeps present mode strict: fails when a required staff name is missing", () => {
    writeFlagOffSite();

    const result = runCheck("present");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("missing: 野々村 えま");
  });

  it("passes present mode when every staff name and catch is in the build", () => {
    writeSiteFile("index.html", "<html><body>booking</body></html>");
    const applicants = JSON.parse(
      readFileSync(applicantsPath, "utf8"),
    ) as Array<{ name: string; catch: string }>;
    writeSiteFile(
      "booking.html",
      applicants.map((item) => `${item.name} ${item.catch}`).join("\n"),
    );

    const result = runCheck("present");

    expect(result.status).toBe(0);
    expect(result.stdout).toBe("booking data present check passed\n");
  });
});
