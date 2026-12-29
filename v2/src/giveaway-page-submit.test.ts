import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  RELAY_URL,
  ENTRY_IDS,
} from "../../docs/expo2026/giveaway/giveaway-form.js";
import {
  loadItems,
  renderItemPage,
} from "../../docs/expo2026/giveaway/build-pages.mjs";

const itemsPath = resolve(__dirname, "../../docs/expo2026/giveaway/items.json");

// Runs the real page script (giveaway-page.js) against the real rendered item page,
// so that the form is a genuine HTMLFormControlsCollection in jsdom.
async function mountItemPageAndSubmit(asin: string) {
  const items = loadItems(await readFile(itemsPath, "utf8"));
  const item = items.find((candidate) => candidate.asin === asin);
  if (!item) throw new Error(`missing item ${asin}`);
  const html = renderItemPage(item);
  const parsed = new DOMParser().parseFromString(html, "text/html");
  document.body.innerHTML = parsed.querySelector("form")!.outerHTML;
  const form = document.querySelector("form") as HTMLFormElement;

  const values: Record<string, string> = {
    company: "海野制作株式会社（動作確認）",
    name: "テスト 送信",
    department: "",
    email: "fujiyama.miho@uminoseisaku.com",
    phone: "0000000000",
    postalCode: "1070062",
    address: "東京都港区南青山二丁目2番15号 動作確認のための送信",
  };
  for (const [key, value] of Object.entries(values)) {
    const control = form.querySelector(
      `[name="${key}"]`,
    ) as HTMLInputElement | null;
    if (control) control.value = value;
  }
  (form.querySelector('[name="consent"]') as HTMLInputElement).checked = true;

  const fetchMock = vi.fn(async () => ({ ok: true }));
  window.fetch = fetchMock as unknown as typeof window.fetch;
  vi.resetModules();
  await import("../../docs/expo2026/giveaway/giveaway-page.js");

  form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const [url, init] = fetchMock.mock.calls[0] as unknown as [
    string,
    RequestInit,
  ];
  return {
    item,
    hiddenItemValue: (form.querySelector('[name="item"]') as HTMLInputElement)
      .value,
    url,
    body: new URLSearchParams(
      Object.entries(JSON.parse(String(init.body)).fields) as [
        string,
        string,
      ][],
    ),
    errorText: (form.querySelector('[role="alert"]') as HTMLElement)
      .textContent,
  };
}

describe("giveaway page submit path with a real form", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("sends the item name from the hidden item field and posts to the form", async () => {
    const { item, hiddenItemValue, url, body, errorText } =
      await mountItemPageAndSubmit("B0BR6PVKJV");
    expect(hiddenItemValue).toBe(item.name);
    expect(url).toBe(RELAY_URL);
    expect(body.get(ENTRY_IDS.item)).toBe(item.name);
    expect(body.get(ENTRY_IDS.company)).toBe("海野制作株式会社（動作確認）");
    expect(body.get(ENTRY_IDS.email)).toBe("fujiyama.miho@uminoseisaku.com");
    expect(errorText).toBe("");
  });
});
