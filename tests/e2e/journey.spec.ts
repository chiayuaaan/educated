import { expect, test } from "@playwright/test";

test("travels from the intro into the separate People world", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /follow the road/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /explore people/i }),
  ).toHaveAttribute("href", "/people");
  await expect(page.getByRole("heading", { name: /artwork/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /events/i })).toHaveCount(0);

  await page.goto("/people");
  await expect(
    page.getByRole("heading", { name: /leaders & reformers/i }),
  ).toBeVisible();
  await expect(page.getByLabel(/objects to discover/i)).toHaveCount(0);
});

test("opens Marie Curie's individual laboratory from the People world", async ({
  page,
}) => {
  await page.goto("/people");
  const marie = page.getByRole("link", { name: /meet marie curie/i });
  await expect(marie).toHaveAttribute("href", "/people/marie-curie");
  await page.goto("/people/marie-curie");
  await expect(
    page.getByRole("heading", { name: /marie curie/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /back to the people rooms/i }),
  ).toHaveAttribute("href", "/people");
  await page
    .getByRole("button", { name: /talk with marie/i })
    .first()
    .click();
  await expect(
    page.getByRole("dialog", { name: /conversation with marie/i }),
  ).toBeVisible();
});
