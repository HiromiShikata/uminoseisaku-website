import { describe, expect, it } from "vitest";
import {
  checkTranslationFidelity,
  type FidelityProblem,
} from "./translation-fidelity";

const cases: readonly {
  name: string;
  sourceText: string;
  translation: string;
  protectedNames: readonly string[];
  expected: readonly FidelityProblem[];
}[] = [
  {
    name: "accepts matching numbered tags",
    sourceText: "<1>会社</1>と<2/>",
    translation: "<2/> and <1>Company</1>",
    protectedNames: [],
    expected: [],
  },
  {
    name: "reports a numbered tag that differs",
    sourceText: "<1>会社</1>",
    translation: "<2>Company</2>",
    protectedNames: [],
    expected: [
      {
        kind: "tag-mismatch",
        sourceTags: ["</1>", "<1>"],
        translationTags: ["</2>", "<2>"],
      },
    ],
  },
  {
    name: "reports a self-closing tag that is missing",
    sourceText: "A<2/>B",
    translation: "A B",
    protectedNames: [],
    expected: [
      { kind: "tag-mismatch", sourceTags: ["<2/>"], translationTags: [] },
    ],
  },
  {
    name: "treats full-width and half-width digits as equal",
    sourceText: "２０２６年",
    translation: "2026",
    protectedNames: [],
    expected: [],
  },
  {
    name: "treats thousands separators as equal",
    sourceText: "1,000人",
    translation: "1000 people",
    protectedNames: [],
    expected: [],
  },
  {
    name: "treats 万 as four zeros",
    sourceText: "3万円",
    translation: "30,000 yen",
    protectedNames: [],
    expected: [],
  },
  {
    name: "treats 億 as eight zeros",
    sourceText: "1億円",
    translation: "100000000 yen",
    protectedNames: [],
    expected: [],
  },
  {
    name: "reports a source number missing from the translation",
    sourceText: "10人",
    translation: "ten people",
    protectedNames: [],
    expected: [{ kind: "number-missing", number: "10" }],
  },
  {
    name: "accepts an English month name in place of a month number",
    sourceText: "3月に公開",
    translation: "Published in March",
    protectedNames: [],
    expected: [],
  },
  {
    name: "reports a month number whose month name is different",
    sourceText: "3月に公開",
    translation: "Published in April",
    protectedNames: [],
    expected: [{ kind: "number-missing", number: "3" }],
  },
  {
    name: "does not read numbers inside tags",
    sourceText: "<1>会社</1>",
    translation: "<1>Company</1>",
    protectedNames: [],
    expected: [],
  },
  {
    name: "reports a protected name that the translation changes",
    sourceText: "UMINO は開発会社です",
    translation: "Our company develops software",
    protectedNames: ["UMINO"],
    expected: [{ kind: "protected-name-changed", name: "UMINO" }],
  },
  {
    name: "reports Japanese characters left in the translation",
    sourceText: "お問い合わせ",
    translation: "お問い合わせ Contact",
    protectedNames: [],
    expected: [{ kind: "japanese-remains", characters: "お問い合わせ" }],
  },
  {
    name: "allows a protected Japanese name inside the translation",
    sourceText: "海野制作株式会社です",
    translation: "We are 海野制作株式会社",
    protectedNames: ["海野制作株式会社"],
    expected: [],
  },
  {
    name: "reports an empty translation alone",
    sourceText: "お問い合わせ",
    translation: "   ",
    protectedNames: [],
    expected: [{ kind: "empty-translation" }],
  },
];

describe("checkTranslationFidelity", () => {
  it.each(cases)(
    "$name",
    ({ sourceText, translation, protectedNames, expected }) => {
      expect(
        checkTranslationFidelity({ sourceText, translation, protectedNames }),
      ).toEqual(expected);
    },
  );
});
