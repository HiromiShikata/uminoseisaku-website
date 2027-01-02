import { describe, expect, it } from "vitest";
import { loadTechnologyCaseContent, type TechnologyFile } from "./loader";

const technologyFile: TechnologyFile = {
  categories: ["言語"],
  technologies: [
    {
      slug: "typescript",
      name: "TypeScript",
      category: "言語",
      purpose: "型のある言語",
    },
  ],
};

const caseBody = (slug: string, index: number) => ({
  slug,
  index,
  title: `${slug} title`,
  industry: "業種",
  work: "仕事",
  overview: "概要",
  works: ["TypeScriptで作った"],
  results: [],
  technologies: [{ slug: "typescript", usage: "TypeScriptで書いた" }],
});

const files = (entries: [string, unknown][]): Record<string, unknown> =>
  Object.fromEntries(entries);

describe("loadTechnologyCaseContent", () => {
  it("orders cases by the index field, not by file order", () => {
    const content = loadTechnologyCaseContent(
      technologyFile,
      files([
        ["../../content/cases/second.json", caseBody("second", 2)],
        ["../../content/cases/first.json", caseBody("first", 1)],
      ]),
    );
    expect(content.cases.map((item) => item.slug)).toEqual(["first", "second"]);
    expect(content.categories).toEqual(["言語"]);
    expect(content.technologies).toHaveLength(1);
  });

  it("keeps an optional publishDate on the case", () => {
    const content = loadTechnologyCaseContent(
      technologyFile,
      files([
        [
          "content/cases/dated.json",
          { ...caseBody("dated", 0), publishDate: "2027-01-05" },
        ],
      ]),
    );
    expect(content.cases[0]?.publishDate).toBe("2027-01-05");
  });

  it("names the file when a required field is missing", () => {
    const body: Record<string, unknown> = caseBody("no-title", 0);
    delete body.title;
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([["content/cases/no-title.json", body]]),
      ),
    ).toThrow(/no-title\.json.*required field "title" is missing/);
  });

  it("names the file when two files share a slug", () => {
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([
          ["content/cases/alpha.json", caseBody("alpha", 0)],
          ["content/cases/archive/alpha.json", caseBody("alpha", 1)],
        ]),
      ),
    ).toThrow(
      /archive\/alpha\.json.*duplicate slug "alpha", already used by alpha\.json/,
    );
  });

  it("names the file when its slug does not match the file name", () => {
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([["content/cases/gamma.json", caseBody("delta", 0)]]),
      ),
    ).toThrow(/gamma\.json.*"slug" is "delta"/);
  });

  it("names the file when a technology slug does not exist", () => {
    const body = caseBody("unknown-tech", 0);
    body.technologies = [{ slug: "no-such-tech", usage: "使った" }];
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([["content/cases/unknown-tech.json", body]]),
      ),
    ).toThrow(/unknown-tech\.json.*unknown technology slug "no-such-tech"/);
  });

  it("names the file when publishDate is not a real date", () => {
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([
          [
            "content/cases/bad-date.json",
            { ...caseBody("bad-date", 0), publishDate: "2027-02-31" },
          ],
        ]),
      ),
    ).toThrow(/bad-date\.json.*publishDate/);
  });

  it("names the file when two files share an index", () => {
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([
          ["content/cases/one.json", caseBody("one", 3)],
          ["content/cases/two.json", caseBody("two", 3)],
        ]),
      ),
    ).toThrow(/two\.json.*index 3 is already used by one\.json/);
  });

  it("rejects an unknown field so a typo cannot pass silently", () => {
    expect(() =>
      loadTechnologyCaseContent(
        technologyFile,
        files([
          ["content/cases/typo.json", { ...caseBody("typo", 0), resluts: [] }],
        ]),
      ),
    ).toThrow(/typo\.json.*unknown field "resluts"/);
  });
});
