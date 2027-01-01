import { readdir, readFile, stat } from "node:fs/promises";
import { basename, join, relative, resolve, sep } from "node:path";
const bookingMarkers = [
  "expo2027-book-page",
  "AI社員と面接の予約",
  "/api/interview-slots",
  "/api/tickets",
  "/api/interviews",
  "selected-photo",
  "booked-photo",
  "半額の受付",
];
const bookingRouteSegment = "expo2027osaka";
const publicStaffSegment = "ai-shain";

const argumentsByName = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  argumentsByName.set(process.argv[index], process.argv[index + 1]);
}

const siteDirectory = argumentsByName.get("--site");
const dataFile = argumentsByName.get("--data");
const mode = argumentsByName.get("--mode");
if (!siteDirectory || !dataFile || !["absent", "present"].includes(mode)) {
  process.stderr.write(
    "Usage: node v2/scripts/check-expo2027-booking-absent.mjs --site <dir> --data <applicants.json> --mode absent|present\n",
  );
  process.exitCode = 2;
} else {
  const applicants = JSON.parse(await readFile(dataFile, "utf8"));
  const requiredTerms = applicants.flatMap((applicant) => [
    applicant.name,
    applicant.catch,
  ]);
  const files = [];

  async function collectFiles(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await collectFiles(path);
      } else if (
        entry.isFile() ||
        (entry.isSymbolicLink() && (await stat(path)).isFile())
      ) {
        files.push(path);
      }
    }
  }

  const siteRoot = resolve(siteDirectory);
  await collectFiles(siteRoot);

  if (mode === "present") {
    const found = new Set();
    for (const file of files) {
      const contents = await readFile(file);
      const rawText = contents.toString("utf8");
      for (const term of requiredTerms) {
        if (contents.includes(Buffer.from(term)) || rawText.includes(term)) {
          found.add(term);
        }
      }
    }
    const missing = requiredTerms.filter((term) => !found.has(term));
    if (missing.length > 0) {
      process.stderr.write(
        `${missing.map((term) => `missing: ${term}`).join("\n")}\n`,
      );
      process.exitCode = 1;
    } else {
      process.stdout.write("booking data present check passed\n");
    }
  } else {
    const hits = [];
    for (const file of files) {
      const relativeSitePath = relative(siteRoot, file);
      const segments = relativeSitePath.split(sep);
      const reportPath = relative(process.cwd(), file);
      const fileName = basename(relativeSitePath);
      if (segments.includes(bookingRouteSegment)) {
        hits.push(
          `${reportPath}: booking route directory ${bookingRouteSegment}`,
        );
      }
      const contents = await readFile(file);
      const rawText = contents.toString("utf8");
      for (const marker of bookingMarkers) {
        if (
          contents.includes(Buffer.from(marker)) ||
          rawText.includes(marker)
        ) {
          hits.push(`${reportPath}: booking marker ${marker}`);
        }
      }
      if (segments[0] === publicStaffSegment) {
        continue;
      }
      for (const applicant of applicants) {
        const photoName = `${applicant.slug}.webp`;
        const staffTerms = [applicant.name, applicant.catch, photoName];
        for (const term of staffTerms) {
          if (contents.includes(Buffer.from(term)) || rawText.includes(term)) {
            hits.push(`${reportPath}: ${term}`);
          }
        }
        if (relativeSitePath.includes(photoName)) {
          hits.push(`${reportPath}: ${photoName}`);
        }
        if (
          fileName.startsWith(`${applicant.slug}.`) &&
          fileName.endsWith(".webp")
        ) {
          hits.push(`${reportPath}: ${applicant.slug} portrait asset`);
        }
      }
    }
    if (hits.length > 0) {
      process.stderr.write(`${hits.join("\n")}\n`);
      process.exitCode = 1;
    } else {
      process.stdout.write("booking data absent check passed\n");
    }
  }
}
