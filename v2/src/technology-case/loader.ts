import type {
  CaseItem,
  Technology,
  TechnologyCaseContent,
  TechnologyUsage,
} from "./types";

export type TechnologyFile = {
  categories: string[];
  technologies: Technology[];
};

const REQUIRED_CASE_FIELDS = [
  "slug",
  "index",
  "title",
  "industry",
  "work",
  "overview",
  "works",
  "results",
  "technologies",
] as const;

const OPTIONAL_CASE_FIELDS = ["publishDate"] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isNonEmptyString);

const isCalendarDate = (value: string): boolean =>
  DATE_PATTERN.test(value) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

const invalid = (file: string, message: string): Error =>
  new Error(`Invalid case file ${file}: ${message}`);

// The path under content/cases/, e.g. "archive/alpha.json", for error messages.
export const caseFileLabel = (path: string): string =>
  path.replace(/^(?:.*\/)?content\/cases\//, "");

type ValidatedCase = { index: number; caseItem: CaseItem };

const validateCase = (
  file: string,
  raw: unknown,
  technologySlugs: ReadonlySet<string>,
): ValidatedCase => {
  if (!isRecord(raw)) {
    throw invalid(file, "the file must hold one JSON object");
  }
  for (const field of REQUIRED_CASE_FIELDS) {
    if (!(field in raw)) {
      throw invalid(file, `required field "${field}" is missing`);
    }
  }
  const allowed: readonly string[] = [
    ...REQUIRED_CASE_FIELDS,
    ...OPTIONAL_CASE_FIELDS,
  ];
  for (const field of Object.keys(raw)) {
    if (!allowed.includes(field)) {
      throw invalid(file, `unknown field "${field}"`);
    }
  }

  const expectedSlug = file
    .slice(file.lastIndexOf("/") + 1)
    .replace(/\.json$/, "");
  const { slug, index, title, industry, work, overview, works, results } = raw;
  if (!isNonEmptyString(slug) || !SLUG_PATTERN.test(slug)) {
    throw invalid(file, `field "slug" must be lowercase words joined by "-"`);
  }
  if (slug !== expectedSlug) {
    throw invalid(
      file,
      `field "slug" is "${slug}" but the file name gives "${expectedSlug}"`,
    );
  }
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0) {
    throw invalid(file, `field "index" must be a whole number of 0 or more`);
  }
  const text = (name: string, value: unknown): string => {
    if (!isNonEmptyString(value)) {
      throw invalid(file, `field "${name}" must be a non-empty string`);
    }
    return value;
  };
  const caseTitle = text("title", title);
  const caseIndustry = text("industry", industry);
  const caseWork = text("work", work);
  const caseOverview = text("overview", overview);
  if (!isStringArray(works) || works.length === 0) {
    throw invalid(file, `field "works" must be a non-empty array of strings`);
  }
  if (!isStringArray(results)) {
    throw invalid(file, `field "results" must be an array of strings`);
  }

  const technologies = raw.technologies;
  if (!Array.isArray(technologies)) {
    throw invalid(file, `field "technologies" must be an array`);
  }
  for (const ref of technologies) {
    if (!isRecord(ref) || !isNonEmptyString(ref.slug)) {
      throw invalid(file, `each entry of "technologies" needs a "slug"`);
    }
    if (!technologySlugs.has(ref.slug)) {
      throw invalid(
        file,
        `unknown technology slug "${ref.slug}" in "technologies"`,
      );
    }
    if (!isNonEmptyString(ref.usage)) {
      throw invalid(file, `technology "${ref.slug}" needs a non-empty "usage"`);
    }
    if (ref.grounding !== undefined && typeof ref.grounding !== "string") {
      throw invalid(file, `technology "${ref.slug}" has a bad "grounding"`);
    }
  }

  const publishDate = raw.publishDate;
  if (publishDate !== undefined) {
    if (typeof publishDate !== "string" || !isCalendarDate(publishDate)) {
      throw invalid(file, `field "publishDate" must be a date as YYYY-MM-DD`);
    }
  }

  return {
    index,
    caseItem: {
      slug,
      title: caseTitle,
      industry: caseIndustry,
      work: caseWork,
      overview: caseOverview,
      works,
      results,
      technologies: technologies as TechnologyUsage[],
      ...(publishDate !== undefined ? { publishDate } : {}),
    },
  };
};

/**
 * Builds the typed content from the technology file and the case files.
 * `caseFiles` maps each case file path to its parsed JSON. Any invalid file
 * throws an error that names the file, so the build fails with that name.
 * Cases are ordered by their `index` field, never by file system order.
 */
export const loadTechnologyCaseContent = (
  technologyFile: TechnologyFile,
  caseFiles: Record<string, unknown>,
): TechnologyCaseContent => {
  const technologySlugs = new Set(
    technologyFile.technologies.map((tech) => tech.slug),
  );
  const fileBySlug = new Map<string, string>();
  const fileByIndex = new Map<number, string>();
  const validated: ValidatedCase[] = [];

  for (const [path, raw] of Object.entries(caseFiles)) {
    const file = caseFileLabel(path);
    const result = validateCase(file, raw, technologySlugs);
    const sameSlug = fileBySlug.get(result.caseItem.slug);
    if (sameSlug !== undefined) {
      throw invalid(
        file,
        `duplicate slug "${result.caseItem.slug}", already used by ${sameSlug}`,
      );
    }
    fileBySlug.set(result.caseItem.slug, file);
    const sameIndex = fileByIndex.get(result.index);
    if (sameIndex !== undefined) {
      throw invalid(
        file,
        `index ${result.index} is already used by ${sameIndex}`,
      );
    }
    fileByIndex.set(result.index, file);
    validated.push(result);
  }

  const cases = validated
    .sort((a, b) => a.index - b.index)
    .map((entry) => entry.caseItem);

  return {
    categories: technologyFile.categories,
    technologies: technologyFile.technologies,
    cases,
  };
};
