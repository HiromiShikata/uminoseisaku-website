import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const argumentsByName = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  argumentsByName.set(process.argv[index], process.argv[index + 1]);
}

const siteDirectory = argumentsByName.get("--site");
const dataFile = argumentsByName.get("--data");
const mode = argumentsByName.get("--mode");
if (!siteDirectory || !dataFile || !["absent", "present"].includes(mode)) {
  process.stderr.write("Usage: node v2/scripts/check-expo2027-booking-absent.mjs --site <dir> --data <applicants.json> --mode absent|present\n");
  process.exitCode = 2;
} else {
  const applicants = JSON.parse(await readFile(dataFile, "utf8"));
  const terms = applicants.flatMap((applicant) => [applicant.name, applicant.catch, `${applicant.slug}.webp`]);
  const photoTerms = applicants.map((applicant) => `${applicant.slug}.webp`);
  const requiredTerms = applicants.flatMap((applicant) => [applicant.name, applicant.catch]);
  const files = [];

  async function collectFiles(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await collectFiles(path);
      } else if (entry.isFile() || (entry.isSymbolicLink() && (await stat(path)).isFile())) {
        files.push(path);
      }
    }
  }

  await collectFiles(resolve(siteDirectory));
  const found = new Set();
  const hits = [];
  for (const file of files) {
    const contents = await readFile(file);
    const rawText = contents.toString("utf8");
    const relativeSitePath = relative(resolve(siteDirectory), file);
    for (const term of terms) {
      if (contents.includes(Buffer.from(term)) || rawText.includes(term) || (mode === "absent" && photoTerms.includes(term) && relativeSitePath.includes(term))) {
        found.add(term);
        hits.push(`${relative(process.cwd(), file)}: ${term}`);
      }
    }
  }

  if (mode === "present") {
    const missing = requiredTerms.filter((term) => !found.has(term));
    if (missing.length > 0) {
      process.stderr.write(`${missing.map((term) => `missing: ${term}`).join("\n")}\n`);
      process.exitCode = 1;
    } else {
      process.stdout.write("booking data present check passed\n");
    }
  } else if (hits.length > 0) {
    process.stderr.write(`${hits.join("\n")}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write("booking data absent check passed\n");
  }
}
