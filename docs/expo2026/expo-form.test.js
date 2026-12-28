import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CLOSES_AT_MS,
  ENTRY_IDS,
  RELAY_URL,
  FORM_ID,
  INPUT_ERROR_MESSAGE,
  SEND_ERROR_MESSAGE,
  buildFormFields,
  createSubmitHandler,
  isApplicationClosed,
  postApplication,
} from "./expo-form.js";

const validInput = {
  company: " テスト会社 ",
  name: "山田 太郎",
  department: "",
  email: "taro@example.com",
  phone: "",
  consultation: "保守の相談",
};

test("the application closes at 2026-12-16T08:00:00Z (17:00 JST)", () => {
  assert.equal(CLOSES_AT_MS, Date.parse("2026-12-16T08:00:00Z"));
  const cases = [
    { name: "one millisecond before the close", nowMs: CLOSES_AT_MS - 1, closed: false },
    { name: "exactly at the close", nowMs: CLOSES_AT_MS, closed: true },
    { name: "after the close", nowMs: CLOSES_AT_MS + 60000, closed: true },
    { name: "during the event", nowMs: Date.parse("2026-12-15T03:00:00Z"), closed: false },
  ];
  for (const c of cases) {
    assert.equal(isApplicationClosed(c.nowMs), c.closed, c.name);
  }
});

test("buildFormFields maps each input to its Google Form entry ID and trims values", () => {
  const cases = [
    {
      name: "all fields filled",
      input: validInput,
      expected: {
        [ENTRY_IDS.company]: "テスト会社",
        [ENTRY_IDS.name]: "山田 太郎",
        [ENTRY_IDS.department]: "",
        [ENTRY_IDS.email]: "taro@example.com",
        [ENTRY_IDS.phone]: "",
        [ENTRY_IDS.consultation]: "保守の相談",
      },
    },
    {
      name: "optional fields omitted become empty strings",
      input: { company: "A社", name: "B", email: "c@d.jp" },
      expected: {
        [ENTRY_IDS.company]: "A社",
        [ENTRY_IDS.name]: "B",
        [ENTRY_IDS.department]: "",
        [ENTRY_IDS.email]: "c@d.jp",
        [ENTRY_IDS.phone]: "",
        [ENTRY_IDS.consultation]: "",
      },
    },
  ];
  for (const c of cases) {
    assert.deepEqual(buildFormFields(c.input), c.expected, c.name);
  }
});

test("buildFormFields rejects a missing or blank required field", () => {
  const cases = [
    { name: "company blank", input: { ...validInput, company: "   " }, key: "company" },
    { name: "name missing", input: { ...validInput, name: undefined }, key: "name" },
    { name: "email empty", input: { ...validInput, email: "" }, key: "email" },
  ];
  for (const c of cases) {
    assert.throws(() => buildFormFields(c.input), new RegExp(`required field is empty: ${c.key}`), c.name);
  }
});

test("postApplication posts the form id and fields as JSON to the relay and accepts only result ok", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ result: "ok" }), { status: 200 });
  };
  await postApplication({ [ENTRY_IDS.company]: "A社" }, fetchImpl);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, RELAY_URL);
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].init.body), { formId: FORM_ID, fields: { [ENTRY_IDS.company]: "A社" } });
});

test("postApplication rejects when the relay does not answer result ok", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ result: "error" }), { status: 200 });
  await assert.rejects(postApplication({ [ENTRY_IDS.company]: "A社" }, fetchImpl));
});

test("postApplication propagates a network rejection to the caller", async () => {
  const fetchImpl = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(postApplication({}, fetchImpl), TypeError);
});

function fakeElements() {
  return {
    errorElement: { hidden: true, textContent: "" },
    button: { disabled: false },
  };
}

test("submit handler reports accepted only after a successful request", async () => {
  const { errorElement, button } = fakeElements();
  let accepted = 0;
  const handler = createSubmitHandler({
    readInput: () => validInput,
    nowMs: () => CLOSES_AT_MS - 1,
    onClosed: () => {},
    errorElement,
    button,
    fetchImpl: async () => new Response(JSON.stringify({ result: "ok" })),
    onAccepted: () => {
      accepted += 1;
    },
  });
  await handler({ preventDefault() {} });
  assert.equal(accepted, 1);
  assert.equal(errorElement.hidden, true);
  assert.equal(button.disabled, true);
});

test("submit handler shows the send error and re-enables the button when the request fails", async () => {
  const { errorElement, button } = fakeElements();
  const originalError = console.error;
  console.error = () => {};
  try {
    let accepted = 0;
    const handler = createSubmitHandler({
      readInput: () => validInput,
      nowMs: () => CLOSES_AT_MS - 1,
      onClosed: () => {},
      errorElement,
      button,
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
      onAccepted: () => {
        accepted += 1;
      },
    });
    await handler({ preventDefault() {} });
    assert.equal(accepted, 0);
    assert.equal(errorElement.textContent, SEND_ERROR_MESSAGE);
    assert.equal(errorElement.hidden, false);
    assert.equal(button.disabled, false);
  } finally {
    console.error = originalError;
  }
});

test("submit handler shows the input error and sends nothing when a required field is blank", async () => {
  const { errorElement, button } = fakeElements();
  const originalError = console.error;
  console.error = () => {};
  try {
    let requests = 0;
    const handler = createSubmitHandler({
      readInput: () => ({ ...validInput, company: "" }),
      nowMs: () => CLOSES_AT_MS - 1,
      onClosed: () => {},
      errorElement,
      button,
      fetchImpl: async () => {
        requests += 1;
        return new Response(JSON.stringify({ result: "ok" }));
      },
      onAccepted: () => {},
    });
    await handler({ preventDefault() {} });
    assert.equal(requests, 0);
    assert.equal(errorElement.textContent, INPUT_ERROR_MESSAGE);
    assert.equal(errorElement.hidden, false);
  } finally {
    console.error = originalError;
  }
});
