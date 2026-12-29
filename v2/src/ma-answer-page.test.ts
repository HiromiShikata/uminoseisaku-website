import { readFileSync } from "fs";
import { createRequire } from "module";
import { resolve } from "path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 15000 });

type MaPageWindow = Window & typeof globalThis;

type MaPageDomOptions = {
  url: string;
  virtualConsole: unknown;
};

const { JSDOM, VirtualConsole } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (
    html: string,
    options: MaPageDomOptions,
  ) => { window: MaPageWindow };
  VirtualConsole: new () => unknown;
};

type AnswerChoiceNumber = 1 | 2 | 4;

type RecordSendOutcome = "succeeds" | "fails";

const siteOrigin = "https://uminoseisaku.com";
const siteRootDirectory = resolve("../_site");
const neutralPagePathname = "/private/ma/";
const sampleDealId = "x0000";
const sampleDealBase64Url =
  "eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ";
const t0001DealId = "t0001";
const t0001DealBase64Url =
  "eyJpZCI6InQwMDAxIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuaknOiovOeUqOOBruWApCJdXX0";
const t0001DealSummaryLine = "所在地と規模：検証用の値";
const scriptInValueDealBase64Url =
  "eyJpZCI6InQwMDAyIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIjxzY3JpcHQ-YWxlcnQoMSk8L3NjcmlwdD4iXV19";
const imageInLabelAndScriptInValueDealBase64Url =
  "eyJpZCI6InQwMDAzIiwibGluZXMiOltbIjxpbWcgc3JjPXggb25lcnJvcj1hbGVydCgxKT4iLCI8c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ-Il1dfQ";
const emptyLinesDealBase64Url = "eyJpZCI6IngiLCJsaW5lcyI6W119";
const nonJsonDealBase64Url = "bm90IHZhbGlkIGpzb24gew";
const invalidUtf8DealBase64Url = "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsIv8iXV19";
const lengthRemainderOneDealBase64Url =
  "eyJpZCI6IngiLCJsaW5lcyI6W1siYSIsImIiXV19A";
const verificationCompanyName = "動作検証";
const verificationCompanyNameBase64Url = Buffer.from(
  verificationCompanyName,
).toString("base64url");
const miraiCompanyName = "株式会社みらい";
const miraiCompanyNameBase64Url = "5qCq5byP5Lya56S-44G_44KJ44GE";
const testBrowserUserAgent =
  "Mozilla/5.0 (X11; Linux x86_64) MaAnswerPageTest/1.0";
const fixedCurrentTimeIsoUtc = "2026-10-03T09:30:00.000Z";
const corporateAdvisoryPrivacyPolicyUrl =
  "https://uminoseisaku.com/privacypolicy-corporate-advisory.html";

const pageUrlOf = (search: string): string =>
  new URL(`${neutralPagePathname}${search}`, siteOrigin).href;

const recordFormEntryKey = {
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

const answerChoiceLabelByNumber: Readonly<Record<AnswerChoiceNumber, string>> =
  {
    1: "1　今回の案件に興味がある",
    2: "2　今回の案件は見送るが、自社とシナジーが見込める案件の紹介は希望する",
    4: "4　いずれも希望しない",
  };

const pageText = {
  heading: "譲渡案件のご案内",
  dealSummaryHeading: "案件の概要",
  dealSummaryLocationAndScaleLine:
    "所在地と規模：サンプル地域・サンプル従業員数あ",
  dealSummaryRevenueLine: "売上高：サンプル売上高み",
  choiceIntro:
    "今回ご案内した案件への関心と、今後の案件紹介に関するご希望について、当てはまるものを1つお選びください。",
  perDealContact:
    "お問い合わせ：海野制作株式会社　コーポレートアドバイザリー事業部　藤山美穂（fujiyama.miho@uminoseisaku.com）",
  neutralContact:
    "お問い合わせ先：海野制作株式会社 コーポレートアドバイザリー事業部 藤山美穂",
  neutralGuidance:
    "ご案内のページは、お送りしたご案内に記載のURLからご覧ください。",
  thanks: "ご回答ありがとうございました。",
  contactGuidance: "ご担当者の情報をご記入ください。",
  freeTextLabel: "ご関心のある業種・規模があればご記入ください（任意）",
  privacyNote:
    "ご入力いただいた個人情報につきましては、当社のプライバシーポリシーに基づき適切に管理いたします。詳しくは「プライバシーポリシー」をご覧いただき、同意のうえ、送信してください。",
  privacyPolicyLink: "プライバシーポリシー",
  privacyPolicyConsent: "プライバシーポリシーに同意する",
  requiredMark: "必須",
  submitButton: "送信する",
  completion: "送信が完了しました。ご記入いただき、ありがとうございました。",
  sendFailure:
    "送信できませんでした。通信環境をご確認のうえ、もう一度「送信する」を押してください。",
  phoneNumberInvalid: "電話番号は数字とハイフンでご入力ください。",
} as const;

const acceptedAnswerTextOf = (answerChoiceNumber: AnswerChoiceNumber): string =>
  `「${answerChoiceLabelByNumber[answerChoiceNumber]}」で承りました。`;

const removedPageTexts = [
  "ご案内番号",
  "このページは貴社宛て",
  "記録し",
  "ここで閉じていただいても問題ありません",
  "見送られた理由",
  "このほかに当てはまる",
  "今後のご連絡のため",
];

const countdownOrLimitedWords = ["残り", "限定"];

const sellerAttributeWords = [
  "運送",
  "物流",
  "神奈川",
  "横浜",
  "採用",
  "ホームページ",
  "コンサル",
];

const dealSummaryApprovedWords = [
  "サンプル地域",
  "サンプル従業員数あ",
  "サンプル売上高み",
];

const estimateWord = "目安";

type ContactDetails = {
  companyName: string;
  jobTitle: string;
  personName: string;
  emailAddress: string;
  phoneNumber: string;
  freeText: string;
};

type ContactTextControl = {
  fieldName: keyof ContactDetails;
  elementId: string;
  labelText: string;
  controlType: "text" | "email" | "tel" | "textarea";
  required: boolean;
};

const contactTextControls: readonly ContactTextControl[] = [
  {
    fieldName: "companyName",
    elementId: "company-name",
    labelText: "会社名",
    controlType: "text",
    required: true,
  },
  {
    fieldName: "jobTitle",
    elementId: "job-title",
    labelText: "役職",
    controlType: "text",
    required: true,
  },
  {
    fieldName: "personName",
    elementId: "person-name",
    labelText: "お名前",
    controlType: "text",
    required: true,
  },
  {
    fieldName: "emailAddress",
    elementId: "email-address",
    labelText: "メールアドレス",
    controlType: "email",
    required: true,
  },
  {
    fieldName: "phoneNumber",
    elementId: "phone-number",
    labelText: "電話番号",
    controlType: "tel",
    required: true,
  },
  {
    fieldName: "freeText",
    elementId: "free-text",
    labelText: pageText.freeTextLabel,
    controlType: "textarea",
    required: false,
  },
];

const privacyPolicyConsentElementId = "privacy-policy-consent";

const phoneNumberElementId = "phone-number";

const enteredContactDetails: ContactDetails = {
  companyName: "テスト商事株式会社",
  jobTitle: "経営企画部 部長",
  personName: "検証 花子",
  emailAddress: "hanako@example.com",
  phoneNumber: "03-5555-0199",
  freeText: "譲渡の時期について\n詳しく伺いたいです",
};

const expectedOpenRecordOf = (
  companyNameFromUrlParameter: string,
  answerChoiceNumber: AnswerChoiceNumber | null,
  pageUrl: string,
): Record<string, string> => ({
  [recordFormEntryKey.kind]: "open",
  [recordFormEntryKey.dealId]: sampleDealId,
  [recordFormEntryKey.companyNameFromUrlParameter]: companyNameFromUrlParameter,
  [recordFormEntryKey.answerChoiceNumber]:
    answerChoiceNumber === null ? "" : String(answerChoiceNumber),
  [recordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
  [recordFormEntryKey.pageUrl]: pageUrl,
});

const expectedSubmitRecordOf = (
  answerChoiceNumber: AnswerChoiceNumber,
  contactDetails: ContactDetails,
  pageUrl: string,
): Record<string, string> => ({
  [recordFormEntryKey.kind]: "submit",
  [recordFormEntryKey.dealId]: sampleDealId,
  [recordFormEntryKey.companyNameFromUrlParameter]: verificationCompanyName,
  [recordFormEntryKey.answerChoiceNumber]: String(answerChoiceNumber),
  [recordFormEntryKey.browserUserAgent]: testBrowserUserAgent,
  [recordFormEntryKey.freeText]: contactDetails.freeText,
  [recordFormEntryKey.companyName]: contactDetails.companyName,
  [recordFormEntryKey.jobTitle]: contactDetails.jobTitle,
  [recordFormEntryKey.personName]: contactDetails.personName,
  [recordFormEntryKey.emailAddress]: contactDetails.emailAddress,
  [recordFormEntryKey.phoneNumber]: contactDetails.phoneNumber,
  [recordFormEntryKey.submittedAtIsoUtc]: fixedCurrentTimeIsoUtc,
  [recordFormEntryKey.pageUrl]: pageUrl,
});

type LoadedMaPage = { window: MaPageWindow; document: Document };

type LoadedPage = LoadedMaPage & {
  sentRecords: Record<string, string>[];
  recordSendError: Error;
  submitSendOutcomeChange: (submitSendOutcome: RecordSendOutcome) => void;
};

const siteFilePathOf = (sitePathname: string): string =>
  resolve(siteRootDirectory, `.${sitePathname}`);

const linkedStylesheetsInline = (document: Document): void => {
  for (const link of Array.from(
    document.querySelectorAll('link[rel="stylesheet"]'),
  )) {
    const stylesheetUrl = new URL(
      link.getAttribute("href") ?? "",
      document.URL,
    );
    if (stylesheetUrl.origin === siteOrigin) {
      const style = document.createElement("style");
      style.textContent = readFileSync(
        siteFilePathOf(stylesheetUrl.pathname),
        "utf-8",
      );
      document.head.append(style);
    }
  }
};

const pageSettle = async (): Promise<void> => {
  for (let turn = 0; turn < 5; turn += 1) {
    await new Promise<void>((resolveTurn) => {
      setTimeout(resolveTurn, 0);
    });
  }
};

const pageLoad = async (
  search: string,
  recordSendOutcomes: {
    open?: RecordSendOutcome;
    submit?: RecordSendOutcome;
  } = {},
): Promise<LoadedPage> => {
  const { answerPageStart } = await import("../../docs/ma/assets/ma.js");
  const dom = new JSDOM(
    readFileSync(
      siteFilePathOf(`${neutralPagePathname}index.html`),
      "utf-8",
    ).replace(/<style[\s\S]*?<\/style>/g, ""),
    {
      url: `${siteOrigin}${neutralPagePathname}${search}`,
      virtualConsole: new VirtualConsole(),
    },
  );
  linkedStylesheetsInline(dom.window.document);
  const sentRecords: Record<string, string>[] = [];
  const recordSendError = new TypeError("Failed to fetch");
  const recordSendOutcomeByKind: Record<string, RecordSendOutcome> = {
    open: recordSendOutcomes.open ?? "succeeds",
    submit: recordSendOutcomes.submit ?? "succeeds",
  };
  const recordFormResponseSendRecord = (
    entries: Record<string, string>,
  ): Promise<unknown> => {
    sentRecords.push({ ...entries });
    return recordSendOutcomeByKind[entries[recordFormEntryKey.kind]] === "fails"
      ? Promise.reject(recordSendError)
      : Promise.resolve(undefined);
  };
  await answerPageStart({
    pageDocument: dom.window.document,
    pageLocation: dom.window.location,
    browserUserAgent: testBrowserUserAgent,
    recordFormResponseSend: recordFormResponseSendRecord,
    currentTimeIsoUtcRead: () => fixedCurrentTimeIsoUtc,
  });
  await pageSettle();
  return {
    window: dom.window,
    document: dom.window.document,
    sentRecords,
    recordSendError,
    submitSendOutcomeChange: (submitSendOutcome) => {
      recordSendOutcomeByKind.submit = submitSendOutcome;
    },
  };
};

const contactScreenLoad = (
  answerChoiceNumber: AnswerChoiceNumber,
  recordSendOutcomes: {
    open?: RecordSendOutcome;
    submit?: RecordSendOutcome;
  } = {},
): Promise<LoadedPage> =>
  pageLoad(
    `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${answerChoiceNumber}`,
    recordSendOutcomes,
  );

const contactScreenPageUrlOf = (
  answerChoiceNumber: AnswerChoiceNumber,
): string =>
  pageUrlOf(
    `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${answerChoiceNumber}`,
  );

const notShownElementNames = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "head",
]);

const isElementItselfShown = (
  window: MaPageWindow,
  element: Element,
): boolean => {
  if (
    notShownElementNames.has(element.localName) ||
    element.hasAttribute("hidden")
  ) {
    return false;
  }
  const style = window.getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
};

const isElementShown = (window: MaPageWindow, element: Element): boolean => {
  if (!element.isConnected) {
    return false;
  }
  for (
    let current: Element | null = element;
    current !== null;
    current = current.parentElement
  ) {
    if (!isElementItselfShown(window, current)) {
      return false;
    }
  }
  return true;
};

const asciiWhitespacePattern = /[\t\n\f\r ]+/g;

const asciiWhitespaceRemove = (text: string): string =>
  text.replace(asciiWhitespacePattern, "");

const normalizedTextOf = (element: Element): string =>
  (element.textContent ?? "").replace(asciiWhitespacePattern, " ").trim();

const shownContentOf = (
  window: MaPageWindow,
  root: Element,
  controlMarkerByElement: ReadonlyMap<Element, string> = new Map(),
): string => {
  if (!isElementShown(window, root)) {
    return "";
  }
  const walker = window.document.createTreeWalker(
    root,
    window.NodeFilter.SHOW_ELEMENT | window.NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node: Node) =>
        node instanceof window.Element && !isElementItselfShown(window, node)
          ? window.NodeFilter.FILTER_REJECT
          : window.NodeFilter.FILTER_ACCEPT,
    },
  );
  const contentParts: string[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node instanceof window.Text) {
      contentParts.push(asciiWhitespaceRemove(node.data));
    }
    if (node instanceof window.Element && controlMarkerByElement.has(node)) {
      contentParts.push(`[[${controlMarkerByElement.get(node)}]]`);
    }
  }
  return contentParts.join("");
};

const shownTextOf = (page: LoadedMaPage): string =>
  shownContentOf(
    page.window,
    page.document.querySelector("main") ?? page.document.body,
  );

const textsFoundInOrder = (
  content: string,
  texts: readonly string[],
): string[] => {
  const foundTexts: string[] = [];
  let searchStartPosition = 0;
  for (const text of texts) {
    const position = content.indexOf(text, searchStartPosition);
    if (position >= 0) {
      foundTexts.push(text);
      searchStartPosition = position + text.length;
    }
  }
  return foundTexts;
};

const shownElementsOf = (page: LoadedMaPage, selector: string): Element[] =>
  Array.from(
    (page.document.querySelector("main") ?? page.document).querySelectorAll(
      selector,
    ),
  ).filter((element) => isElementShown(page.window, element));

const documentHeaderClassNamesOf = (page: LoadedMaPage): string[] =>
  Array.from(
    page.document.querySelectorAll("header"),
    (header) => header.className,
  );

const isAnswerChoiceLinkTarget = (linkTarget: URL): boolean =>
  linkTarget.origin === siteOrigin &&
  linkTarget.pathname === neutralPagePathname &&
  linkTarget.searchParams.has("a");

const answerChoiceLinksOf = (page: LoadedMaPage): HTMLAnchorElement[] =>
  shownElementsOf(page, "a[href]").flatMap((element) =>
    element instanceof page.window.HTMLAnchorElement &&
    isAnswerChoiceLinkTarget(new URL(element.href))
      ? [element]
      : [],
  );

const answerChoiceLinkTargetsOf = (page: LoadedMaPage): string[] =>
  answerChoiceLinksOf(page).map((link) => {
    const linkTarget = new URL(link.href);
    return `${linkTarget.origin}${linkTarget.pathname}${linkTarget.search}`;
  });

const shownAlertTextsOf = (page: LoadedMaPage): string[] =>
  shownElementsOf(page, '[role="alert"]').map(normalizedTextOf);

const completionShownOf = (page: LoadedMaPage): boolean =>
  shownTextOf(page).includes(asciiWhitespaceRemove(pageText.completion));

const formControlById = (
  page: LoadedMaPage,
  elementId: string,
): HTMLInputElement | HTMLTextAreaElement => {
  const control = page.document.getElementById(elementId);
  if (
    !(control instanceof page.window.HTMLInputElement) &&
    !(control instanceof page.window.HTMLTextAreaElement)
  ) {
    throw new Error(`No input or textarea has the id ${elementId}`);
  }
  return control;
};

const privacyPolicyConsentCheckboxOf = (
  page: LoadedMaPage,
): HTMLInputElement => {
  const checkbox = page.document.getElementById(privacyPolicyConsentElementId);
  if (
    !(checkbox instanceof page.window.HTMLInputElement) ||
    checkbox.type !== "checkbox"
  ) {
    throw new Error(`No checkbox has the id ${privacyPolicyConsentElementId}`);
  }
  return checkbox;
};

const labelTextsOf = (control: HTMLInputElement | HTMLTextAreaElement) =>
  Array.from(control.labels ?? []).map((label) =>
    asciiWhitespaceRemove(label.textContent ?? ""),
  );

const requiredMarkInLabelOf = (
  control: HTMLInputElement | HTMLTextAreaElement,
): boolean =>
  Array.from(control.labels ?? []).some((label) =>
    Array.from(label.querySelectorAll("*")).some(
      (element) => normalizedTextOf(element) === pageText.requiredMark,
    ),
  );

const submitButtonOf = (page: LoadedMaPage): HTMLButtonElement => {
  const buttons = shownElementsOf(page, "button").filter(
    (button) => normalizedTextOf(button) === pageText.submitButton,
  );
  expect(buttons.map((button) => button.outerHTML)).toHaveLength(1);
  const [submitButton] = buttons;
  if (!(submitButton instanceof page.window.HTMLButtonElement)) {
    throw new Error(
      `The ${pageText.submitButton} control is not a button element`,
    );
  }
  return submitButton;
};

const formControlValueEnter = (
  page: LoadedMaPage,
  control: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): void => {
  control.value = value;
  control.dispatchEvent(new page.window.Event("input", { bubbles: true }));
  control.dispatchEvent(new page.window.Event("change", { bubbles: true }));
};

const contactFormFill = (
  page: LoadedMaPage,
  contactDetails: ContactDetails,
  privacyPolicyConsented: boolean,
): void => {
  for (const { fieldName, elementId } of contactTextControls) {
    formControlValueEnter(
      page,
      formControlById(page, elementId),
      contactDetails[fieldName],
    );
  }
  const privacyPolicyConsentCheckbox = privacyPolicyConsentCheckboxOf(page);
  if (privacyPolicyConsentCheckbox.checked !== privacyPolicyConsented) {
    privacyPolicyConsentCheckbox.click();
  }
};

const contactFormValuesOf = (page: LoadedMaPage): ContactDetails => ({
  companyName: formControlById(page, "company-name").value,
  jobTitle: formControlById(page, "job-title").value,
  personName: formControlById(page, "person-name").value,
  emailAddress: formControlById(page, "email-address").value,
  phoneNumber: formControlById(page, phoneNumberElementId).value,
  freeText: formControlById(page, "free-text").value,
});

const submitButtonPress = async (page: LoadedPage): Promise<void> => {
  submitButtonOf(page).click();
  await pageSettle();
};

const sentRecordsOfKind = (
  page: LoadedPage,
  kind: "open" | "submit",
): Record<string, string>[] =>
  page.sentRecords.filter(
    (sentRecord) => sentRecord[recordFormEntryKey.kind] === kind,
  );

const completionScreenLoad = async (
  answerChoiceNumber: AnswerChoiceNumber,
): Promise<LoadedPage> => {
  const page = await contactScreenLoad(answerChoiceNumber);
  contactFormFill(page, enteredContactDetails, true);
  await submitButtonPress(page);
  return page;
};

const sendFailureScreenLoad = async (
  answerChoiceNumber: AnswerChoiceNumber,
): Promise<LoadedPage> => {
  const page = await contactScreenLoad(answerChoiceNumber, {
    submit: "fails",
  });
  contactFormFill(page, enteredContactDetails, true);
  await submitButtonPress(page);
  return page;
};

const contactScreenControlMarkersOf = (
  page: LoadedMaPage,
): Map<Element, string> => {
  const controlMarkerByElement = new Map<Element, string>();
  for (const elementId of [
    ...contactTextControls.map(({ elementId }) => elementId),
    privacyPolicyConsentElementId,
  ]) {
    const control = page.document.getElementById(elementId);
    if (control !== null) {
      controlMarkerByElement.set(control, elementId);
    }
  }
  for (const button of Array.from(page.document.querySelectorAll("button"))) {
    if (normalizedTextOf(button) === pageText.submitButton) {
      controlMarkerByElement.set(button, "submit");
    }
  }
  return controlMarkerByElement;
};

const renderedDomTextOf = (page: LoadedMaPage): string => {
  const elements = Array.from(page.document.querySelectorAll("*"));
  const textWalker = page.document.createTreeWalker(
    page.document.documentElement,
    page.window.NodeFilter.SHOW_TEXT,
  );
  const textNodeTexts: string[] = [];
  for (
    let textNode = textWalker.nextNode();
    textNode !== null;
    textNode = textWalker.nextNode()
  ) {
    if (textNode.parentElement?.localName !== "style") {
      textNodeTexts.push(textNode.textContent ?? "");
    }
  }
  return [
    ...textNodeTexts,
    ...elements.flatMap((element) =>
      Array.from(element.attributes).map((attribute) => attribute.value),
    ),
    ...elements.flatMap((element) =>
      element instanceof page.window.HTMLInputElement ||
      element instanceof page.window.HTMLTextAreaElement
        ? [element.value]
        : [],
    ),
  ].join("\n");
};

const consoleErrorCalledWith = (
  consoleErrorSpy: { mock: { calls: unknown[][] } },
  error: Error,
): boolean =>
  consoleErrorSpy.mock.calls.some((consoleErrorArguments) =>
    consoleErrorArguments.includes(error),
  );

const networkRequestSendersStub = (): string[] => {
  const sentRequests: string[] = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL): Promise<Response> => {
    sentRequests.push(`fetch ${String(input)}`);
    return Promise.reject(
      new TypeError("The neutral page must not send any request"),
    );
  });
  vi.stubGlobal(
    "XMLHttpRequest",
    class {
      open(): void {}
      setRequestHeader(): void {}
      send(): void {
        sentRequests.push("XMLHttpRequest send");
      }
    },
  );
  Object.defineProperty(navigator, "sendBeacon", {
    configurable: true,
    value: (url: string | URL): boolean => {
      sentRequests.push(`sendBeacon ${String(url)}`);
      return true;
    },
  });
  return sentRequests;
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "sendBeacon");
});

describe("M&A neutral page", () => {
  it("shows only the guidance sentence and the contact line when d is absent, empty, undecodable or fails the deal shape", async () => {
    const searches = [
      "",
      `?c=${verificationCompanyNameBase64Url}&a=1`,
      "?d=",
      "?d=not-valid-base64url!!!",
      `?d=not-valid-base64url!!!&c=${verificationCompanyNameBase64Url}&a=1`,
      `?d=${lengthRemainderOneDealBase64Url}`,
      `?d=${invalidUtf8DealBase64Url}&c=${verificationCompanyNameBase64Url}&a=1`,
      `?d=${nonJsonDealBase64Url}`,
      `?d=${emptyLinesDealBase64Url}`,
      `?d=${emptyLinesDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=2`,
    ];
    const outcomes = [];
    for (const search of searches) {
      const page = await pageLoad(search);
      outcomes.push({
        search,
        shownText: shownTextOf(page),
        guidanceShownExactly: shownElementsOf(page, "body *").some(
          (element) => normalizedTextOf(element) === pageText.neutralGuidance,
        ),
        contactTexts: shownElementsOf(page, ".ma-contact").map(
          normalizedTextOf,
        ),
      });
    }

    expect(outcomes).toEqual(
      searches.map((search) => ({
        search,
        shownText: `${asciiWhitespaceRemove(pageText.neutralGuidance)}${asciiWhitespaceRemove(pageText.neutralContact)}`,
        guidanceShownExactly: true,
        contactTexts: [pageText.neutralContact],
      })),
    );
  });

  it("sends no record and no request and renders no header, heading, answer link, form or deal root when d is absent, empty, undecodable or fails the deal shape", async () => {
    const searches = [
      "",
      `?c=${verificationCompanyNameBase64Url}`,
      `?c=${verificationCompanyNameBase64Url}&a=2`,
      "?d=",
      "?d=not-valid-base64url!!!",
      `?d=${invalidUtf8DealBase64Url}&c=${verificationCompanyNameBase64Url}`,
      `?d=${emptyLinesDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
      `?d=${emptyLinesDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=2`,
    ];
    const sentRequests = networkRequestSendersStub();
    const outcomes = [];
    for (const search of searches) {
      const page = await pageLoad(search);
      outcomes.push({
        search,
        sentRecords: page.sentRecords,
        sentRequests: [...sentRequests],
        headerCount: page.document.querySelectorAll("header").length,
        headingCount: page.document.querySelectorAll("h1").length,
        answerChoiceLinkCount: answerChoiceLinksOf(page).length,
        formCount: page.document.querySelectorAll("form").length,
        dealRootCount:
          page.document.querySelectorAll("[data-ma-deal-id]").length,
      });
    }

    expect(outcomes).toEqual(
      searches.map((search) => ({
        search,
        sentRecords: [],
        sentRequests: [],
        headerCount: 1,
        headingCount: 0,
        answerChoiceLinkCount: 0,
        formCount: 0,
        dealRootCount: 0,
      })),
    );
  });

  it("shows no deal summary heading", async () => {
    const page = await pageLoad("");

    expect(
      shownTextOf(page).includes(
        asciiWhitespaceRemove(pageText.dealSummaryHeading),
      ),
    ).toBe(false);
  });
});

describe("M&A pages document", () => {
  it("declares noindex to robots on the neutral page and on the per-deal page", async () => {
    const neutralPage = await pageLoad("");
    const perDealPage = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const robotsContentsOf = (page: LoadedMaPage): (string | null)[] =>
      Array.from(
        page.document.head.querySelectorAll('meta[name="robots"]'),
      ).map((meta) => meta.getAttribute("content"));

    expect({
      neutralPage: robotsContentsOf(neutralPage),
      perDealPage: robotsContentsOf(perDealPage),
    }).toEqual({ neutralPage: ["noindex"], perDealPage: ["noindex"] });
  });

  it("loads the private page assets and the GA4 initializer from their public paths", async () => {
    const page = await pageLoad("");

    expect(
      Array.from(page.document.querySelectorAll("script[src]"), (script) =>
        script.getAttribute("src"),
      ),
    ).toContain("/js/ga4-init.js");
    expect(
      Array.from(page.document.querySelectorAll("script[src]"), (script) =>
        script.getAttribute("src"),
      ),
    ).toContain("/ma/assets/ma.js");
    expect(
      Array.from(
        page.document.querySelectorAll('link[rel="stylesheet"]'),
        (link) => link.getAttribute("href"),
      ),
    ).toContain("/ma/assets/ma.css");
  });
});

describe("M&A per-deal answer page choice screen", () => {
  it("shows only the common header, the heading, the two deal fact lines (no deal summary heading), the question, the three answer links in one container and the contact line", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const answerChoiceLinks = answerChoiceLinksOf(page);

    expect({
      shownText: shownTextOf(page),
      headerClassNames: documentHeaderClassNamesOf(page),
      headingTexts: shownElementsOf(page, "h1").map(normalizedTextOf),
      answerChoiceLinkTexts: answerChoiceLinks.map(normalizedTextOf),
      answerChoiceLinkContainerCount: new Set(
        answerChoiceLinks.map((link) => link.parentElement),
      ).size,
      shownFormCount: shownElementsOf(page, "form").length,
      dealSummaryHeadingShown: shownTextOf(page).includes(
        asciiWhitespaceRemove(pageText.dealSummaryHeading),
      ),
    }).toEqual({
      shownText: [
        pageText.heading,
        pageText.dealSummaryLocationAndScaleLine,
        pageText.dealSummaryRevenueLine,
        pageText.choiceIntro,
        ...answerChoiceNumbers.map(
          (answerChoiceNumber) => answerChoiceLabelByNumber[answerChoiceNumber],
        ),
        pageText.perDealContact,
      ]
        .map(asciiWhitespaceRemove)
        .join(""),
      headerClassNames: ["site-header"],
      headingTexts: [pageText.heading],
      answerChoiceLinkTexts: answerChoiceNumbers.map(
        (answerChoiceNumber) => answerChoiceLabelByNumber[answerChoiceNumber],
      ),
      answerChoiceLinkContainerCount: 1,
      shownFormCount: 0,
      dealSummaryHeadingShown: false,
    });
  });

  it("links each of the three answers to the same page with d and c carried over and a set to its number", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );

    expect(answerChoiceLinkTargetsOf(page)).toEqual(
      answerChoiceNumbers.map(
        (answerChoiceNumber) =>
          `${siteOrigin}${neutralPagePathname}?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${answerChoiceNumber}`,
      ),
    );
  });

  it("links each of the three answers with d carried over and a set, omitting c when it is absent", async () => {
    const page = await pageLoad(`?d=${sampleDealBase64Url}`);

    expect(answerChoiceLinkTargetsOf(page)).toEqual(
      answerChoiceNumbers.map(
        (answerChoiceNumber) =>
          `${siteOrigin}${neutralPagePathname}?d=${sampleDealBase64Url}&a=${answerChoiceNumber}`,
      ),
    );
  });

  it("gives every link on the choice screen exactly the href https://uminoseisaku.com/private/ma/?d={d}&c={c}&a={number} with d and c unchanged", async () => {
    const linkCases = [
      {
        dealBase64Url: sampleDealBase64Url,
        companyNameBase64Url: verificationCompanyNameBase64Url,
      },
      {
        dealBase64Url: t0001DealBase64Url,
        companyNameBase64Url: miraiCompanyNameBase64Url,
      },
    ];
    const outcomes = [];
    for (const { dealBase64Url, companyNameBase64Url } of linkCases) {
      const page = await pageLoad(
        `?d=${dealBase64Url}&c=${companyNameBase64Url}`,
      );
      outcomes.push({
        dealBase64Url,
        companyNameBase64Url,
        linkHrefs: shownElementsOf(page, "a[href]").flatMap((element) =>
          element instanceof page.window.HTMLAnchorElement
            ? [element.href]
            : [],
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      linkCases.map(({ dealBase64Url, companyNameBase64Url }) => ({
        dealBase64Url,
        companyNameBase64Url,
        linkHrefs: answerChoiceNumbers.map(
          (answerChoiceNumber) =>
            `https://uminoseisaku.com/private/ma/?d=${dealBase64Url}&c=${companyNameBase64Url}&a=${answerChoiceNumber}`,
        ),
      })),
    );
  });

  it("renders the three answer links alike with an identical class attribute, no inline style, identical computed styles and no countdown or limited wording", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const comparedStyleProperties = [
      "background-color",
      "border-top-width",
      "border-top-style",
      "border-top-color",
      "border-right-color",
      "border-bottom-color",
      "border-left-color",
      "color",
      "font-size",
      "font-weight",
    ];
    const linkStyles = answerChoiceLinksOf(page).map((link) => {
      const computedStyle = page.window.getComputedStyle(link);
      return {
        classAttribute: link.getAttribute("class"),
        styleAttribute: link.getAttribute("style"),
        computedStyle: Object.fromEntries(
          comparedStyleProperties.map((property) => [
            property,
            computedStyle.getPropertyValue(property),
          ]),
        ),
      };
    });
    const shownText = shownTextOf(page);

    expect({
      linkStyles,
      countdownOrLimitedWordsShown: countdownOrLimitedWords.filter((word) =>
        shownText.includes(word),
      ),
    }).toEqual({
      linkStyles: answerChoiceNumbers.map(() => ({
        classAttribute: linkStyles[0]?.classAttribute,
        styleAttribute: null,
        computedStyle: linkStyles[0]?.computedStyle,
      })),
      countdownOrLimitedWordsShown: [],
    });
  });

  it("records exactly one open record with the deal id, the decoded company name, an empty answer number and the loaded page url", async () => {
    const search = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`;
    const page = await pageLoad(search);

    expect(page.sentRecords).toStrictEqual([
      expectedOpenRecordOf(verificationCompanyName, null, pageUrlOf(search)),
    ]);
  });

  it("renders the same choice screen and records an empty company name when c is absent", async () => {
    const pageWithCompanyName = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const search = `?d=${sampleDealBase64Url}`;
    const page = await pageLoad(search);

    expect({
      shownText: shownTextOf(page),
      sentRecords: page.sentRecords,
    }).toStrictEqual({
      shownText: shownTextOf(pageWithCompanyName),
      sentRecords: [expectedOpenRecordOf("", null, pageUrlOf(search))],
    });
  });

  it("renders the same choice screen and records an empty answer number when a is not an answer number", async () => {
    const pageWithoutAnswer = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const invalidAnswerChoiceParameters = ["9", "0", "6", "", "1.0", "abc"];
    const outcomes = [];
    for (const invalidAnswerChoiceParameter of invalidAnswerChoiceParameters) {
      const search = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${invalidAnswerChoiceParameter}`;
      const page = await pageLoad(search);
      outcomes.push({
        invalidAnswerChoiceParameter,
        shownText: shownTextOf(page),
        answerChoiceLinkTargets: answerChoiceLinkTargetsOf(page),
        sentRecords: page.sentRecords,
      });
    }

    expect(outcomes).toStrictEqual(
      invalidAnswerChoiceParameters.map((invalidAnswerChoiceParameter) => ({
        invalidAnswerChoiceParameter,
        shownText: shownTextOf(pageWithoutAnswer),
        answerChoiceLinkTargets: answerChoiceLinkTargetsOf(pageWithoutAnswer),
        sentRecords: [
          expectedOpenRecordOf(
            verificationCompanyName,
            null,
            pageUrlOf(
              `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${invalidAnswerChoiceParameter}`,
            ),
          ),
        ],
      })),
    );
  });

  it("treats a=5 as no answer, renders the same choice screen and records an empty answer number", async () => {
    const pageWithoutAnswer = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const search = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=5`;
    const page = await pageLoad(search);

    expect({
      shownText: shownTextOf(page),
      answerChoiceLinkTargets: answerChoiceLinkTargetsOf(page),
      sentRecords: page.sentRecords,
    }).toStrictEqual({
      shownText: shownTextOf(pageWithoutAnswer),
      answerChoiceLinkTargets: answerChoiceLinkTargetsOf(pageWithoutAnswer),
      sentRecords: [
        expectedOpenRecordOf(verificationCompanyName, null, pageUrlOf(search)),
      ],
    });
  });

  it("treats a=3, the removed sale-intent choice, as no answer, renders the choice screen with links only for 1, 2 and 4 and records an empty answer number", async () => {
    const pageWithoutAnswer = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const search = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=3`;
    const page = await pageLoad(search);

    expect({
      shownText: shownTextOf(page),
      answerChoiceLinkTargets: answerChoiceLinkTargetsOf(page),
      sentRecords: page.sentRecords,
    }).toStrictEqual({
      shownText: shownTextOf(pageWithoutAnswer),
      answerChoiceLinkTargets: answerChoiceLinkTargetsOf(pageWithoutAnswer),
      sentRecords: [
        expectedOpenRecordOf(verificationCompanyName, null, pageUrlOf(search)),
      ],
    });
  });

  it("renders the same choice screen and records an empty company name when c cannot be decoded", async () => {
    const pageWithoutCompanyName = await pageLoad(`?d=${sampleDealBase64Url}`);
    const undecodableCompanyNameParameters = [
      "gA",
      "_w",
      "A",
      "5Yu",
      verificationCompanyName,
      "%2B%2F%2B%2F",
    ];
    const outcomes = [];
    for (const undecodableCompanyNameParameter of undecodableCompanyNameParameters) {
      const search = `?d=${sampleDealBase64Url}&c=${undecodableCompanyNameParameter}`;
      const page = await pageLoad(search);
      outcomes.push({
        undecodableCompanyNameParameter,
        shownText: shownTextOf(page),
        sentRecords: page.sentRecords,
      });
    }

    expect(outcomes).toStrictEqual(
      undecodableCompanyNameParameters.map(
        (undecodableCompanyNameParameter) => ({
          undecodableCompanyNameParameter,
          shownText: shownTextOf(pageWithoutCompanyName),
          sentRecords: [
            expectedOpenRecordOf(
              "",
              null,
              pageUrlOf(
                `?d=${sampleDealBase64Url}&c=${undecodableCompanyNameParameter}`,
              ),
            ),
          ],
        }),
      ),
    );
  });

  it("resolves the page start, logs the error and still renders the same choice screen when the open record send fails", async () => {
    const search = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`;
    const pageWithOpenRecordSent = await pageLoad(search);
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const page = await pageLoad(search, { open: "fails" });

    expect({
      sentRecords: page.sentRecords,
      errorLogged: consoleErrorCalledWith(
        consoleErrorSpy,
        page.recordSendError,
      ),
      shownText: shownTextOf(page),
    }).toStrictEqual({
      sentRecords: [
        expectedOpenRecordOf(verificationCompanyName, null, pageUrlOf(search)),
      ],
      errorLogged: true,
      shownText: shownTextOf(pageWithOpenRecordSent),
    });
  });
});

describe("M&A per-deal answer page contact screen", () => {
  it("records exactly one open record carrying the answer number for each of a=1, a=2 and a=4", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      outcomes.push({ answerChoiceNumber, sentRecords: page.sentRecords });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        sentRecords: [
          expectedOpenRecordOf(
            verificationCompanyName,
            answerChoiceNumber,
            contactScreenPageUrlOf(answerChoiceNumber),
          ),
        ],
      })),
    );
  });

  it("opens the contact screen from each answer link with the thanks and the accepted answer wording and no answer links", async () => {
    const choicePage = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const answerChoiceLinks = answerChoiceLinksOf(choicePage).map((link) => ({
      linkText: normalizedTextOf(link),
      linkTarget: new URL(link.href),
    }));
    const outcomes = [];
    for (const [
      linkIndex,
      { linkText, linkTarget },
    ] of answerChoiceLinks.entries()) {
      const answerChoiceNumber = answerChoiceNumbers[linkIndex];
      const page = await pageLoad(linkTarget.search);
      outcomes.push({
        linkText,
        pathname: linkTarget.pathname,
        orderedTexts: textsFoundInOrder(shownTextOf(page), [
          pageText.thanks,
          acceptedAnswerTextOf(answerChoiceNumber),
          pageText.contactGuidance,
        ]),
        answerChoiceLinkCount: answerChoiceLinksOf(page).length,
        sentRecords: page.sentRecords,
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber, linkIndex) => ({
        linkText: answerChoiceLabelByNumber[answerChoiceNumber],
        pathname: neutralPagePathname,
        orderedTexts: [
          pageText.thanks,
          acceptedAnswerTextOf(answerChoiceNumber),
          pageText.contactGuidance,
        ],
        answerChoiceLinkCount: 0,
        sentRecords: [
          expectedOpenRecordOf(
            verificationCompanyName,
            answerChoiceNumber,
            pageUrlOf(answerChoiceLinks[linkIndex].linkTarget.search),
          ),
        ],
      })),
    );
  });

  it("shows the contact screen guidance as the reason-free sentence with no mention of a future-contact reason, for each answer", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      outcomes.push({
        answerChoiceNumber,
        guidanceTexts: shownElementsOf(page, ".ma-contact-guidance").map(
          normalizedTextOf,
        ),
        pageMentionsFutureContactReason:
          shownTextOf(page).includes("今後のご連絡のため"),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        guidanceTexts: [pageText.contactGuidance],
        pageMentionsFutureContactReason: false,
      })),
    );
  });

  it("shows the thanks, the guidance, the five required fields, the optional free text, the privacy note, the consent checkbox and the submit button in this order", async () => {
    const expectedItemsOf = (
      answerChoiceNumber: AnswerChoiceNumber,
    ): string[] =>
      [
        pageText.thanks,
        acceptedAnswerTextOf(answerChoiceNumber),
        pageText.contactGuidance,
        ...contactTextControls.map(({ elementId }) => `[[${elementId}]]`),
        pageText.privacyNote,
        `[[${privacyPolicyConsentElementId}]]`,
        "[[submit]]",
      ].map(asciiWhitespaceRemove);
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      outcomes.push({
        answerChoiceNumber,
        orderedItems: textsFoundInOrder(
          shownContentOf(
            page.window,
            page.document.body,
            contactScreenControlMarkersOf(page),
          ),
          expectedItemsOf(answerChoiceNumber),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        orderedItems: expectedItemsOf(answerChoiceNumber),
      })),
    );
  });

  it("shows every contact field empty with its id, type and label, marks the five fields and the consent checkbox required with a required mark and leaves the free text optional", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      const privacyPolicyConsentCheckbox = privacyPolicyConsentCheckboxOf(page);
      outcomes.push({
        answerChoiceNumber,
        textControls: contactTextControls.map(({ elementId }) => {
          const control = formControlById(page, elementId);
          return {
            elementId,
            controlType: control.type,
            shown: isElementShown(page.window, control),
            required: control.required,
            labelTexts: labelTextsOf(control),
            requiredMarkInLabel: requiredMarkInLabelOf(control),
            value: control.value,
          };
        }),
        privacyPolicyConsent: {
          shown: isElementShown(page.window, privacyPolicyConsentCheckbox),
          required: privacyPolicyConsentCheckbox.required,
          labelTexts: labelTextsOf(privacyPolicyConsentCheckbox),
          requiredMarkInLabel: requiredMarkInLabelOf(
            privacyPolicyConsentCheckbox,
          ),
          checked: privacyPolicyConsentCheckbox.checked,
        },
        requiredControlCount: shownElementsOf(page, "form [required]").length,
        shownAlertTexts: shownAlertTextsOf(page),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        textControls: contactTextControls.map(
          ({ elementId, controlType, required, labelText }) => ({
            elementId,
            controlType,
            shown: true,
            required,
            labelTexts: [
              asciiWhitespaceRemove(
                required ? `${labelText}${pageText.requiredMark}` : labelText,
              ),
            ],
            requiredMarkInLabel: required,
            value: "",
          }),
        ),
        privacyPolicyConsent: {
          shown: true,
          required: true,
          labelTexts: [
            `${pageText.privacyPolicyConsent}${pageText.requiredMark}`,
          ],
          requiredMarkInLabel: true,
          checked: false,
        },
        requiredControlCount: 6,
        shownAlertTexts: [],
      })),
    );
  });

  it("links the privacy policy wording in the privacy note to the corporate advisory privacy policy", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      outcomes.push({
        answerChoiceNumber,
        privacyPolicyLinks: shownElementsOf(page, "a")
          .filter(
            (link) => normalizedTextOf(link) === pageText.privacyPolicyLink,
          )
          .flatMap((link) =>
            link instanceof page.window.HTMLAnchorElement ? [link] : [],
          )
          .map((link) => ({
            href: link.href,
            enclosingText: asciiWhitespaceRemove(
              link.parentElement?.textContent ?? "",
            ),
          })),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        privacyPolicyLinks: [
          {
            href: corporateAdvisoryPrivacyPolicyUrl,
            enclosingText: asciiWhitespaceRemove(pageText.privacyNote),
          },
        ],
      })),
    );
  });

  it("shows neither the closing note, the decline reasons nor the additional answers and has no checkbox other than the privacy policy consent", async () => {
    const removedContactScreenTexts = [
      "ここで閉じていただいても問題ありません",
      "見送られた理由",
      "このほかに当てはまるもの",
    ];
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      const shownText = shownTextOf(page);
      outcomes.push({
        answerChoiceNumber,
        removedTextsShown: removedContactScreenTexts.filter((removedText) =>
          shownText.includes(removedText),
        ),
        checkboxIds: Array.from(
          page.document.querySelectorAll('input[type="checkbox"]'),
        ).map((checkbox) => checkbox.id),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        removedTextsShown: [],
        checkboxIds: [privacyPolicyConsentElementId],
      })),
    );
  });
});

describe("M&A per-deal answer page submission", () => {
  it("sends no submit record and keeps the form when the submit button is pressed with every field empty and the consent unchecked", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await contactScreenLoad(answerChoiceNumber);
      await submitButtonPress(page);
      outcomes.push({
        answerChoiceNumber,
        submitRecords: sentRecordsOfKind(page, "submit"),
        completionShown: completionShownOf(page),
        shownFormCount: shownElementsOf(page, "form").length,
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        submitRecords: [],
        completionShown: false,
        shownFormCount: 1,
      })),
    );
  });

  it("sends no submit record when one required field is empty, the email address is malformed or the consent is unchecked", async () => {
    const blockedSubmissions: {
      situation: string;
      contactDetails: ContactDetails;
      privacyPolicyConsented: boolean;
    }[] = [
      ...contactTextControls
        .filter(({ required }) => required)
        .map(({ fieldName }) => ({
          situation: `${fieldName} left empty`,
          contactDetails: { ...enteredContactDetails, [fieldName]: "" },
          privacyPolicyConsented: true,
        })),
      {
        situation: "email address without an at sign",
        contactDetails: {
          ...enteredContactDetails,
          emailAddress: "hanako.example.com",
        },
        privacyPolicyConsented: true,
      },
      {
        situation: "privacy policy consent unchecked",
        contactDetails: enteredContactDetails,
        privacyPolicyConsented: false,
      },
    ];
    const outcomes = [];
    for (const {
      situation,
      contactDetails,
      privacyPolicyConsented,
    } of blockedSubmissions) {
      const page = await contactScreenLoad(2);
      contactFormFill(page, contactDetails, privacyPolicyConsented);
      await submitButtonPress(page);
      outcomes.push({
        situation,
        submitRecords: sentRecordsOfKind(page, "submit"),
        completionShown: completionShownOf(page),
        contactFormValues: contactFormValuesOf(page),
      });
    }

    expect(outcomes).toStrictEqual(
      blockedSubmissions.map(({ situation, contactDetails }) => ({
        situation,
        submitRecords: [],
        completionShown: false,
        contactFormValues: contactDetails,
      })),
    );
  });

  it("sends exactly one submit record with the thirteen entries, shows the completion sentence and removes the form for each answer", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await completionScreenLoad(answerChoiceNumber);
      outcomes.push({
        answerChoiceNumber,
        sentRecords: page.sentRecords,
        completionShown: completionShownOf(page),
        shownFormCount: shownElementsOf(page, "form").length,
        shownAlertTexts: shownAlertTextsOf(page),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        sentRecords: [
          expectedOpenRecordOf(
            verificationCompanyName,
            answerChoiceNumber,
            contactScreenPageUrlOf(answerChoiceNumber),
          ),
          expectedSubmitRecordOf(
            answerChoiceNumber,
            enteredContactDetails,
            contactScreenPageUrlOf(answerChoiceNumber),
          ),
        ],
        completionShown: true,
        shownFormCount: 0,
        shownAlertTexts: [],
      })),
    );
  });

  it("sends the free text as an empty value when it is left blank", async () => {
    const contactDetailsWithoutFreeText: ContactDetails = {
      ...enteredContactDetails,
      freeText: "",
    };
    const page = await contactScreenLoad(1);
    contactFormFill(page, contactDetailsWithoutFreeText, true);
    await submitButtonPress(page);

    expect({
      submitRecords: sentRecordsOfKind(page, "submit"),
      completionShown: completionShownOf(page),
    }).toStrictEqual({
      submitRecords: [
        expectedSubmitRecordOf(
          1,
          contactDetailsWithoutFreeText,
          contactScreenPageUrlOf(1),
        ),
      ],
      completionShown: true,
    });
  });

  it("sends the phone number normalized to ASCII digits, hyphens, spaces, plus and parentheses", async () => {
    const phoneNumberCases = [
      {
        phoneNumberInput: "０３－５５５５－０１９９",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        phoneNumberInput: "03ー5555ー0199",
        normalizedPhoneNumber: "03-5555-0199",
      },
      {
        phoneNumberInput: "＋８１　（３）　５５５５－０１９９",
        normalizedPhoneNumber: "+81 (3) 5555-0199",
      },
      {
        phoneNumberInput: "　090\u20115555\u22120199 ",
        normalizedPhoneNumber: "090-5555-0199",
      },
      {
        phoneNumberInput: "0355550199",
        normalizedPhoneNumber: "0355550199",
      },
    ];
    const outcomes = [];
    for (const { phoneNumberInput } of phoneNumberCases) {
      const page = await contactScreenLoad(4);
      contactFormFill(
        page,
        { ...enteredContactDetails, phoneNumber: phoneNumberInput },
        true,
      );
      await submitButtonPress(page);
      outcomes.push({
        phoneNumberInput,
        submitRecords: sentRecordsOfKind(page, "submit"),
        completionShown: completionShownOf(page),
      });
    }

    expect(outcomes).toStrictEqual(
      phoneNumberCases.map(({ phoneNumberInput, normalizedPhoneNumber }) => ({
        phoneNumberInput,
        submitRecords: [
          expectedSubmitRecordOf(
            4,
            {
              ...enteredContactDetails,
              phoneNumber: normalizedPhoneNumber,
            },
            contactScreenPageUrlOf(4),
          ),
        ],
        completionShown: true,
      })),
    );
  });

  it("sends no submit record and reports the phone number message when the phone number is malformed", async () => {
    const malformedPhoneNumbers = [
      "abc",
      "電話",
      "0312",
      "０３１２",
      "03-1234-567",
      "03-0000-000a",
      "03.5555.0199",
    ];
    const outcomes = [];
    for (const malformedPhoneNumber of malformedPhoneNumbers) {
      const page = await contactScreenLoad(2);
      contactFormFill(
        page,
        { ...enteredContactDetails, phoneNumber: malformedPhoneNumber },
        true,
      );
      await submitButtonPress(page);
      outcomes.push({
        malformedPhoneNumber,
        submitRecords: sentRecordsOfKind(page, "submit"),
        phoneNumberValidationMessage: formControlById(
          page,
          phoneNumberElementId,
        ).validationMessage,
        completionShown: completionShownOf(page),
      });
    }

    expect(outcomes).toStrictEqual(
      malformedPhoneNumbers.map((malformedPhoneNumber) => ({
        malformedPhoneNumber,
        submitRecords: [],
        phoneNumberValidationMessage: pageText.phoneNumberInvalid,
        completionShown: false,
      })),
    );
  });

  it("sends the submit record once the malformed phone number is corrected", async () => {
    const page = await contactScreenLoad(2);
    contactFormFill(
      page,
      { ...enteredContactDetails, phoneNumber: "abc" },
      true,
    );
    await submitButtonPress(page);
    const submitRecordsBeforeCorrection = sentRecordsOfKind(page, "submit");
    const phoneNumberControl = formControlById(page, phoneNumberElementId);
    formControlValueEnter(
      page,
      phoneNumberControl,
      enteredContactDetails.phoneNumber,
    );
    const validationMessageAfterCorrection =
      phoneNumberControl.validationMessage;
    await submitButtonPress(page);

    expect({
      submitRecordsBeforeCorrection,
      validationMessageAfterCorrection,
      submitRecords: sentRecordsOfKind(page, "submit"),
      completionShown: completionShownOf(page),
    }).toStrictEqual({
      submitRecordsBeforeCorrection: [],
      validationMessageAfterCorrection: "",
      submitRecords: [
        expectedSubmitRecordOf(
          2,
          enteredContactDetails,
          contactScreenPageUrlOf(2),
        ),
      ],
      completionShown: true,
    });
  });

  it("keeps the entered values and the consent, re-enables the submit button, shows the failure alert and logs the error when the submit send fails", async () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const page = await sendFailureScreenLoad(2);

    expect({
      submitRecords: sentRecordsOfKind(page, "submit"),
      shownAlertTexts: shownAlertTextsOf(page),
      completionShown: completionShownOf(page),
      contactFormValues: contactFormValuesOf(page),
      privacyPolicyConsented: privacyPolicyConsentCheckboxOf(page).checked,
      submitButtonDisabled: submitButtonOf(page).disabled,
      errorLogged: consoleErrorCalledWith(
        consoleErrorSpy,
        page.recordSendError,
      ),
    }).toStrictEqual({
      submitRecords: [
        expectedSubmitRecordOf(
          2,
          enteredContactDetails,
          contactScreenPageUrlOf(2),
        ),
      ],
      shownAlertTexts: [`${pageText.sendFailure} メールで連絡`],
      completionShown: false,
      contactFormValues: enteredContactDetails,
      privacyPolicyConsented: true,
      submitButtonDisabled: false,
      errorLogged: true,
    });
  });

  it("shows a visible mail fallback link text after a failed submit", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = await contactScreenLoad(2, { submit: "fails" });
    contactFormFill(page, enteredContactDetails, true);
    await submitButtonPress(page);
    const mailLink = page.document.querySelector<HTMLAnchorElement>(
      'a[href^="mailto:info@uminoseisaku.com"]',
    );
    expect(mailLink?.textContent).toBe("メールで連絡");
  });

  it("rebuilds the mail fallback with edited values after a second failed submit", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const oldCompanyName = "旧会社名";
    const newCompanyName = "新会社名";
    const page = await contactScreenLoad(2, { submit: "fails" });
    contactFormFill(
      page,
      { ...enteredContactDetails, companyName: oldCompanyName },
      true,
    );
    await submitButtonPress(page);
    const firstMailLink = page.document.querySelector<HTMLAnchorElement>(
      'a[href^="mailto:info@uminoseisaku.com"]',
    );
    expect(firstMailLink).not.toBeNull();
    const firstMailBody = new URL(firstMailLink!.href).searchParams.get("body");
    expect(firstMailBody).toContain(`会社名: ${oldCompanyName}`);
    expect(firstMailBody).toContain(enteredContactDetails.personName);
    expect(firstMailBody).toContain(enteredContactDetails.emailAddress);
    expect(firstMailBody).toContain(enteredContactDetails.freeText);

    formControlValueEnter(
      page,
      formControlById(page, "company-name"),
      newCompanyName,
    );
    await submitButtonPress(page);

    const mailLinks = page.document.querySelectorAll<HTMLAnchorElement>(
      'a[href^="mailto:info@uminoseisaku.com"]',
    );
    expect(mailLinks).toHaveLength(1);
    const secondMailBody = new URL(mailLinks[0].href).searchParams.get("body");
    expect(secondMailBody).toContain(`会社名: ${newCompanyName}`);
    expect(secondMailBody).not.toContain(`会社名: ${oldCompanyName}`);
  });

  it("sends again and shows the completion sentence without the failure alert when the submit button is pressed again after a failed send", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = await sendFailureScreenLoad(2);
    page.submitSendOutcomeChange("succeeds");
    await submitButtonPress(page);

    expect({
      submitRecords: sentRecordsOfKind(page, "submit"),
      completionShown: completionShownOf(page),
      shownAlertTexts: shownAlertTextsOf(page),
    }).toStrictEqual({
      submitRecords: [
        expectedSubmitRecordOf(
          2,
          enteredContactDetails,
          contactScreenPageUrlOf(2),
        ),
        expectedSubmitRecordOf(
          2,
          enteredContactDetails,
          contactScreenPageUrlOf(2),
        ),
      ],
      completionShown: true,
      shownAlertTexts: [],
    });
  });

  it("never sends the removed decline reason or additional answer entries", async () => {
    const outcomes = [];
    for (const answerChoiceNumber of answerChoiceNumbers) {
      const page = await completionScreenLoad(answerChoiceNumber);
      outcomes.push({
        answerChoiceNumber,
        sentRecordKinds: page.sentRecords.map(
          (sentRecord) => sentRecord[recordFormEntryKey.kind],
        ),
        removedEntryIdsSent: page.sentRecords.flatMap((sentRecord) =>
          Object.keys(sentRecord).filter((recordFormEntryId) =>
            removedRecordFormEntryIds.includes(recordFormEntryId),
          ),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      answerChoiceNumbers.map((answerChoiceNumber) => ({
        answerChoiceNumber,
        sentRecordKinds: ["open", "submit"],
        removedEntryIdsSent: [],
      })),
    );
  });
});

describe("M&A shared answer page records", () => {
  it("puts the whole location.href, including extra parameters and the fragment, into the open record and the submit record", async () => {
    const choicePageUrlSuffix = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&utm_source=mail#top`;
    const contactPageUrlSuffix = `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}&a=2&utm_source=mail#reply`;
    const choicePage = await pageLoad(choicePageUrlSuffix);
    const contactPage = await pageLoad(contactPageUrlSuffix);
    contactFormFill(contactPage, enteredContactDetails, true);
    await submitButtonPress(contactPage);

    expect({
      choicePageHref: choicePage.window.location.href,
      choicePageSentRecords: choicePage.sentRecords,
      contactPageHref: contactPage.window.location.href,
      contactPageSentRecords: contactPage.sentRecords,
    }).toStrictEqual({
      choicePageHref: pageUrlOf(choicePageUrlSuffix),
      choicePageSentRecords: [
        expectedOpenRecordOf(
          verificationCompanyName,
          null,
          pageUrlOf(choicePageUrlSuffix),
        ),
      ],
      contactPageHref: pageUrlOf(contactPageUrlSuffix),
      contactPageSentRecords: [
        expectedOpenRecordOf(
          verificationCompanyName,
          2,
          pageUrlOf(contactPageUrlSuffix),
        ),
        expectedSubmitRecordOf(
          2,
          enteredContactDetails,
          pageUrlOf(contactPageUrlSuffix),
        ),
      ],
    });
  });

  it("records the deal id decoded from d and the company name decoded from c for the t0001 deal on open and on submit", async () => {
    const choicePageUrlSuffix = `?d=${t0001DealBase64Url}&c=${miraiCompanyNameBase64Url}`;
    const contactPageUrlSuffix = `?d=${t0001DealBase64Url}&c=${verificationCompanyNameBase64Url}&a=1`;
    const choicePage = await pageLoad(choicePageUrlSuffix);
    const contactPage = await pageLoad(contactPageUrlSuffix);
    contactFormFill(contactPage, enteredContactDetails, true);
    await submitButtonPress(contactPage);

    expect({
      choicePageSentRecords: choicePage.sentRecords,
      contactPageSentRecords: contactPage.sentRecords,
    }).toStrictEqual({
      choicePageSentRecords: [
        {
          ...expectedOpenRecordOf(
            miraiCompanyName,
            null,
            pageUrlOf(choicePageUrlSuffix),
          ),
          [recordFormEntryKey.dealId]: t0001DealId,
        },
      ],
      contactPageSentRecords: [
        {
          ...expectedOpenRecordOf(
            verificationCompanyName,
            1,
            pageUrlOf(contactPageUrlSuffix),
          ),
          [recordFormEntryKey.dealId]: t0001DealId,
        },
        {
          ...expectedSubmitRecordOf(
            1,
            enteredContactDetails,
            pageUrlOf(contactPageUrlSuffix),
          ),
          [recordFormEntryKey.dealId]: t0001DealId,
        },
      ],
    });
  });
});

describe("M&A per-deal answer page contents on every screen", () => {
  it("renders none of the sample deal words in the DOM for the t0001 deal or without parameters", async () => {
    const sampleDealWords = ["サンプル地域", "サンプル売上高み", sampleDealId];
    const t0001PageUrlSuffixOf = (
      answerChoiceNumber: AnswerChoiceNumber,
    ): string =>
      `?d=${t0001DealBase64Url}&c=${verificationCompanyNameBase64Url}&a=${answerChoiceNumber}`;
    const screens: {
      screenName: string;
      load: () => Promise<LoadedPage>;
    }[] = [
      { screenName: "page without parameters", load: () => pageLoad("") },
      {
        screenName: "t0001 choice screen",
        load: () =>
          pageLoad(
            `?d=${t0001DealBase64Url}&c=${verificationCompanyNameBase64Url}`,
          ),
      },
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `t0001 contact screen for answer ${answerChoiceNumber}`,
        load: () => pageLoad(t0001PageUrlSuffixOf(answerChoiceNumber)),
      })),
      {
        screenName: "t0001 completion screen for answer 1",
        load: async () => {
          const page = await pageLoad(t0001PageUrlSuffixOf(1));
          contactFormFill(page, enteredContactDetails, true);
          await submitButtonPress(page);
          return page;
        },
      },
    ];
    const outcomes = [];
    for (const { screenName, load } of screens) {
      const page = await load();
      const renderedDomText = renderedDomTextOf(page);
      const serializedDocument = page.document.documentElement.outerHTML;
      outcomes.push({
        screenName,
        foundWords: sampleDealWords.filter(
          (word) =>
            renderedDomText.includes(word) || serializedDocument.includes(word),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      screens.map(({ screenName }) => ({ screenName, foundWords: [] })),
    );
  });

  it("starts the choice, contact, completion and send failure screens with the common header only, the heading and shows none of the removed texts", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const screens: {
      screenName: string;
      load: () => Promise<LoadedPage>;
    }[] = [
      {
        screenName: "choice screen",
        load: () =>
          pageLoad(
            `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
          ),
      },
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `contact screen for answer ${answerChoiceNumber}`,
        load: () => contactScreenLoad(answerChoiceNumber),
      })),
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `completion screen for answer ${answerChoiceNumber}`,
        load: () => completionScreenLoad(answerChoiceNumber),
      })),
      {
        screenName: "send failure screen for answer 2",
        load: () => sendFailureScreenLoad(2),
      },
    ];
    const headerAndHeading = asciiWhitespaceRemove(`${pageText.heading}`);
    const outcomes = [];
    for (const { screenName, load } of screens) {
      const page = await load();
      const renderedDomText = renderedDomTextOf(page);
      outcomes.push({
        screenName,
        shownTextStart: shownTextOf(page).slice(0, headerAndHeading.length),
        headerClassNames: documentHeaderClassNamesOf(page),
        headingTexts: shownElementsOf(page, "h1").map(normalizedTextOf),
        removedTextsFound: removedPageTexts.filter((removedText) =>
          renderedDomText.includes(removedText),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      screens.map(({ screenName }) => ({
        screenName,
        shownTextStart: headerAndHeading,
        headerClassNames: ["site-header"],
        headingTexts: [pageText.heading],
        removedTextsFound: [],
      })),
    );
  });

  it("renders neither the seller attributes nor the decoded company name on the neutral page, the choice screen or the contact screens", async () => {
    const perDealForbiddenWords = [
      ...sellerAttributeWords,
      verificationCompanyName,
    ];
    const neutralForbiddenWords = [
      ...sellerAttributeWords,
      ...dealSummaryApprovedWords,
      verificationCompanyName,
    ];
    const screens: {
      screenName: string;
      load: () => Promise<LoadedPage>;
      forbiddenWords: string[];
    }[] = [
      {
        screenName: "neutral page",
        load: () => pageLoad(`?c=${verificationCompanyNameBase64Url}`),
        forbiddenWords: neutralForbiddenWords,
      },
      {
        screenName: "choice screen",
        load: () =>
          pageLoad(
            `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
          ),
        forbiddenWords: perDealForbiddenWords,
      },
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `contact screen for answer ${answerChoiceNumber}`,
        load: () => contactScreenLoad(answerChoiceNumber),
        forbiddenWords: perDealForbiddenWords,
      })),
    ];
    const outcomes = [];
    for (const { screenName, load, forbiddenWords } of screens) {
      const renderedDomText = renderedDomTextOf(await load());
      outcomes.push({
        screenName,
        foundWords: forbiddenWords.filter((word) =>
          renderedDomText.includes(word),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      screens.map(({ screenName }) => ({ screenName, foundWords: [] })),
    );
  });

  it("renders neither the seller attributes nor the decoded company name on the completion and send failure screens", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const screens: {
      screenName: string;
      load: () => Promise<LoadedPage>;
    }[] = [
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `completion screen for answer ${answerChoiceNumber}`,
        load: () => completionScreenLoad(answerChoiceNumber),
      })),
      {
        screenName: "send failure screen for answer 2",
        load: () => sendFailureScreenLoad(2),
      },
    ];
    const forbiddenWords = [...sellerAttributeWords, verificationCompanyName];
    const outcomes = [];
    for (const { screenName, load } of screens) {
      const renderedDomText = renderedDomTextOf(await load());
      outcomes.push({
        screenName,
        foundWords: forbiddenWords.filter((word) =>
          renderedDomText.includes(word),
        ),
      });
    }

    expect(outcomes).toStrictEqual(
      screens.map(({ screenName }) => ({ screenName, foundWords: [] })),
    );
  });
});

describe("M&A per-deal answer page deal summary", () => {
  it("shows exactly the two deal fact lines, each with its exact text and no deal summary heading, immediately after the h1", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const headingElement = shownElementsOf(page, "h1")[0];
    const firstLineElement = headingElement?.nextElementSibling ?? null;
    const secondLineElement = firstLineElement?.nextElementSibling ?? null;
    const lineElements = [firstLineElement, secondLineElement].filter(
      (element): element is Element => element !== null,
    );

    expect({
      lineTexts: lineElements.map(normalizedTextOf),
      heading2Count: shownElementsOf(page, "h2").length,
      dealSummaryHeadingShown: shownTextOf(page).includes(
        asciiWhitespaceRemove(pageText.dealSummaryHeading),
      ),
    }).toStrictEqual({
      lineTexts: [
        pageText.dealSummaryLocationAndScaleLine,
        pageText.dealSummaryRevenueLine,
      ],
      heading2Count: 0,
      dealSummaryHeadingShown: false,
    });
  });

  it("styles each deal fact label navy and bold, its content like the body text, and gives each line no border and no background color", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const headingElement = shownElementsOf(page, "h1")[0];
    const firstLineElement = headingElement?.nextElementSibling ?? null;
    const secondLineElement = firstLineElement?.nextElementSibling ?? null;
    const lineElements = [firstLineElement, secondLineElement].filter(
      (element): element is Element => element !== null,
    );
    const bodyTextParagraph = shownElementsOf(page, "p").find(
      (paragraph) => normalizedTextOf(paragraph) === pageText.choiceIntro,
    );
    if (bodyTextParagraph === undefined) {
      throw new Error("The choice question paragraph was not found.");
    }
    const bodyTextStyle = page.window.getComputedStyle(bodyTextParagraph);
    const lineBoxStylesOf = (element: Element) => {
      const computedStyle = page.window.getComputedStyle(element);
      return {
        borderTopWidth: computedStyle.getPropertyValue("border-top-width"),
        backgroundColor: computedStyle.getPropertyValue("background-color"),
      };
    };
    const headingElementStyle = page.window.getComputedStyle(headingElement);

    expect({
      lineBoxStyles: lineElements.map(lineBoxStylesOf),
      labelStyles: lineElements.map((lineElement) => {
        const labelElement = lineElement.firstElementChild;
        if (labelElement === null) {
          throw new Error("A deal fact line has no label element.");
        }
        const labelStyle = page.window.getComputedStyle(labelElement);
        return {
          color: labelStyle.getPropertyValue("color"),
          fontWeight: labelStyle.getPropertyValue("font-weight"),
        };
      }),
      lineStyles: lineElements.map((lineElement) => {
        const lineStyle = page.window.getComputedStyle(lineElement);
        return {
          color: lineStyle.getPropertyValue("color"),
          fontWeight: lineStyle.getPropertyValue("font-weight"),
        };
      }),
    }).toStrictEqual({
      lineBoxStyles: [
        { borderTopWidth: "0px", backgroundColor: "rgba(0, 0, 0, 0)" },
        { borderTopWidth: "0px", backgroundColor: "rgba(0, 0, 0, 0)" },
      ],
      labelStyles: [
        {
          color: headingElementStyle.getPropertyValue("color"),
          fontWeight: "700",
        },
        {
          color: headingElementStyle.getPropertyValue("color"),
          fontWeight: "700",
        },
      ],
      lineStyles: [
        {
          color: bodyTextStyle.getPropertyValue("color"),
          fontWeight: bodyTextStyle.getPropertyValue("font-weight"),
        },
        {
          color: bodyTextStyle.getPropertyValue("color"),
          fontWeight: bodyTextStyle.getPropertyValue("font-weight"),
        },
      ],
    });
  });

  it("shows the two deal fact lines in order between the heading and the choice question on the choice screen, with no deal summary heading", async () => {
    const page = await pageLoad(
      `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );

    const orderedTexts = [
      pageText.heading,
      pageText.dealSummaryLocationAndScaleLine,
      pageText.dealSummaryRevenueLine,
      pageText.choiceIntro,
    ];

    expect({
      foundInOrder: textsFoundInOrder(shownTextOf(page), orderedTexts),
      dealSummaryHeadingShown: shownTextOf(page).includes(
        asciiWhitespaceRemove(pageText.dealSummaryHeading),
      ),
    }).toStrictEqual({
      foundInOrder: orderedTexts,
      dealSummaryHeadingShown: false,
    });
  });

  it("shows no estimate word on the choice screen or any contact screen", async () => {
    const screens: {
      screenName: string;
      load: () => Promise<LoadedPage>;
    }[] = [
      {
        screenName: "choice screen",
        load: () =>
          pageLoad(
            `?d=${sampleDealBase64Url}&c=${verificationCompanyNameBase64Url}`,
          ),
      },
      ...answerChoiceNumbers.map((answerChoiceNumber) => ({
        screenName: `contact screen for answer ${answerChoiceNumber}`,
        load: () => contactScreenLoad(answerChoiceNumber),
      })),
    ];
    const outcomes = [];
    for (const { screenName, load } of screens) {
      const renderedDomText = renderedDomTextOf(await load());
      outcomes.push({
        screenName,
        estimateWordFound: renderedDomText.includes(estimateWord),
      });
    }

    expect(outcomes).toStrictEqual(
      screens.map(({ screenName }) => ({
        screenName,
        estimateWordFound: false,
      })),
    );
  });

  it("shows exactly the one t0001 deal fact line immediately after the h1 and nothing else between the heading and the choice question", async () => {
    const page = await pageLoad(
      `?d=${t0001DealBase64Url}&c=${verificationCompanyNameBase64Url}`,
    );
    const headingElement = shownElementsOf(page, "h1")[0];
    const lineElement = headingElement?.nextElementSibling ?? null;

    expect({
      lineText: lineElement === null ? null : normalizedTextOf(lineElement),
      shownText: shownTextOf(page),
    }).toStrictEqual({
      lineText: t0001DealSummaryLine,
      shownText: [
        pageText.heading,
        t0001DealSummaryLine,
        pageText.choiceIntro,
        ...answerChoiceNumbers.map(
          (answerChoiceNumber) => answerChoiceLabelByNumber[answerChoiceNumber],
        ),
        pageText.perDealContact,
      ]
        .map(asciiWhitespaceRemove)
        .join(""),
    });
  });

  it("renders a deal fact label and value containing HTML as literal text immediately after the h1 with no element created from them", async () => {
    const markupCases = [
      {
        situation: "a script tag in the value",
        dealBase64Url: scriptInValueDealBase64Url,
        lineText: "所在地と規模：<script>alert(1)</script>",
      },
      {
        situation: "an image tag in the label and a script tag in the value",
        dealBase64Url: imageInLabelAndScriptInValueDealBase64Url,
        lineText: "<img src=x onerror=alert(1)>：<script>alert(1)</script>",
      },
    ];
    const outcomes = [];
    for (const { situation, dealBase64Url } of markupCases) {
      const page = await pageLoad(
        `?d=${dealBase64Url}&c=${verificationCompanyNameBase64Url}`,
      );
      const headingElement = shownElementsOf(page, "h1")[0];
      const lineElement = headingElement?.nextElementSibling ?? null;
      outcomes.push({
        situation,
        lineText: lineElement === null ? null : normalizedTextOf(lineElement),
        markupElementsInLineCount:
          lineElement === null
            ? null
            : lineElement.querySelectorAll("img, script").length,
        imageElementCount: page.document.querySelectorAll("img").length,
        scriptElementsWithPayloadCount: Array.from(
          page.document.querySelectorAll("script"),
        ).filter((script) => (script.textContent ?? "").includes("alert(1)"))
          .length,
      });
    }

    expect(outcomes).toStrictEqual(
      markupCases.map(({ situation, lineText }) => ({
        situation,
        lineText,
        markupElementsInLineCount: 0,
        imageElementCount: 2,
        scriptElementsWithPayloadCount: 0,
      })),
    );
  });
});
