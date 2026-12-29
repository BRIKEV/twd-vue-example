import { twd, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";

describe("Hello World Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
  });

  it("should display the welcome title and counter button", async () => {
    await twd.visit("/");

    const title = await screenDom.findByRole("heading", { name: "Welcome to TWD" });
    twd.should(title, "be.visible");

    const counterButton = await screenDom.findByRole("button", { name: "Count is 0" });
    twd.should(counterButton, "be.visible");

    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 1");

    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 2");

    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 3");
  });

  it("should navigate to a lazy-loaded route", async () => {
    await twd.visit("/");

    await userEvent.click(await screenDom.findByRole("link", { name: "About" }));

    const title = await screenDom.findByRole("heading", { name: "About this example" });
    twd.should(title, "be.visible");
    await twd.url().should("contain.url", "/about");
    twd.should(screenDom.getByRole("link", { name: "About" }), "have.attr", "aria-current", "page");
  });
});
