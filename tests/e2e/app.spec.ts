import { expect, test } from "@playwright/test";

test("saves a scenario with an AI title", async ({ page }) => {
  await page.route("**/api/ai/naming", (route) =>
    route.fulfill({ json: { title: "Rocket Fund" } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Save Scenario" }).click();

  await expect(page.getByRole("button", { name: "Update Scenario" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Rocket Fund" })).toBeVisible();
});

test("still saves when the AI fails", async ({ page }) => {
  await page.route("**/api/ai/naming", (route) =>
    route.fulfill({ status: 500, json: { error: "Failed" } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Save Scenario" }).click();

  await expect(
    page.getByRole("heading", { name: "12-Year Compound Interest" }),
  ).toBeVisible();
});

test("opens an action plan for a savings goal", async ({ page }) => {
  await page.route("**/api/ai/actionplan", (route) =>
    route.fulfill({
      json: {
        weeklyTarget: 52,
        hacks: [{ icon: "☕", title: "Brew at home", description: "Skip the café." }],
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Savings Goal" }).click();
  await page.getByTitle(/How to save/).click();

  await expect(page.getByText("~52 € per week")).toBeVisible();
  await expect(page.getByText("Brew at home")).toBeVisible();
});
