import { expect, test } from "@playwright/test";

const sampleDealBase64Url =
  "eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ";
const sampleCompanyNameBase64Url =
  Buffer.from("動作検証").toString("base64url");
const recordFormRelayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";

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
  test("preserves the query and hash and records the deal and recipient", async ({
    page,
  }) => {
    const recordRequests: Record<string, unknown>[] = [];
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.href === recordFormRelayUrl) {
        recordRequests.push(JSON.parse(route.request().postData() ?? "{}"));
        await route.abort();
        return;
      }
      if (requestUrl.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }
      await route.continue();
    });
    const search = `?d=${sampleDealBase64Url}&c=${sampleCompanyNameBase64Url}`;

    await page.goto(`/ma/${search}#x`);

    await expect(page).toHaveURL(`/private/ma/${search}#x`);
    await expect.poll(() => recordRequests).toHaveLength(1);
    expect(recordRequests[0]).toMatchObject({
      fields: {
        "entry.1213294330": "動作検証",
        "entry.1323388355": "x0000",
        "entry.1335288493": page.url(),
        "entry.588280503": "open",
      },
    });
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
