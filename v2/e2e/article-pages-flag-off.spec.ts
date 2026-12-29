import { expect, test } from "@playwright/test";

test("hides article links and routes when articles are disabled", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.locator("header").getByRole("link", { name: /実績|ニュース/ }),
  ).toHaveCount(0);
  await expect(
    page.locator("footer").getByRole("link", { name: /実績|ニュース/ }),
  ).toHaveCount(0);
  const response = await page.goto("/works/");
  expect(response?.status()).toBe(404);
});
