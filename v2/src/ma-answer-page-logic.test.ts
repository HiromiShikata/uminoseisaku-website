import { afterEach, describe, expect, it, vi } from "vitest";
import {
  answerChoiceLabelByNumber,
  answerChoiceLinkHrefBuild,
  answerChoiceNumberParse,
  answerPageUrlParametersParse,
  companyNameBase64UrlDecode,
  dealInfoBase64UrlDecode,
  phoneNumberIsWellFormed,
  phoneNumberNormalize,
  recordFormEntryKey,
  recordFormOpenEntriesBuild,
  recordFormResponseSend,
  recordFormRelayOutcomeRead,
  recordFormRelayUrl,
  recordFormSubmitEntriesBuild,
  recordKind,
} from "../../docs/ma/assets/ma.js";

type AnswerChoiceNumber = 1 | 2 | 4;

type OpenRecord = {
  dealId: string;
  companyNameFromUrlParameter: string;
  answerChoiceNumber: AnswerChoiceNumber | null;
  browserUserAgent: string;
  pageUrl: string;
};

type SubmitRecord = {
  dealId: string;
  companyNameFromUrlParameter: string;
  answerChoiceNumber: AnswerChoiceNumber;
  browserUserAgent: string;
  freeText: string;
  companyName: string;
  jobTitle: string;
  personName: string;
  emailAddress: string;
  phoneNumber: string;
  submittedAtIsoUtc: string;
  pageUrl: string;
};

const expectedRecordFormRelayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const expectedRecordFormId =
  "1FAIpQLSemB2NPNDPQYpvoSXo4HlFL9bzyKnAoSZGIVADjr8g54TVPUg";

const expectedRecordFormEntryKey = {
  kind: "entry.588280503",
  dealId: "entry.1323388355",
  companyNameFromUrlParameter: "entry.1213294330",
  answerChoiceNumber: "entry.596397896",
  browserUserAgent: "entry.1472673475",
  freeText: "entry.1754301330",
  companyName: "entry.1645369098",
  jobTitle: "entry.1518313475",
  personName: "entry.1140674140",
  emailAddress: "entry.743746535",
  phoneNumber: "entry.2135578053",
  submittedAtIsoUtc: "entry.1382052450",
  pageUrl: "entry.1335288493",
} as const;

const removedRecordFormEntryIds = ["entry.943894686", "entry.836469770"];

const answerChoiceNumbers: readonly AnswerChoiceNumber[] = [1, 2, 4];

const expectedAnswerChoiceLabelByNumber: Readonly<
  Record<AnswerChoiceNumber, string>
> = {
  1: "1　今回の案件に興味がある",
  2: "2　今回の案件は見送るが、自社とシナジーが見込める案件の紹介は希望する",
  4: "4　いずれも希望しない",
};

const sampleDealId = "x0000";
const neutralPagePathname = "/private/ma/";
const sampleDealBase64Url =
  "eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ";
type DealInfo = {
  dealId: string;
  dealSummaryLines: [string, string][];
};

const expectedSampleDealInfo: DealInfo = {
  dealId: "x0000",
  dealSummaryLines: [
    ["所在地と規模", "サンプル地域・サンプル従業員数あ"],
    ["売上高", "サンプル売上高み"],
  ],
};
const t0001DealBase64Url =
  "eyJpZCI6InQwMDAxIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuaknOiovOeUqOOBruWApCJdXX0";
const expectedT0001DealInfo: DealInfo = {
  dealId: "t0001",
  dealSummaryLines: [["所在地と規模", "検証用の値"]],
};
const emptyLinesDealBase64Url = "eyJpZCI6IngiLCJsaW5lcyI6W119";
const verificationCompanyName = "動作検証";
const verificationCompanyNameBase64Url = Buffer.from(
  verificationCompanyName,
).toString("base64url");
const testBrowserUserAgent =
  "Mozilla/5.0 (X11; Linux x86_64) MaAnswerPageTest/1.0";
const fixedSubmittedAtIsoUtc = "2026-10-03T09:30:00.000Z";
const testPageUrl =
  "https://uminoseisaku.com/private/ma/?d=eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ&c=5YuV5L2c5qSc6Ki8";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("M&A answer page record form declarations", () => {
  it("declares the record form URL, the thirteen frozen entry ids without the removed entries, the record kinds and the three answer labels", () => {
    expect({
      recordFormRelayUrl,
      recordFormEntryKey,
      recordFormEntryKeyFrozen: Object.isFrozen(recordFormEntryKey),
      removedRecordFormEntryIdsDeclared: Object.values(
        recordFormEntryKey,
      ).filter((recordFormEntryId) =>
        removedRecordFormEntryIds.includes(String(recordFormEntryId)),
      ),
      recordKind,
      answerChoiceLabels: Array.from(answerChoiceLabelByNumber.entries()),
    }).toEqual({
      recordFormRelayUrl: expectedRecordFormRelayUrl,
      recordFormEntryKey: expectedRecordFormEntryKey,
      recordFormEntryKeyFrozen: true,
      removedRecordFormEntryIdsDeclared: [],
      recordKind: { open: "open", submit: "submit" },
      answerChoiceLabels: answerChoiceNumbers.map((answerChoiceNumber) => [
        answerChoiceNumber,
        expectedAnswerChoiceLabelByNumber[answerChoiceNumber],
      ]),
    });
  });
});

describe("companyNameBase64UrlDecode", () => {
  it("decodes UTF-8 base64url and returns an empty string for anything it cannot decode", () => {
    const decodeCases: {
      situation: string;
      companyNameBase64Url: string | null;
      companyName: string;
    }[] = [
      {
        situation: "the verification company name",
        companyNameBase64Url: verificationCompanyNameBase64Url,
        companyName: verificationCompanyName,
      },
      {
        situation: "a name whose base64url uses hyphen and underscore",
        companyNameBase64Url: "5qCq5byP5Lya56S-44G_44KJ44GE",
        companyName: "株式会社みらい",
      },
      {
        situation: "an ASCII name without padding",
        companyNameBase64Url: "VW1pbm8gSW5jLg",
        companyName: "Umino Inc.",
      },
      {
        situation: "a hiragana name",
        companyNameBase64Url: "44Gt44GT",
        companyName: "ねこ",
      },
      { situation: "null", companyNameBase64Url: null, companyName: "" },
      {
        situation: "an empty value",
        companyNameBase64Url: "",
        companyName: "",
      },
      {
        situation: "standard base64 with plus and slash",
        companyNameBase64Url: Buffer.from("株式会社みらい").toString("base64"),
        companyName: "",
      },
      {
        situation: "percent signs",
        companyNameBase64Url: "%%%%",
        companyName: "",
      },
      {
        situation: "the raw company name",
        companyNameBase64Url: verificationCompanyName,
        companyName: "",
      },
      {
        situation: "spaces",
        companyNameBase64Url: "44Gt44GT  ",
        companyName: "",
      },
      {
        situation: "a length of one",
        companyNameBase64Url: "A",
        companyName: "",
      },
      {
        situation: "a length of five",
        companyNameBase64Url: "44Gt4",
        companyName: "",
      },
      {
        situation: "a lone continuation byte",
        companyNameBase64Url: "gA",
        companyName: "",
      },
      { situation: "a 0xFF byte", companyNameBase64Url: "_w", companyName: "" },
      {
        situation: "a truncated multibyte sequence",
        companyNameBase64Url: "5Yu",
        companyName: "",
      },
    ];

    expect(
      decodeCases.map(({ situation, companyNameBase64Url }) => ({
        situation,
        companyName: companyNameBase64UrlDecode(companyNameBase64Url),
      })),
    ).toEqual(
      decodeCases.map(({ situation, companyName }) => ({
        situation,
        companyName,
      })),
    );
  });
});

describe("dealInfoBase64UrlDecode", () => {
  it("decodes a base64url-encoded JSON deal object into its deal id and summary lines, and returns null for anything it cannot decode or whose shape is wrong", () => {
    const decodeCases: {
      situation: string;
      dealBase64Url: string | null | undefined;
      dealInfo: DealInfo | null;
    }[] = [
      {
        situation: "sample deal data",
        dealBase64Url: sampleDealBase64Url,
        dealInfo: expectedSampleDealInfo,
      },
      {
        situation: "the t0001 deal with one summary line",
        dealBase64Url: t0001DealBase64Url,
        dealInfo: expectedT0001DealInfo,
      },
      { situation: "null", dealBase64Url: null, dealInfo: null },
      { situation: "undefined", dealBase64Url: undefined, dealInfo: null },
      { situation: "an empty value", dealBase64Url: "", dealInfo: null },
      {
        situation: "a length of one",
        dealBase64Url: "A",
        dealInfo: null,
      },
      {
        situation:
          "a length leaving a remainder of one by four, even though a lenient decoder reads a valid deal from it",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsImIiXV19A",
        dealInfo: null,
      },
      {
        situation: "the sample deal value with a trailing padding sign",
        dealBase64Url: `${sampleDealBase64Url}=`,
        dealInfo: null,
      },
      {
        situation: "percent signs",
        dealBase64Url: "%%%%",
        dealInfo: null,
      },
      {
        situation:
          "JSON whose line value is the invalid UTF-8 byte 0xFF, which a lenient decoder replaces",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsIv8iXV19",
        dealInfo: null,
      },
      {
        situation: "JSON null",
        dealBase64Url: "bnVsbA",
        dealInfo: null,
      },
      {
        situation: "a JSON number",
        dealBase64Url: "MQ",
        dealInfo: null,
      },
      {
        situation: "malformed base64url with a plus sign",
        dealBase64Url: "abc+def",
        dealInfo: null,
      },
      {
        situation: "malformed base64url with a slash",
        dealBase64Url: "abc/def",
        dealInfo: null,
      },
      {
        situation: "malformed base64url with a space",
        dealBase64Url: "abc def",
        dealInfo: null,
      },
      {
        situation: "valid base64url but invalid JSON",
        dealBase64Url: "bm90IHZhbGlkIGpzb24gew",
        dealInfo: null,
      },
      {
        situation: "JSON that decodes to an array instead of a plain object",
        dealBase64Url: "WzEsMiwzXQ",
        dealInfo: null,
      },
      {
        situation: "id is missing",
        dealBase64Url: "eyJsaW5lcyI6W1siYSIsImIiXV19",
        dealInfo: null,
      },
      {
        situation: "id is a number instead of a string",
        dealBase64Url: "eyJpZCI6MTIzLCJsaW5lcyI6W1siYSIsImIiXV19",
        dealInfo: null,
      },
      {
        situation: "id is an empty string",
        dealBase64Url: "eyJpZCI6IiIsImxpbmVzIjpbWyJhIiwiYiJdXX0",
        dealInfo: null,
      },
      {
        situation: "lines is missing",
        dealBase64Url: "eyJpZCI6IngifQ",
        dealInfo: null,
      },
      {
        situation: "lines is an empty array",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W119",
        dealInfo: null,
      },
      {
        situation: "lines is not an array",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6Im5vdC1hbi1hcnJheSJ9",
        dealInfo: null,
      },
      {
        situation: "a line has only one element",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSJdXX0",
        dealInfo: null,
      },
      {
        situation: "a line has three elements",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsImIiLCJjIl1dfQ",
        dealInfo: null,
      },
      {
        situation: "a line element is a number instead of a string",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1sxLCJiIl1dfQ",
        dealInfo: null,
      },
      {
        situation: "a line value is null instead of a string",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsbnVsbF1dfQ",
        dealInfo: null,
      },
      {
        situation: "a line is a string instead of an array",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6WyJhYiJdfQ",
        dealInfo: null,
      },
      {
        situation:
          "the first line is well formed and the second has one element",
        dealBase64Url: "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsImIiXSxbImMiXV19",
        dealInfo: null,
      },
      {
        situation: "a line value containing script tag characters",
        dealBase64Url:
          "eyJpZCI6InQwMDAyIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIjxzY3JpcHQ-YWxlcnQoMSk8L3NjcmlwdD4iXV19",
        dealInfo: {
          dealId: "t0002",
          dealSummaryLines: [["所在地と規模", "<script>alert(1)</script>"]],
        },
      },
      {
        situation:
          "a line label containing an image tag and a value containing script tag characters",
        dealBase64Url:
          "eyJpZCI6InQwMDAzIiwibGluZXMiOltbIjxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4iLCI8c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ-Il1dfQ",
        dealInfo: {
          dealId: "t0003",
          dealSummaryLines: [
            ["<img src=x onerror=alert(1)>", "<script>alert(1)</script>"],
          ],
        },
      },
    ];

    expect(
      decodeCases.map(({ situation, dealBase64Url }) => ({
        situation,
        dealInfo: dealInfoBase64UrlDecode(dealBase64Url),
      })),
    ).toEqual(
      decodeCases.map(({ situation, dealInfo }) => ({ situation, dealInfo })),
    );
  });
});

describe("answerChoiceNumberParse", () => {
  it("accepts exactly 1, 2 and 4, returns null for 3 and for every other value including 5", () => {
    const parseCases: {
      answerChoiceNumberUrlParameter: string | null;
      answerChoiceNumber: AnswerChoiceNumber | null;
    }[] = [
      { answerChoiceNumberUrlParameter: "1", answerChoiceNumber: 1 },
      { answerChoiceNumberUrlParameter: "2", answerChoiceNumber: 2 },
      { answerChoiceNumberUrlParameter: "3", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "4", answerChoiceNumber: 4 },
      { answerChoiceNumberUrlParameter: "5", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: null, answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "0", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "6", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "9", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "-1", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "1.0", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: " 1", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "01", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "４", answerChoiceNumber: null },
      { answerChoiceNumberUrlParameter: "abc", answerChoiceNumber: null },
    ];

    expect(
      parseCases.map(({ answerChoiceNumberUrlParameter }) => ({
        answerChoiceNumberUrlParameter,
        answerChoiceNumber: answerChoiceNumberParse(
          answerChoiceNumberUrlParameter,
        ),
      })),
    ).toEqual(parseCases);
  });
});

describe("answerPageUrlParametersParse", () => {
  it("reads the answer number from a, the raw and decoded company name from c, and the raw and decoded deal info from d", () => {
    const parseCases = [
      {
        pageUrlSearch: "",
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?c=${verificationCompanyNameBase64Url}`,
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: verificationCompanyNameBase64Url,
          companyNameFromUrlParameter: verificationCompanyName,
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?c=${verificationCompanyNameBase64Url}&a=2`,
        urlParameters: {
          answerChoiceNumber: 2,
          companyNameBase64Url: verificationCompanyNameBase64Url,
          companyNameFromUrlParameter: verificationCompanyName,
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?a=4&c=${verificationCompanyNameBase64Url}`,
        urlParameters: {
          answerChoiceNumber: 4,
          companyNameBase64Url: verificationCompanyNameBase64Url,
          companyNameFromUrlParameter: verificationCompanyName,
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: "?a=4",
        urlParameters: {
          answerChoiceNumber: 4,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?c=${verificationCompanyNameBase64Url}&a=9`,
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: verificationCompanyNameBase64Url,
          companyNameFromUrlParameter: verificationCompanyName,
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: "?c=gA&a=1",
        urlParameters: {
          answerChoiceNumber: 1,
          companyNameBase64Url: "gA",
          companyNameFromUrlParameter: "",
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: "?c=&a=3",
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: "",
          companyNameFromUrlParameter: "",
          dealBase64Url: null,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?d=${sampleDealBase64Url}`,
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: sampleDealBase64Url,
          dealInfo: expectedSampleDealInfo,
        },
      },
      {
        pageUrlSearch: `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=3`,
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: verificationCompanyNameBase64Url,
          companyNameFromUrlParameter: verificationCompanyName,
          dealBase64Url: sampleDealBase64Url,
          dealInfo: expectedSampleDealInfo,
        },
      },
      {
        pageUrlSearch: "?d=not-valid-base64url!!!",
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: "not-valid-base64url!!!",
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: "?d=",
        urlParameters: {
          answerChoiceNumber: null,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: "",
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?d=${emptyLinesDealBase64Url}&a=2`,
        urlParameters: {
          answerChoiceNumber: 2,
          companyNameBase64Url: null,
          companyNameFromUrlParameter: "",
          dealBase64Url: emptyLinesDealBase64Url,
          dealInfo: null,
        },
      },
      {
        pageUrlSearch: `?d=${t0001DealBase64Url}&c=5qCq5byP5Lya56S-44G_44KJ44GE&a=1`,
        urlParameters: {
          answerChoiceNumber: 1,
          companyNameBase64Url: "5qCq5byP5Lya56S-44G_44KJ44GE",
          companyNameFromUrlParameter: "株式会社みらい",
          dealBase64Url: t0001DealBase64Url,
          dealInfo: expectedT0001DealInfo,
        },
      },
    ];

    expect(
      parseCases.map(({ pageUrlSearch }) => ({
        pageUrlSearch,
        urlParameters: answerPageUrlParametersParse(pageUrlSearch),
      })),
    ).toEqual(parseCases);
  });

  it("reads a=5 as no answer number while keeping the company name from c", () => {
    expect(
      answerPageUrlParametersParse(
        `?c=${verificationCompanyNameBase64Url}&a=5`,
      ),
    ).toEqual({
      answerChoiceNumber: null,
      companyNameBase64Url: verificationCompanyNameBase64Url,
      companyNameFromUrlParameter: verificationCompanyName,
      dealBase64Url: null,
      dealInfo: null,
    });
  });
});

describe("answerChoiceLinkHrefBuild", () => {
  it("links to the same shared page with d and c carried over when present, in d-then-c-then-a order, and a set to the answer number", () => {
    const linkCases: {
      dealBase64Url: string | null;
      companyNameBase64Url: string | null;
      answerChoiceNumber: AnswerChoiceNumber;
      answerChoiceLinkHref: string;
    }[] = [
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        dealBase64Url: sampleDealBase64Url,
        companyNameBase64Url: verificationCompanyNameBase64Url,
        answerChoiceNumber,
        answerChoiceLinkHref: `/private/ma/?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${answerChoiceNumber}`,
      })),
      {
        dealBase64Url: sampleDealBase64Url,
        companyNameBase64Url: "5qCq5byP5Lya56S-44G_44KJ44GE",
        answerChoiceNumber: 2,
        answerChoiceLinkHref: `/private/ma/?d=${sampleDealBase64Url}&c=5qCq5byP5Lya56S-44G_44KJ44GE&a=2`,
      },
      {
        dealBase64Url: null,
        companyNameBase64Url: verificationCompanyNameBase64Url,
        answerChoiceNumber: 2,
        answerChoiceLinkHref: `/private/ma/?c=${verificationCompanyNameBase64Url}&a=2`,
      },
      {
        dealBase64Url: sampleDealBase64Url,
        companyNameBase64Url: null,
        answerChoiceNumber: 4,
        answerChoiceLinkHref: `/private/ma/?d=${sampleDealBase64Url}&a=4`,
      },
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        dealBase64Url: null,
        companyNameBase64Url: null,
        answerChoiceNumber,
        answerChoiceLinkHref: `/private/ma/?a=${answerChoiceNumber}`,
      })),
    ];

    expect(
      linkCases.map(
        ({ dealBase64Url, companyNameBase64Url, answerChoiceNumber }) => ({
          dealBase64Url,
          companyNameBase64Url,
          answerChoiceNumber,
          answerChoiceLinkHref: answerChoiceLinkHrefBuild(
            neutralPagePathname,
            dealBase64Url,
            companyNameBase64Url,
            answerChoiceNumber,
          ),
        }),
      ),
    ).toEqual(linkCases);
  });
});

describe("recordFormOpenEntriesBuild", () => {
  it("builds exactly the six open entries with the answer number as text or empty", () => {
    const openCases: {
      openRecord: OpenRecord;
      entries: Record<string, string>;
    }[] = [
      {
        openRecord: {
          dealId: sampleDealId,
          companyNameFromUrlParameter: verificationCompanyName,
          answerChoiceNumber: 4,
          browserUserAgent: testBrowserUserAgent,
          pageUrl: testPageUrl,
        },
        entries: {
          [expectedRecordFormEntryKey.kind]: "open",
          [expectedRecordFormEntryKey.dealId]: sampleDealId,
          [expectedRecordFormEntryKey.companyNameFromUrlParameter]:
            verificationCompanyName,
          [expectedRecordFormEntryKey.answerChoiceNumber]: "4",
          [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
          [expectedRecordFormEntryKey.pageUrl]: testPageUrl,
        },
      },
      {
        openRecord: {
          dealId: sampleDealId,
          companyNameFromUrlParameter: "",
          answerChoiceNumber: null,
          browserUserAgent: testBrowserUserAgent,
          pageUrl: `https://uminoseisaku.com${neutralPagePathname}`,
        },
        entries: {
          [expectedRecordFormEntryKey.kind]: "open",
          [expectedRecordFormEntryKey.dealId]: sampleDealId,
          [expectedRecordFormEntryKey.companyNameFromUrlParameter]: "",
          [expectedRecordFormEntryKey.answerChoiceNumber]: "",
          [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
          [expectedRecordFormEntryKey.pageUrl]: `https://uminoseisaku.com${neutralPagePathname}`,
        },
      },
    ];

    expect(
      openCases.map(({ openRecord }) => ({
        openRecord,
        entries: recordFormOpenEntriesBuild(openRecord),
      })),
    ).toStrictEqual(openCases);
  });
});

describe("recordFormSubmitEntriesBuild", () => {
  it("builds exactly the thirteen submit entries and never the removed decline reason or additional answer entries", () => {
    const submitCases: {
      situation: string;
      submitRecord: SubmitRecord;
      entries: Record<string, string>;
    }[] = [
      {
        situation: "every value entered",
        submitRecord: {
          dealId: sampleDealId,
          companyNameFromUrlParameter: verificationCompanyName,
          answerChoiceNumber: 2,
          browserUserAgent: testBrowserUserAgent,
          freeText: "譲渡の時期について\n詳しく伺いたいです",
          companyName: "テスト商事株式会社",
          jobTitle: "経営企画部 部長",
          personName: "検証 花子",
          emailAddress: "hanako@example.com",
          phoneNumber: "03-5555-0199",
          submittedAtIsoUtc: fixedSubmittedAtIsoUtc,
          pageUrl: testPageUrl,
        },
        entries: {
          [expectedRecordFormEntryKey.kind]: "submit",
          [expectedRecordFormEntryKey.dealId]: sampleDealId,
          [expectedRecordFormEntryKey.companyNameFromUrlParameter]:
            verificationCompanyName,
          [expectedRecordFormEntryKey.answerChoiceNumber]: "2",
          [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
          [expectedRecordFormEntryKey.freeText]:
            "譲渡の時期について\n詳しく伺いたいです",
          [expectedRecordFormEntryKey.companyName]: "テスト商事株式会社",
          [expectedRecordFormEntryKey.jobTitle]: "経営企画部 部長",
          [expectedRecordFormEntryKey.personName]: "検証 花子",
          [expectedRecordFormEntryKey.emailAddress]: "hanako@example.com",
          [expectedRecordFormEntryKey.phoneNumber]: "03-5555-0199",
          [expectedRecordFormEntryKey.submittedAtIsoUtc]:
            fixedSubmittedAtIsoUtc,
          [expectedRecordFormEntryKey.pageUrl]: testPageUrl,
        },
      },
      {
        situation: "the optional free text left empty",
        submitRecord: {
          dealId: sampleDealId,
          companyNameFromUrlParameter: verificationCompanyName,
          answerChoiceNumber: 1,
          browserUserAgent: testBrowserUserAgent,
          freeText: "",
          companyName: "テスト商事株式会社",
          jobTitle: "代表取締役",
          personName: "検証 太郎",
          emailAddress: "taro@example.com",
          phoneNumber: "+81 (3) 5555-0199",
          submittedAtIsoUtc: fixedSubmittedAtIsoUtc,
          pageUrl: `https://uminoseisaku.com${neutralPagePathname}?d=${sampleDealBase64Url}&a=1`,
        },
        entries: {
          [expectedRecordFormEntryKey.kind]: "submit",
          [expectedRecordFormEntryKey.dealId]: sampleDealId,
          [expectedRecordFormEntryKey.companyNameFromUrlParameter]:
            verificationCompanyName,
          [expectedRecordFormEntryKey.answerChoiceNumber]: "1",
          [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
          [expectedRecordFormEntryKey.freeText]: "",
          [expectedRecordFormEntryKey.companyName]: "テスト商事株式会社",
          [expectedRecordFormEntryKey.jobTitle]: "代表取締役",
          [expectedRecordFormEntryKey.personName]: "検証 太郎",
          [expectedRecordFormEntryKey.emailAddress]: "taro@example.com",
          [expectedRecordFormEntryKey.phoneNumber]: "+81 (3) 5555-0199",
          [expectedRecordFormEntryKey.submittedAtIsoUtc]:
            fixedSubmittedAtIsoUtc,
          [expectedRecordFormEntryKey.pageUrl]: `https://uminoseisaku.com${neutralPagePathname}?d=${sampleDealBase64Url}&a=1`,
        },
      },
      {
        situation: "no company name from c",
        submitRecord: {
          dealId: sampleDealId,
          companyNameFromUrlParameter: "",
          answerChoiceNumber: 4,
          browserUserAgent: testBrowserUserAgent,
          freeText: "",
          companyName: "テスト商事株式会社",
          jobTitle: "経営企画部 部長",
          personName: "検証 花子",
          emailAddress: "hanako@example.com",
          phoneNumber: "0355550199",
          submittedAtIsoUtc: fixedSubmittedAtIsoUtc,
          pageUrl: `https://uminoseisaku.com${neutralPagePathname}?d=${sampleDealBase64Url}&a=4`,
        },
        entries: {
          [expectedRecordFormEntryKey.kind]: "submit",
          [expectedRecordFormEntryKey.dealId]: sampleDealId,
          [expectedRecordFormEntryKey.companyNameFromUrlParameter]: "",
          [expectedRecordFormEntryKey.answerChoiceNumber]: "4",
          [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
          [expectedRecordFormEntryKey.freeText]: "",
          [expectedRecordFormEntryKey.companyName]: "テスト商事株式会社",
          [expectedRecordFormEntryKey.jobTitle]: "経営企画部 部長",
          [expectedRecordFormEntryKey.personName]: "検証 花子",
          [expectedRecordFormEntryKey.emailAddress]: "hanako@example.com",
          [expectedRecordFormEntryKey.phoneNumber]: "0355550199",
          [expectedRecordFormEntryKey.submittedAtIsoUtc]:
            fixedSubmittedAtIsoUtc,
          [expectedRecordFormEntryKey.pageUrl]: `https://uminoseisaku.com${neutralPagePathname}?d=${sampleDealBase64Url}&a=4`,
        },
      },
    ];

    expect(
      submitCases.map(({ situation, submitRecord }) => ({
        situation,
        entries: recordFormSubmitEntriesBuild(submitRecord),
      })),
    ).toStrictEqual(
      submitCases.map(({ situation, entries }) => ({ situation, entries })),
    );
  });
});

describe("phoneNumberNormalize", () => {
  it("turns full-width digits, plus and parentheses into ASCII, every hyphen-like character into a hyphen, the full-width space into a space and trims the result", () => {
    const normalizeCases: {
      situation: string;
      phoneNumberInput: string;
      normalizedPhoneNumber: string;
    }[] = [
      {
        situation: "ASCII digits and hyphens",
        phoneNumberInput: "03-5555-0199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "ASCII plus, parentheses and spaces",
        phoneNumberInput: "+81 (3) 5555-0199",
        normalizedPhoneNumber: "+81 (3) 5555-0199",
      },
      {
        situation: "ASCII digits only",
        phoneNumberInput: "0355550199",
        normalizedPhoneNumber: "0355550199",
      },
      {
        situation: "full-width digits and full-width hyphen-minus",
        phoneNumberInput: "０３－５５５５－０１９９",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "katakana prolonged sound marks",
        phoneNumberInput: "03ー5555ー0199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "full-width plus, parentheses and spaces",
        phoneNumberInput: "＋８１　（３）　５５５５－０１９９",
        normalizedPhoneNumber: "+81 (3) 5555-0199",
      },
      {
        situation: "hyphen and non-breaking hyphen",
        phoneNumberInput: "03\u20105555\u20110199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "en dash and em dash",
        phoneNumberInput: "03\u20135555\u20140199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "minus sign and half-width prolonged sound mark",
        phoneNumberInput: "03\u22125555\uff700199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "surrounding ASCII spaces",
        phoneNumberInput: "  03-5555-0199  ",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "surrounding full-width spaces",
        phoneNumberInput: "　03-5555-0199　",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        situation: "an empty value",
        phoneNumberInput: "",
        normalizedPhoneNumber: "",
      },
      {
        situation: "ASCII letters",
        phoneNumberInput: "abc",
        normalizedPhoneNumber: "abc",
      },
      {
        situation: "Japanese characters",
        phoneNumberInput: "電話",
        normalizedPhoneNumber: "電話",
      },
    ];

    expect(
      normalizeCases.map(({ situation, phoneNumberInput }) => ({
        situation,
        normalizedPhoneNumber: phoneNumberNormalize(phoneNumberInput),
      })),
    ).toEqual(
      normalizeCases.map(({ situation, normalizedPhoneNumber }) => ({
        situation,
        normalizedPhoneNumber,
      })),
    );
  });
});

describe("phoneNumberIsWellFormed", () => {
  it("accepts only ASCII digits, spaces, parentheses, plus and hyphens with at least ten digits", () => {
    const wellFormedCases: {
      normalizedPhoneNumber: string;
      wellFormed: boolean;
    }[] = [
      { normalizedPhoneNumber: "03-5555-0199", wellFormed: true },
      { normalizedPhoneNumber: "0355550199", wellFormed: true },
      { normalizedPhoneNumber: "090-5555-0199", wellFormed: true },
      { normalizedPhoneNumber: "+81 (3) 5555-0199", wellFormed: true },
      { normalizedPhoneNumber: "(03) 5555 0199", wellFormed: true },
      { normalizedPhoneNumber: "03-1234-567", wellFormed: false },
      { normalizedPhoneNumber: "0312", wellFormed: false },
      { normalizedPhoneNumber: "", wellFormed: false },
      { normalizedPhoneNumber: "----------", wellFormed: false },
      { normalizedPhoneNumber: "abc", wellFormed: false },
      { normalizedPhoneNumber: "03-0000-000a", wellFormed: false },
      { normalizedPhoneNumber: "03-5555-0199 ext", wellFormed: false },
      { normalizedPhoneNumber: "03.5555.0199", wellFormed: false },
      { normalizedPhoneNumber: "03/5555/0199", wellFormed: false },
      { normalizedPhoneNumber: "電話", wellFormed: false },
      { normalizedPhoneNumber: "０３－５５５５－０１９９", wellFormed: false },
    ];

    expect(
      wellFormedCases.map(({ normalizedPhoneNumber }) => ({
        normalizedPhoneNumber,
        wellFormed: phoneNumberIsWellFormed(normalizedPhoneNumber),
      })),
    ).toEqual(wellFormedCases);
  });
});

describe("recordFormResponseSend", () => {
  const sentEntries = {
    [expectedRecordFormEntryKey.kind]: "open",
    [expectedRecordFormEntryKey.dealId]: sampleDealId,
    [expectedRecordFormEntryKey.companyNameFromUrlParameter]:
      verificationCompanyName,
    [expectedRecordFormEntryKey.answerChoiceNumber]: "",
    [expectedRecordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
  };

  it("posts entries to the relay as JSON and accepts only an ok result", async () => {
    const fetchResponse = new Response(JSON.stringify({ result: "ok" }), {
      status: 200,
    });
    const fetchStub = vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >(() => Promise.resolve(fetchResponse));
    vi.stubGlobal("fetch", fetchStub);

    const sendResult = await recordFormResponseSend(sentEntries);

    expect(sendResult).toBeUndefined();
    expect(
      fetchStub.mock.calls.map(([input, init]) => ({
        url: String(input),
        method: init?.method,
        mode: init?.mode,
        body: JSON.parse(String(init?.body)),
      })),
    ).toEqual([
      {
        url: expectedRecordFormRelayUrl,
        method: "POST",
        mode: undefined,
        body: { formId: expectedRecordFormId, fields: sentEntries },
      },
    ]);
  });

  it("resolves when the relay reports acceptance", async () => {
    await expect(
      recordFormRelayOutcomeRead(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      ),
    ).resolves.toBeUndefined();
  });

  it("rejects when the relay reports rejection", async () => {
    await expect(
      recordFormRelayOutcomeRead(
        new Response(JSON.stringify({ result: "ng" }), { status: 200 }),
      ),
    ).rejects.toThrow("did not accept");
  });

  it.each([
    [
      "rejected by Google Forms",
      new Response(
        JSON.stringify({
          result: "ng",
          reason: "rejected-by-google-forms",
          upstreamStatus: 200,
        }),
        { status: 200 },
      ),
    ],
    ["relay HTTP error", new Response("", { status: 502 })],
    ["invalid JSON", new Response("invalid", { status: 200 })],
  ])("rejects %s", async (_name, response) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    await expect(recordFormResponseSend(sentEntries)).rejects.toThrow();
  });

  it("rejects with the fetch error when the request fails", async () => {
    const fetchError = new TypeError("Failed to fetch");
    vi.stubGlobal(
      "fetch",
      vi.fn<
        (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
      >(() => Promise.reject(fetchError)),
    );

    await expect(recordFormResponseSend(sentEntries)).rejects.toBe(fetchError);
  });
});
