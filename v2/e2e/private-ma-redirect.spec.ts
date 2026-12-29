import { expect, test } from "@playwright/test";

const sampleDealBase64Url =
  "eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ";
const sampleCompanyNameBase64Url =
  Buffer.from("動作検証").toString("base64url");

const abortExternalRequests = async (page: import("@playwright/test").Page) => {
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.hostname !== "127.0.0.1") {
      await route.abort();
      return;
    }
    await route.continue();
  });
};

test.describe("private M&A page redirect", () => {
  test("preserves the query and hash and renders the deal and recipient", async ({
    page,
  }) => {
    await abortExternalRequests(page);
    const search = `?d=${sampleDealBase64Url}&c=${sampleCompanyNameBase64Url}`;

    await page.goto(`/ma/${search}#x`);

    await expect(page).toHaveURL(`/private/ma/${search}#x`);
    await expect(page.locator("main")).toContainText(
      "サンプル地域・サンプル従業員数あ",
    );
    await expect(page.locator("main")).toContainText("動作検証");
  });

  test("redirects the URL without query parameters to the private page", async ({
    page,
  }) => {
    await abortExternalRequests(page);

    await page.goto("/ma/");

    await expect(page).toHaveURL("/private/ma/");
    await expect(page.locator("main")).toContainText(
      "ご案内のページは、お送りしたご案内に記載のURLからご覧ください。",
    );
  });
});
