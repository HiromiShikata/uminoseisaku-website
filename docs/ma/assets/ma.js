import { trackFormSubmit } from '../../js/ga4.js';

export const recordFormId = '1FAIpQLSemB2NPNDPQYpvoSXo4HlFL9bzyKnAoSZGIVADjr8g54TVPUg';
export const recordFormRelayUrl =
  'https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions';

export const recordFormEntryKey = Object.freeze({
  kind: 'entry.588280503',
  dealId: 'entry.1323388355',
  companyNameFromUrlParameter: 'entry.1213294330',
  answerChoiceNumber: 'entry.596397896',
  browserUserAgent: 'entry.1472673475',
  freeText: 'entry.1754301330',
  companyName: 'entry.1645369098',
  jobTitle: 'entry.1518313475',
  personName: 'entry.1140674140',
  emailAddress: 'entry.743746535',
  phoneNumber: 'entry.2135578053',
  submittedAtIsoUtc: 'entry.1382052450',
  pageUrl: 'entry.1335288493',
});

export const recordKind = Object.freeze({ open: 'open', submit: 'submit' });

export const answerChoiceLabelByNumber = new Map([
  [1, '1　今回の案件に興味がある'],
  [2, '2　今回の案件は見送るが、自社とシナジーが見込める案件の紹介は希望する'],
  [4, '4　いずれも希望しない'],
]);

const answerPageUrlParameterName = Object.freeze({ dealBase64Url: 'd', companyNameBase64Url: 'c', answerChoiceNumber: 'a' });

const answerPageMainElementSelector = 'main.ma-page';

const companyHeaderText = '海野制作株式会社';

const answerPageHeadingText = '譲渡案件のご案内';

const dealSummaryLabelValueSeparatorText = '：';

const dealSummaryLineLabelAndValueCount = 2;

const answerChoiceIntroText =
  '今回ご案内した案件への関心と、今後の案件紹介に関するご希望について、当てはまるものを1つお選びください。';

const answerPageContactText =
  'お問い合わせ：海野制作株式会社　コーポレートアドバイザリー事業部　藤山美穂（fujiyama.miho@uminoseisaku.com）';

const answerThanksText = 'ご回答ありがとうございました。';

const contactFormGuidanceText = 'ご担当者の情報をご記入ください。';

const requiredMarkText = '必須';

const freeTextLabelText = 'ご関心のある業種・規模があればご記入ください（任意）';

const freeTextAreaId = 'free-text';

const privacyPolicyUrl = 'https://uminoseisaku.com/privacypolicy-corporate-advisory.html';

const privacyNoteTextBeforePrivacyPolicyLink =
  'ご入力いただいた個人情報につきましては、当社のプライバシーポリシーに基づき適切に管理いたします。詳しくは「';

const privacyPolicyLinkText = 'プライバシーポリシー';

const privacyNoteTextAfterPrivacyPolicyLink = '」をご覧いただき、同意のうえ、送信してください。';

const privacyPolicyConsentCheckboxId = 'privacy-policy-consent';

const privacyPolicyConsentLabelText = 'プライバシーポリシーに同意する';

const sendButtonText = '送信する';

const sendFailureText = '送信できませんでした。通信環境をご確認のうえ、もう一度「送信する」を押してください。';

const mailBodyBuild = (submitRecord) => [
  ['会社名', submitRecord.companyName],
  ['役職', submitRecord.jobTitle],
  ['お名前', submitRecord.personName],
  ['メールアドレス', submitRecord.emailAddress],
  ['電話番号', submitRecord.phoneNumber],
  ['回答', answerChoiceLabelRead(submitRecord.answerChoiceNumber)],
  [freeTextLabelText, submitRecord.freeText],
].map(([label, value]) => `${label}: ${value}`).join('\n');

const sendCompletionText = '送信が完了しました。ご記入いただき、ありがとうございました。';

const phoneNumberInvalidMessage = '電話番号は数字とハイフンでご入力ください。';

const phoneNumberContactTextField = Object.freeze({
  inputId: 'phone-number',
  inputType: 'tel',
  autocompleteToken: 'tel',
  labelText: '電話番号',
  submitRecordPropertyName: 'phoneNumber',
});

const contactTextFields = Object.freeze([
  Object.freeze({
    inputId: 'company-name',
    inputType: 'text',
    autocompleteToken: 'organization',
    labelText: '会社名',
    submitRecordPropertyName: 'companyName',
  }),
  Object.freeze({
    inputId: 'job-title',
    inputType: 'text',
    autocompleteToken: 'organization-title',
    labelText: '役職',
    submitRecordPropertyName: 'jobTitle',
  }),
  Object.freeze({
    inputId: 'person-name',
    inputType: 'text',
    autocompleteToken: 'name',
    labelText: 'お名前',
    submitRecordPropertyName: 'personName',
  }),
  Object.freeze({
    inputId: 'email-address',
    inputType: 'email',
    autocompleteToken: 'email',
    labelText: 'メールアドレス',
    submitRecordPropertyName: 'emailAddress',
  }),
  phoneNumberContactTextField,
]);

const phoneNumberFullWidthCharacterPattern = /[０-９＋（）]/g;

const fullWidthToAsciiCodePointOffset = 0xfee0;

const phoneNumberHyphenLikeCharacterPattern = /[\uff0d\u30fc\u2010\u2011\u2013\u2014\u2212\uff70]/g;

const ideographicSpacePattern = /\u3000/g;

const phoneNumberAsciiCharacterPattern = /^[0-9 ()+-]+$/;

const nonDigitCharacterPattern = /[^0-9]/g;

const phoneNumberMinimumDigitCount = 10;

const base64UrlTextPattern = /^[A-Za-z0-9_-]+$/;

const base64BlockLength = 4;

const base64UrlTextLengthRemainderNeverValid = 1;

const answerChoiceNumberByUrlParameter = new Map(
  [...answerChoiceLabelByNumber.keys()].map((answerChoiceNumber) => [String(answerChoiceNumber), answerChoiceNumber]),
);

const answerChoiceLabelRead = (answerChoiceNumber) => {
  const answerChoiceLabel = answerChoiceLabelByNumber.get(answerChoiceNumber);
  if (answerChoiceLabel === undefined) {
    throw new Error(`No answer choice label exists for answer choice number ${answerChoiceNumber}.`);
  }
  return answerChoiceLabel;
};

const acceptedAnswerTextBuild = (answerChoiceNumber) => `「${answerChoiceLabelRead(answerChoiceNumber)}」で承りました。`;

const base64UrlUtf8TextDecode = (base64UrlText) => {
  if (
    typeof base64UrlText !== 'string' ||
    !base64UrlTextPattern.test(base64UrlText) ||
    base64UrlText.length % base64BlockLength === base64UrlTextLengthRemainderNeverValid
  ) {
    return null;
  }
  const base64Text = base64UrlText.replace(/-/g, '+').replace(/_/g, '/');
  const paddedBase64Text = base64Text.padEnd(Math.ceil(base64Text.length / base64BlockLength) * base64BlockLength, '=');
  const utf8Bytes = Uint8Array.from(atob(paddedBase64Text), (byteCharacter) => byteCharacter.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(utf8Bytes);
  } catch (utf8DecodeError) {
    if (utf8DecodeError.name === 'TypeError') {
      return null;
    }
    throw utf8DecodeError;
  }
};

export function companyNameBase64UrlDecode(companyNameBase64Url) {
  return base64UrlUtf8TextDecode(companyNameBase64Url) ?? '';
}

const dealJsonTextParse = (dealJsonText) => {
  try {
    return JSON.parse(dealJsonText);
  } catch (dealJsonParseError) {
    if (dealJsonParseError.name === 'SyntaxError') {
      return null;
    }
    throw dealJsonParseError;
  }
};

const dealSummaryLineIsWellFormed = (dealSummaryLine) =>
  Array.isArray(dealSummaryLine) &&
  dealSummaryLine.length === dealSummaryLineLabelAndValueCount &&
  dealSummaryLine.every((dealSummaryLineText) => typeof dealSummaryLineText === 'string');

const dealJsonValueIsWellFormed = (dealJsonValue) =>
  typeof dealJsonValue === 'object' &&
  dealJsonValue !== null &&
  !Array.isArray(dealJsonValue) &&
  typeof dealJsonValue.id === 'string' &&
  dealJsonValue.id !== '' &&
  Array.isArray(dealJsonValue.lines) &&
  dealJsonValue.lines.length > 0 &&
  dealJsonValue.lines.every(dealSummaryLineIsWellFormed);

export function dealInfoBase64UrlDecode(dealBase64Url) {
  const dealJsonText = base64UrlUtf8TextDecode(dealBase64Url);
  if (dealJsonText === null) {
    return null;
  }
  const dealJsonValue = dealJsonTextParse(dealJsonText);
  if (!dealJsonValueIsWellFormed(dealJsonValue)) {
    return null;
  }
  return { dealId: dealJsonValue.id, dealSummaryLines: dealJsonValue.lines };
}

export function answerChoiceNumberParse(answerChoiceNumberUrlParameter) {
  return answerChoiceNumberByUrlParameter.get(answerChoiceNumberUrlParameter) ?? null;
}

export function answerPageUrlParametersParse(pageUrlSearch) {
  const pageUrlParameters = new URLSearchParams(pageUrlSearch);
  const companyNameBase64Url = pageUrlParameters.get(answerPageUrlParameterName.companyNameBase64Url);
  const dealBase64Url = pageUrlParameters.get(answerPageUrlParameterName.dealBase64Url);
  return {
    answerChoiceNumber: answerChoiceNumberParse(pageUrlParameters.get(answerPageUrlParameterName.answerChoiceNumber)),
    companyNameBase64Url,
    companyNameFromUrlParameter: companyNameBase64UrlDecode(companyNameBase64Url),
    dealBase64Url,
    dealInfo: dealInfoBase64UrlDecode(dealBase64Url),
  };
}

export function answerChoiceLinkHrefBuild(pagePathname, dealBase64Url, companyNameBase64Url, answerChoiceNumber) {
  const answerChoiceLinkParameters = new URLSearchParams();
  if (dealBase64Url !== null) {
    answerChoiceLinkParameters.set(answerPageUrlParameterName.dealBase64Url, dealBase64Url);
  }
  if (companyNameBase64Url !== null) {
    answerChoiceLinkParameters.set(answerPageUrlParameterName.companyNameBase64Url, companyNameBase64Url);
  }
  answerChoiceLinkParameters.set(answerPageUrlParameterName.answerChoiceNumber, String(answerChoiceNumber));
  return `${pagePathname}?${answerChoiceLinkParameters.toString()}`;
}

export function phoneNumberNormalize(phoneNumberInput) {
  return phoneNumberInput
    .replace(phoneNumberFullWidthCharacterPattern, (fullWidthCharacter) =>
      String.fromCharCode(fullWidthCharacter.charCodeAt(0) - fullWidthToAsciiCodePointOffset),
    )
    .replace(phoneNumberHyphenLikeCharacterPattern, '-')
    .replace(ideographicSpacePattern, ' ')
    .trim();
}

export function phoneNumberIsWellFormed(normalizedPhoneNumber) {
  return (
    phoneNumberAsciiCharacterPattern.test(normalizedPhoneNumber) &&
    normalizedPhoneNumber.replace(nonDigitCharacterPattern, '').length >= phoneNumberMinimumDigitCount
  );
}

export function recordFormOpenEntriesBuild(openRecord) {
  return {
    [recordFormEntryKey.kind]: recordKind.open,
    [recordFormEntryKey.dealId]: openRecord.dealId,
    [recordFormEntryKey.companyNameFromUrlParameter]: openRecord.companyNameFromUrlParameter,
    [recordFormEntryKey.answerChoiceNumber]:
      openRecord.answerChoiceNumber === null ? '' : String(openRecord.answerChoiceNumber),
    [recordFormEntryKey.browserUserAgent]: openRecord.browserUserAgent,
    [recordFormEntryKey.pageUrl]: openRecord.pageUrl,
  };
}

export function recordFormSubmitEntriesBuild(submitRecord) {
  return {
    [recordFormEntryKey.kind]: recordKind.submit,
    [recordFormEntryKey.dealId]: submitRecord.dealId,
    [recordFormEntryKey.companyNameFromUrlParameter]: submitRecord.companyNameFromUrlParameter,
    [recordFormEntryKey.answerChoiceNumber]: String(submitRecord.answerChoiceNumber),
    [recordFormEntryKey.browserUserAgent]: submitRecord.browserUserAgent,
    [recordFormEntryKey.freeText]: submitRecord.freeText,
    [recordFormEntryKey.companyName]: submitRecord.companyName,
    [recordFormEntryKey.jobTitle]: submitRecord.jobTitle,
    [recordFormEntryKey.personName]: submitRecord.personName,
    [recordFormEntryKey.emailAddress]: submitRecord.emailAddress,
    [recordFormEntryKey.phoneNumber]: submitRecord.phoneNumber,
    [recordFormEntryKey.submittedAtIsoUtc]: submitRecord.submittedAtIsoUtc,
    [recordFormEntryKey.pageUrl]: submitRecord.pageUrl,
  };
}

export async function recordFormRelayOutcomeRead(response) {
  if (!response.ok) {
    throw new Error(`The record form relay responded with status ${response.status}.`);
  }
  const outcome = await response.json();
  if (outcome === null || typeof outcome !== 'object' || outcome.result !== 'ok') {
    const reason = outcome !== null && typeof outcome === 'object' ? outcome.reason : undefined;
    throw new Error(`The record form did not accept the submission: ${String(reason)}.`);
  }
}

export function recordFormResponseSend(recordFormEntries) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const result = fetch(recordFormRelayUrl, {
    method: 'POST',
    body: JSON.stringify({ formId: recordFormId, fields: recordFormEntries }),
    signal: controller.signal,
  })
    .then(recordFormRelayOutcomeRead)
    .finally(() => clearTimeout(timeout));
  result.then(undefined, () => undefined);
  return result;
}

const htmlElementCreate = (pageDocument, tagName, attributeValueByName, childNodesOrTexts) => {
  const htmlElement = pageDocument.createElement(tagName);
  for (const [attributeName, attributeValue] of Object.entries(attributeValueByName)) {
    htmlElement.setAttribute(attributeName, attributeValue);
  }
  htmlElement.append(...childNodesOrTexts);
  return htmlElement;
};

const companyHeaderElementCreate = (pageDocument) =>
  htmlElementCreate(pageDocument, 'header', { class: 'ma-page-header' }, [companyHeaderText]);

const dealSummaryLineElementCreate = (pageDocument, [dealSummaryLabel, dealSummaryValue]) =>
  htmlElementCreate(pageDocument, 'p', { class: 'ma-deal-summary-line' }, [
    htmlElementCreate(pageDocument, 'span', { class: 'ma-deal-summary-label' }, [dealSummaryLabel]),
    `${dealSummaryLabelValueSeparatorText}${dealSummaryValue}`,
  ]);

const answerChoiceScreenElementCreate = (pageDocument, pagePathname, dealBase64Url, companyNameBase64Url) =>
  htmlElementCreate(pageDocument, 'div', { class: 'ma-answer-choice-screen' }, [
    htmlElementCreate(pageDocument, 'p', {}, [answerChoiceIntroText]),
    htmlElementCreate(
      pageDocument,
      'div',
      { class: 'ma-answer-choice-list' },
      [...answerChoiceLabelByNumber.keys()].map((answerChoiceNumber) =>
        htmlElementCreate(
          pageDocument,
          'a',
          {
            class: 'ma-answer-choice-button',
            href: answerChoiceLinkHrefBuild(pagePathname, dealBase64Url, companyNameBase64Url, answerChoiceNumber),
          },
          [answerChoiceLabelRead(answerChoiceNumber)],
        ),
      ),
    ),
    htmlElementCreate(pageDocument, 'p', { class: 'ma-contact' }, [answerPageContactText]),
  ]);

const requiredMarkElementCreate = (pageDocument) =>
  htmlElementCreate(pageDocument, 'span', { class: 'ma-required-mark' }, [requiredMarkText]);

const privacyNoteElementCreate = (pageDocument) =>
  htmlElementCreate(pageDocument, 'p', { class: 'ma-privacy-note' }, [
    privacyNoteTextBeforePrivacyPolicyLink,
    htmlElementCreate(pageDocument, 'a', { href: privacyPolicyUrl, target: '_blank', rel: 'noopener' }, [
      privacyPolicyLinkText,
    ]),
    privacyNoteTextAfterPrivacyPolicyLink,
  ]);

const contactScreenElementCreate = (contactScreen) => {
  const { pageDocument, answerChoiceNumber } = contactScreen;
  const contactTextFieldInputs = contactTextFields.map((contactTextField) => ({
    contactTextField,
    textInput: htmlElementCreate(
      pageDocument,
      'input',
      {
        type: contactTextField.inputType,
        id: contactTextField.inputId,
        autocomplete: contactTextField.autocompleteToken,
        required: '',
      },
      [],
    ),
  }));
  const phoneNumberInput = contactTextFieldInputs.find(
    (contactTextFieldInput) => contactTextFieldInput.contactTextField === phoneNumberContactTextField,
  ).textInput;
  const freeTextArea = htmlElementCreate(pageDocument, 'textarea', { id: freeTextAreaId }, []);
  const privacyPolicyConsentCheckbox = htmlElementCreate(
    pageDocument,
    'input',
    { type: 'checkbox', id: privacyPolicyConsentCheckboxId, required: '' },
    [],
  );
  const sendButton = htmlElementCreate(pageDocument, 'button', { type: 'submit', class: 'ma-send-button' }, [sendButtonText]);
  const sendFailureMessage = htmlElementCreate(
    pageDocument,
    'p',
    { class: 'ma-send-failure', role: 'alert', hidden: '' },
    [sendFailureText],
  );
  const contactForm = htmlElementCreate(pageDocument, 'form', { class: 'ma-contact-form' }, [
    htmlElementCreate(pageDocument, 'p', { class: 'ma-contact-guidance' }, [contactFormGuidanceText]),
    ...contactTextFieldInputs.flatMap((contactTextFieldInput) => [
      htmlElementCreate(pageDocument, 'label', { for: contactTextFieldInput.contactTextField.inputId }, [
        contactTextFieldInput.contactTextField.labelText,
        requiredMarkElementCreate(pageDocument),
      ]),
      contactTextFieldInput.textInput,
    ]),
    htmlElementCreate(pageDocument, 'label', { for: freeTextAreaId }, [freeTextLabelText]),
    freeTextArea,
    privacyNoteElementCreate(pageDocument),
    htmlElementCreate(
      pageDocument,
      'label',
      { class: 'ma-privacy-policy-consent', for: privacyPolicyConsentCheckboxId },
      [
        privacyPolicyConsentCheckbox,
        htmlElementCreate(pageDocument, 'span', {}, [
          privacyPolicyConsentLabelText,
          requiredMarkElementCreate(pageDocument),
        ]),
      ],
    ),
    sendButton,
    sendFailureMessage,
  ]);

  const contactFormSubmit = async () => {
    const normalizedPhoneNumber = phoneNumberNormalize(phoneNumberInput.value);
    if (!phoneNumberIsWellFormed(normalizedPhoneNumber)) {
      phoneNumberInput.setCustomValidity(phoneNumberInvalidMessage);
      phoneNumberInput.reportValidity();
      return;
    }
    phoneNumberInput.value = normalizedPhoneNumber;
    sendButton.disabled = true;
    sendFailureMessage.hidden = true;
    const submitRecord = {
      dealId: contactScreen.dealId,
      companyNameFromUrlParameter: contactScreen.companyNameFromUrlParameter,
      answerChoiceNumber,
      browserUserAgent: contactScreen.browserUserAgent,
      freeText: freeTextArea.value,
      ...Object.fromEntries(
        contactTextFieldInputs.map((contactTextFieldInput) => [
          contactTextFieldInput.contactTextField.submitRecordPropertyName,
          contactTextFieldInput.textInput.value,
        ]),
      ),
      submittedAtIsoUtc: contactScreen.currentTimeIsoUtcRead(),
      pageUrl: contactScreen.pageUrl,
    };
    const submitEntries = recordFormSubmitEntriesBuild(submitRecord);
    try {
      await contactScreen.recordFormResponseSend(submitEntries);
    } catch (submitRecordSendError) {
      console.error('The submit record could not be sent to the record form.', submitRecordSendError);
      sendFailureMessage.hidden = false;
      let mailLink = sendFailureMessage.querySelector('a');
      if (!mailLink) {
        mailLink = htmlElementCreate(pageDocument, 'a', {}, ['メールで連絡']);
        sendFailureMessage.append(' ', mailLink);
      }
      mailLink.href = `mailto:info@uminoseisaku.com?subject=${encodeURIComponent('M&Aお問い合わせフォームの送信')}&body=${encodeURIComponent(mailBodyBuild({
        answerChoiceNumber,
        companyName: submitRecord.companyName,
        emailAddress: submitRecord.emailAddress,
        freeText: submitRecord.freeText,
        jobTitle: submitRecord.jobTitle,
        personName: submitRecord.personName,
        phoneNumber: submitRecord.phoneNumber,
      }))}`;
      sendButton.disabled = false;
      return;
    }
    trackFormSubmit(pageDocument.defaultView || window, 'ma-deal-answer');
    contactForm.replaceWith(htmlElementCreate(pageDocument, 'p', { role: 'status' }, [sendCompletionText]));
  };

  phoneNumberInput.addEventListener('input', () => {
    phoneNumberInput.setCustomValidity('');
  });

  contactForm.addEventListener('submit', (submitEvent) => {
    submitEvent.preventDefault();
    contactFormSubmit();
  });

  return htmlElementCreate(pageDocument, 'div', { class: 'ma-contact-screen' }, [
    htmlElementCreate(pageDocument, 'div', { class: 'ma-answer-accepted' }, [
      htmlElementCreate(pageDocument, 'p', {}, [
        answerThanksText,
        htmlElementCreate(pageDocument, 'br', {}, []),
        acceptedAnswerTextBuild(answerChoiceNumber),
      ]),
    ]),
    contactForm,
  ]);
};

export async function answerPageStart(answerPage) {
  const { pageDocument, pageLocation, browserUserAgent } = answerPage;
  const answerPageUrlParameters = answerPageUrlParametersParse(pageLocation.search);
  const { answerChoiceNumber, companyNameFromUrlParameter, dealInfo } = answerPageUrlParameters;
  if (dealInfo === null) {
    return;
  }
  const answerPageMainElement = pageDocument.querySelector(answerPageMainElementSelector);
  if (answerPageMainElement === null) {
    throw new Error(`The answer page document has no ${answerPageMainElementSelector} element to render the answer page into.`);
  }
  const { dealId, dealSummaryLines } = dealInfo;
  const pageUrl = pageLocation.href;
  const answerPageScreenElement =
    answerChoiceNumber === null
      ? answerChoiceScreenElementCreate(
          pageDocument,
          pageLocation.pathname,
          answerPageUrlParameters.dealBase64Url,
          answerPageUrlParameters.companyNameBase64Url,
        )
      : contactScreenElementCreate({
          pageDocument,
          dealId,
          answerChoiceNumber,
          companyNameFromUrlParameter,
          browserUserAgent,
          pageUrl,
          recordFormResponseSend: answerPage.recordFormResponseSend,
          currentTimeIsoUtcRead: answerPage.currentTimeIsoUtcRead,
        });
  pageDocument.title = answerPageHeadingText;
  answerPageMainElement.before(companyHeaderElementCreate(pageDocument));
  answerPageMainElement.replaceChildren(
    htmlElementCreate(pageDocument, 'h1', {}, [answerPageHeadingText]),
    ...dealSummaryLines.map((dealSummaryLine) => dealSummaryLineElementCreate(pageDocument, dealSummaryLine)),
    answerPageScreenElement,
  );
  try {
    await answerPage.recordFormResponseSend(
      recordFormOpenEntriesBuild({ dealId, companyNameFromUrlParameter, answerChoiceNumber, browserUserAgent, pageUrl }),
    );
  } catch (openRecordSendError) {
    console.error('The open record could not be sent to the record form.', openRecordSendError);
  }
}

const answerPageDocumentHasMainElement =
  typeof document !== 'undefined' && document.querySelector(answerPageMainElementSelector) !== null;
if (answerPageDocumentHasMainElement) {
  answerPageStart({
    pageDocument: document,
    pageLocation: window.location,
    browserUserAgent: navigator.userAgent,
    recordFormResponseSend,
    currentTimeIsoUtcRead: () => new Date().toISOString(),
  });
}
