import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { definePDFJSModule, extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";

await definePDFJSModule(() => import("pdfjs-dist/legacy/build/pdf.mjs"));

const lpRoot = resolve(__dirname, "../../_site/lp-preview");
const pagePaths = [
  "system-development/index.html",
  "generative-ai/index.html",
  "system-renewal/index.html",
  "assets/umino-ai-agent-development-field-record.html",
];
const materialPdfPath = join(
  lpRoot,
  "assets/umino-ai-agent-development-field-record.pdf",
);

const renderedTextOf = (path: string): string => {
  const document = new DOMParser().parseFromString(
    readFileSync(join(lpRoot, path), "utf8"),
    "text/html",
  );
  const attributeValues = Array.from(
    document.querySelectorAll("[title], [alt], meta[content]"),
  ).flatMap((element) =>
    ["title", "alt", "content"]
      .map((name) => element.getAttribute(name) ?? "")
      .filter((value) => value !== ""),
  );
  return [
    document.title,
    document.body.textContent ?? "",
    ...attributeValues,
  ].join("\n");
};

describe("representative wording on the LP pages and material", () => {
  it.each([
    [
      "system-development/index.html",
      "担当エンジニアが直接対応します。営業電話はしません。",
    ],
    ["generative-ai/index.html", "担当者プロフィール"],
    [
      "system-renewal/index.html",
      "担当エンジニアが直接対応します。営業電話はしません。",
    ],
    [
      "assets/umino-ai-agent-development-field-record.html",
      "この資料は、志方が2022年から2026年に担当した開発",
    ],
  ])(
    "renders the rendered text of %s without 代表 and with the new wording",
    (path, expected) => {
      const text = renderedTextOf(path);
      expect(text).not.toContain("代表");
      expect(text).toContain(expected);
    },
  );

  it("extracts no 代表 from the downloadable PDF", async () => {
    const pdf = new Uint8Array(readFileSync(materialPdfPath));
    const document = await getDocumentProxy(pdf);
    const { text } = await extractText(document, { mergePages: true });
    const pdfText = text.normalize("NFKC").replace(/\s+/g, "");
    expect(pdfText).not.toContain("代表");
    expect(pdfText).toContain(
      "この資料は、志方が2022年から2026年に担当した開発",
    );
  });
});
