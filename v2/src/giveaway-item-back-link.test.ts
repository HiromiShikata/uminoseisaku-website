import { describe, expect, it } from "vitest";
import { renderItemPage } from "../../docs/expo2026/giveaway/build-pages.mjs";

const item = {
  asin: "B07CBP9FFT",
  name: "品A",
  amazonUrl: "https://amazon.example/item",
  amazonTitle: "商品",
  price: 1234,
  quantity: 1,
  unit: "個",
  image: "img/B07CBP9FFT.jpg",
};

describe("giveaway item page", () => {
  it("links back to the list page from the item's own directory", () => {
    const html = renderItemPage(item) as string;
    const itemPageUrl =
      "https://uminoseisaku.com/expo2026/giveaway/B07CBP9FFT/index.html";
    const listLinks = [
      ...new DOMParser()
        .parseFromString(html, "text/html")
        .querySelectorAll<HTMLAnchorElement>("a"),
    ]
      .map(
        (anchor) =>
          new URL(anchor.getAttribute("href") ?? "", itemPageUrl).href,
      )
      .filter(
        (url) =>
          url === "https://uminoseisaku.com/expo2026/giveaway/index.html",
      );
    expect(listLinks).toHaveLength(1);
  });
});
