import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const docsRoot = resolve(__dirname, "../../docs");

const ordinal = (value: number) => {
  const suffix =
    value % 100 >= 11 && value % 100 <= 13
      ? "th"
      : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[
          value % 10
        ] ?? "th");
  return `${value}${suffix}`;
};

const countOccurrences = (text: string, value: string): number =>
  text.split(value).length - 1;

describe("founding years on the real pages", () => {
  it("keeps the static fallback text equal to the count for 2026-12-20 JST", () => {
    for (const page of ["about.html"]) {
      const html = readFileSync(resolve(docsRoot, page), "utf8");
      const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
      document.body.innerHTML = bodyMatch?.[1] ?? "";
      const staticValues = [
        ["years-in-business", "14"],
        ["years-in-business-japanese", "14"],
        ["years-since-founding", "14"],
        ["current-business-year", "15th"],
        ["current-business-year-japanese", "15"],
      ].filter(([id]) => document.getElementById(id) !== null);
      expect(staticValues.length).toBeGreaterThan(0);
      for (const [id, expected] of staticValues) {
        expect(document.getElementById(id)?.textContent).toBe(expected);
      }
    }
  });

  it.each([
    ["2026-12-11T00:00:00.000Z", 14, 15],
    ["2026-04-30T14:59:59.000Z", 13, 14],
    ["2026-04-30T15:00:00.000Z", 14, 15],
    ["2026-05-06T00:00:00.000Z", 14, 15],
    ["2027-05-06T00:00:00.000Z", 15, 16],
    ["2027-05-07T00:00:00.000Z", 15, 16],
    ["2027-05-06T20:00:00.000Z", 15, 16],
  ])(
    "renders %s consistently on about",
    (date, years, currentYear) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(date));
      try {
        for (const page of ["about.html"]) {
          const html = readFileSync(resolve(docsRoot, page), "utf8");
          expect(html).toContain(
            '<body id="body" data-spy="scroll" data-target=".header">',
          );
          const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
          expect(bodyMatch).not.toBeNull();
          document.body.innerHTML = bodyMatch?.[1] ?? "";
          for (const script of [
            ...document.querySelectorAll<HTMLScriptElement>("script"),
          ]) {
            if (!script.src) {
              if (script.textContent?.trim())
                new Function(script.textContent)();
              continue;
            }
            const source = new URL(
              script.getAttribute("src")!,
              "https://uminoseisaku.com/",
            );
            if (source.origin === "https://uminoseisaku.com") {
              new Function(
                readFileSync(
                  resolve(docsRoot, source.pathname.slice(1)),
                  "utf8",
                ),
              )();
            }
          }
          const japaneseSentence = `個人事業主の時代も含めて創業から${years}年、今${currentYear}年目です`;
          const japaneseSentenceWithPeriod = `${japaneseSentence}。`;
          const aboutCopy =
            document.querySelector("#years-since-founding")?.parentElement
              ?.textContent ?? "";
          const englishSentence = `${years} years since founding, now in our ${ordinal(currentYear)} year, including the sole-proprietorship years`;
          expect(countOccurrences(aboutCopy, japaneseSentence)).toBe(1);
          expect(countOccurrences(aboutCopy, englishSentence)).toBe(1);
        }
      } finally {
        vi.useRealTimers();
      }
    },
    30000,
  );
});
